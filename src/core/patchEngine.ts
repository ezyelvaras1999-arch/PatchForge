import type {
  ExistingPatchFile,
  KidRule,
  OnlyPatchCategory,
  OnlyPatchFilterType,
  OnlyPatchRule,
  PluginInfo,
  RuleDiagnostic,
  SpidRule,
  TesRecord,
} from '../types/skyrim';

export function formatRecordForSpidOrKid(record: TesRecord): string {
  return `0x${record.localFormIdHex}~${record.sourcePlugin}`;
}

export function formatRecordForOnlyPatch(record: TesRecord): string {
  return `${record.sourcePlugin}|${record.localFormIdHex}`;
}

export function serializeSpidRule(rule: SpidRule): string {
  const traitsParts = [
    rule.traits.gender,
    rule.traits.unique,
    rule.traits.summonable,
    rule.traits.child,
  ].filter(Boolean);
  const traitsStr = traitsParts.length > 0 ? traitsParts.join('/') : 'NONE';

  const parts = [
    `${rule.formType} = ${rule.formOrEditorId.trim() || 'NONE'}`,
    rule.stringFilters.trim() || 'NONE',
    rule.formFilters.trim() || 'NONE',
    rule.levelFilters.trim() || 'NONE',
    traitsStr,
    rule.count.trim() || '1',
    rule.chance.trim() || '100',
  ];

  const line = parts.join(' | ');
  if (rule.comment.trim()) {
    return `; ${rule.comment.trim()}\n${line}`;
  }
  return line;
}

export function serializeKidRule(rule: KidRule): string {
  const keyword = rule.keyword.trim() || 'NONE';
  const targets = rule.targets.trim();
  const traits = rule.traits.trim();
  const chance = rule.chance.trim();

  const segments = [`Keyword = ${keyword}`, rule.targetType, targets];
  if (traits || chance) {
    segments.push(traits || 'NONE');
  }
  if (chance) {
    segments.push(chance);
  }

  const line = segments.join(' | ');
  if (rule.comment.trim()) {
    return `; ${rule.comment.trim()}\n${line}`;
  }
  return line;
}

export function serializeOnlyPatchRule(rule: OnlyPatchRule): string {
  const base = `${rule.filterType}=${rule.targets.trim()}`;
  const extra = rule.extraFilters.trim();
  const ops = rule.operations
    .filter((op) => op.key.trim() && op.value.trim())
    .map((op) => `${op.key.trim()}=${op.value.trim()}`);

  const segments = [base];
  if (extra) {
    segments.push(extra);
  }
  segments.push(...ops);

  const line = segments.join(':');
  if (rule.comment.trim()) {
    return `; ${rule.comment.trim()}\n${line}`;
  }
  return line;
}

export function groupIniFiles(
  spidRules: SpidRule[],
  kidRules: KidRule[],
  onlyPatchRules: OnlyPatchRule[],
): {path: string; framework: 'SPID' | 'KID' | 'OnlyPatch'; content: string; ruleCount: number}[] {
  const files: {path: string; framework: 'SPID' | 'KID' | 'OnlyPatch'; content: string; ruleCount: number}[] = [];

  const spidByFile = new Map<string, SpidRule[]>();
  for (const r of spidRules) {
    if (!r.enabled) continue;
    const rawName = (r.targetFile.trim() || 'PatchForge_DISTR.ini').replace(/^.*[\\/]/, '');
    const fileName = rawName.toLowerCase().endsWith('_distr.ini')
      ? rawName
      : `${rawName.replace(/\.ini$/i, '')}_DISTR.ini`;
    const list = spidByFile.get(fileName) || [];
    list.push(r);
    spidByFile.set(fileName, list);
  }
  for (const [fileName, rules] of spidByFile.entries()) {
    const header = `; Gerado por Skyrim LE PatchForge — SPID (${rules.length} regra${rules.length > 1 ? 's' : ''})\n\n`;
    files.push({
      path: `Data/${fileName}`,
      framework: 'SPID',
      content: header + rules.map(serializeSpidRule).join('\n'),
      ruleCount: rules.length,
    });
  }

  const kidByFile = new Map<string, KidRule[]>();
  for (const r of kidRules) {
    if (!r.enabled) continue;
    const rawName = (r.targetFile.trim() || 'PatchForge_KID.ini').replace(/^.*[\\/]/, '');
    const fileName = rawName.toLowerCase().endsWith('_kid.ini')
      ? rawName
      : `${rawName.replace(/\.ini$/i, '')}_KID.ini`;
    const list = kidByFile.get(fileName) || [];
    list.push(r);
    kidByFile.set(fileName, list);
  }
  for (const [fileName, rules] of kidByFile.entries()) {
    const header = `; Gerado por Skyrim LE PatchForge — KID (${rules.length} regra${rules.length > 1 ? 's' : ''})\n\n`;
    files.push({
      path: `Data/${fileName}`,
      framework: 'KID',
      content: header + rules.map(serializeKidRule).join('\n'),
      ruleCount: rules.length,
    });
  }

  const opByPath = new Map<string, OnlyPatchRule[]>();
  for (const r of onlyPatchRules) {
    if (!r.enabled) continue;
    const rawName = (r.targetFile.trim() || 'PatchForge.ini').replace(/^.*[\\/]/, '');
    const fileName = rawName.toLowerCase().endsWith('.ini') ? rawName : `${rawName}.ini`;
    const fullPath = `Data/SKSE/Plugins/SkyPatcher/${r.category}/${fileName}`;
    const list = opByPath.get(fullPath) || [];
    list.push(r);
    opByPath.set(fullPath, list);
  }
  for (const [fullPath, rules] of opByPath.entries()) {
    const header = `; Gerado por Skyrim LE PatchForge — OnlyPatch (${rules.length} regra${rules.length > 1 ? 's' : ''})\n\n`;
    files.push({
      path: fullPath,
      framework: 'OnlyPatch',
      content: header + rules.map(serializeOnlyPatchRule).join('\n'),
      ruleCount: rules.length,
    });
  }

  return files;
}

function checkPluginReference(ref: string, loadedPlugins: PluginInfo[]): string | null {
  if (loadedPlugins.length === 0) return null;
  const match = ref.match(/~([^|,\s]+\.(?:esp|esm))/i) || ref.match(/([^|,\s]+\.(?:esp|esm))\|/i);
  if (!match) return null;
  const pluginName = match[1].toLowerCase();
  const found = loadedPlugins.find((p) => p.filename.toLowerCase() === pluginName);
  if (!found) {
    return `Plugin "${match[1]}" não consta na ordem de carga importada.`;
  }
  if (!found.enabled) {
    return `Plugin "${match[1]}" está desativado na ordem de carga.`;
  }
  return null;
}

export function validateSpidRule(
  rule: SpidRule,
  allRules: SpidRule[],
  loadedPlugins: PluginInfo[],
  existingPatches: ExistingPatchFile[],
): RuleDiagnostic {
  const errors: string[] = [];
  const warnings: string[] = [];

  const formRef = rule.formOrEditorId.trim();
  if (!formRef || formRef.toUpperCase() === 'NONE') {
    errors.push('FormID ou EditorID de origem é obrigatório.');
  } else if (formRef.includes('~')) {
    const [idPart, pluginPart] = formRef.split('~');
    if (!pluginPart || !/\.(esp|esm)$/i.test(pluginPart.trim())) {
      errors.push('Após "~", informe um plugin válido (.esp ou .esm).');
    }
    if (!/^(0x[0-9a-fA-F]{1,8}|[A-Za-z0-9_]+)$/.test(idPart.trim())) {
      errors.push('Identificador antes de "~" deve ser FormID hex (0x...) ou EditorID.');
    }
    const pluginWarn = checkPluginReference(formRef, loadedPlugins);
    if (pluginWarn) warnings.push(pluginWarn);
  }

  if (rule.chance.trim()) {
    const num = Number(rule.chance.trim());
    if (!Number.isInteger(num) || num < 1 || num > 100) {
      errors.push('Chance deve ser um inteiro entre 1 e 100.');
    }
  }

  if (rule.count.trim() && !/^\d+$/.test(rule.count.trim()) && rule.count.trim() !== 'NONE') {
    warnings.push('Count geralmente é um número inteiro positivo.');
  }

  // Conflict checks
  const dup = allRules.find(
    (other) =>
      other.id !== rule.id &&
      other.enabled &&
      other.formType === rule.formType &&
      other.formOrEditorId.trim().toLowerCase() === formRef.toLowerCase() &&
      other.stringFilters.trim().toLowerCase() === rule.stringFilters.trim().toLowerCase() &&
      other.formFilters.trim().toLowerCase() === rule.formFilters.trim().toLowerCase(),
  );
  if (dup) {
    warnings.push('Regra duplicada com outra entrada ativa do SPID.');
  }

  if (formRef) {
    const existingHit = existingPatches.find(
      (p) =>
        p.framework === 'SPID' &&
        p.lines.some((l) => l.toLowerCase().includes(formRef.toLowerCase())),
    );
    if (existingHit) {
      warnings.push(`Registro já referenciado em ${existingHit.modName} (${existingHit.relativePath}).`);
    }
  }

  if (errors.length > 0) return {severity: 'error', messages: [...errors, ...warnings]};
  if (warnings.length > 0) return {severity: 'warning', messages: warnings};
  return {severity: 'valid', messages: ['Sintaxe SPID válida']};
}

export function validateKidRule(
  rule: KidRule,
  allRules: KidRule[],
  loadedPlugins: PluginInfo[],
  existingPatches: ExistingPatchFile[],
): RuleDiagnostic {
  const errors: string[] = [];
  const warnings: string[] = [];

  const kw = rule.keyword.trim();
  if (!kw) {
    errors.push('Keyword (FormID~Plugin ou novo EditorID) é obrigatória.');
  } else if (kw.includes('~')) {
    const pluginWarn = checkPluginReference(kw, loadedPlugins);
    if (pluginWarn) warnings.push(pluginWarn);
  }

  if (rule.chance.trim()) {
    const num = Number(rule.chance.trim());
    if (!Number.isInteger(num) || num < 1 || num > 100) {
      errors.push('Chance deve ser um inteiro entre 1 e 100.');
    }
  }

  if (!rule.targets.trim()) {
    warnings.push('Alvos vazios: aplicará a keyword em TODOS os registros deste tipo.');
  } else {
    const targetTokens = rule.targets.split(',').map((t) => t.trim()).filter(Boolean);
    for (const token of targetTokens) {
      const warn = checkPluginReference(token, loadedPlugins);
      if (warn) {
        warnings.push(warn);
        break;
      }
    }
  }

  const dup = allRules.find(
    (other) =>
      other.id !== rule.id &&
      other.enabled &&
      other.keyword.trim().toLowerCase() === kw.toLowerCase() &&
      other.targetType === rule.targetType &&
      other.targets.trim().toLowerCase() === rule.targets.trim().toLowerCase(),
  );
  if (dup) {
    warnings.push('Regra KID duplicada na lista atual.');
  }

  if (kw && rule.targets.trim()) {
    const firstTarget = rule.targets.split(',')[0].trim().toLowerCase();
    const existingHit = existingPatches.find(
      (p) =>
        p.framework === 'KID' &&
        p.lines.some(
          (l) => l.toLowerCase().includes(kw.toLowerCase()) && l.toLowerCase().includes(firstTarget),
        ),
    );
    if (existingHit) {
      warnings.push(`Combinação semelhante já existe em ${existingHit.modName}.`);
    }
  }

  if (errors.length > 0) return {severity: 'error', messages: [...errors, ...warnings]};
  if (warnings.length > 0) return {severity: 'warning', messages: warnings};
  return {severity: 'valid', messages: ['Sintaxe KID válida']};
}

export function validateOnlyPatchRule(
  rule: OnlyPatchRule,
  allRules: OnlyPatchRule[],
  loadedPlugins: PluginInfo[],
  existingPatches: ExistingPatchFile[],
): RuleDiagnostic {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!rule.targets.trim()) {
    errors.push('Informe ao menos um alvo (ex.: Skyrim.esm|12EB7).');
  } else {
    const tokens = rule.targets.split(',').map((t) => t.trim()).filter(Boolean);
    for (const token of tokens) {
      if (
        ['filterByWeapons', 'filterByArmors', 'filterByNpcs', 'filterByAmmos', 'filterByOutfits', 'filterBySpells'].includes(
          rule.filterType,
        ) &&
        !token.includes('|')
      ) {
        errors.push(`Formato esperado no OnlyPatch: "Plugin.esp|FormID" (recebido: "${token}").`);
        break;
      }
      const warn = checkPluginReference(token, loadedPlugins);
      if (warn) {
        warnings.push(warn);
        break;
      }
    }
  }

  const validOps = rule.operations.filter((o) => o.key.trim() && o.value.trim());
  if (validOps.length === 0) {
    errors.push('Adicione ao menos uma operação de modificação (ex.: attackDamage=14).');
  }

  // Check overlapping operations on same target across OnlyPatch rules or existing SkyPatcher INIs
  const targetTokens = rule.targets
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  const opKeys = validOps.map((o) => o.key.trim().toLowerCase());

  for (const other of allRules) {
    if (other.id === rule.id || !other.enabled) continue;
    const otherTargets = other.targets
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    const sharedTarget = targetTokens.find((t) => otherTargets.includes(t));
    if (sharedTarget) {
      const sharedOp = other.operations.find((o) => opKeys.includes(o.key.trim().toLowerCase()));
      if (sharedOp) {
        warnings.push(
          `Conflito interno: "${sharedTarget}" já tem "${sharedOp.key}" alterado em ${other.targetFile}.`,
        );
        break;
      }
    }
  }

  if (targetTokens.length > 0) {
    const existingHit = existingPatches.find(
      (p) =>
        p.framework === 'OnlyPatch' &&
        p.lines.some((l) => {
          const lower = l.toLowerCase();
          return (
            targetTokens.some((t) => lower.includes(t)) &&
            opKeys.some((k) => lower.includes(`${k}=`))
          );
        }),
    );
    if (existingHit) {
      warnings.push(
        `Possível sobrescrita com patch existente em ${existingHit.modName} (${existingHit.relativePath}).`,
      );
    }
  }

  if (errors.length > 0) return {severity: 'error', messages: [...errors, ...warnings]};
  if (warnings.length > 0) return {severity: 'warning', messages: warnings};
  return {severity: 'valid', messages: ['Sintaxe OnlyPatch válida']};
}

export interface ParsedIdentifier {
  spidOrKid: string;
  onlyPatch: string;
  label: string;
}

export function parsePastedIdentifiers(rawText: string, defaultPlugin = 'Skyrim.esm'): ParsedIdentifier[] {
  const lines = rawText
    .split(/[\r\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const results: ParsedIdentifier[] = [];

  for (const line of lines) {
    // Pattern 1: 0x12EB7~Skyrim.esm or EditorID~MyMod.esp
    const tildeMatch = line.match(/^(0x[0-9a-fA-F]+|[A-Za-z0-9_]+)~([^~\s]+)$/);
    if (tildeMatch) {
      const idClean = tildeMatch[1].startsWith('0x')
        ? `0x${tildeMatch[1].slice(2).replace(/^0+/, '').toUpperCase() || '0'}`
        : tildeMatch[1];
      const hexNoPrefix = tildeMatch[1].startsWith('0x')
        ? tildeMatch[1].slice(2).replace(/^0+/, '').toUpperCase() || '0'
        : tildeMatch[1];
      results.push({
        spidOrKid: `${idClean}~${tildeMatch[2]}`,
        onlyPatch: `${tildeMatch[2]}|${hexNoPrefix}`,
        label: line,
      });
      continue;
    }

    // Pattern 2: Skyrim.esm|12EB7
    const pipeMatch = line.match(/^([^|\s]+\.(?:esp|esm))\|(?:0x)?([0-9a-fA-F]+)$/i);
    if (pipeMatch) {
      const hexClean = pipeMatch[2].replace(/^0+/, '').toUpperCase() || '0';
      results.push({
        spidOrKid: `0x${hexClean}~${pipeMatch[1]}`,
        onlyPatch: `${pipeMatch[1]}|${hexClean}`,
        label: line,
      });
      continue;
    }

    // Pattern 3: xEdit format [WEAP:00012EB7] IronSword "Iron Sword"
    const xeditMatch = line.match(/\[[A-Z0-9_]{4}:([0-9a-fA-F]{6,8})\]/i);
    if (xeditMatch) {
      const hexClean = xeditMatch[1].slice(-6).replace(/^0+/, '').toUpperCase() || '0';
      results.push({
        spidOrKid: `0x${hexClean}~${defaultPlugin}`,
        onlyPatch: `${defaultPlugin}|${hexClean}`,
        label: line,
      });
      continue;
    }

    // Pattern 4: Raw Hex FormID (e.g. 00012EB7 or 0x12EB7)
    const hexMatch = line.match(/^(?:0x)?([0-9a-fA-F]{3,8})$/);
    if (hexMatch) {
      const hexClean = hexMatch[1].slice(-6).replace(/^0+/, '').toUpperCase() || '0';
      results.push({
        spidOrKid: `0x${hexClean}~${defaultPlugin}`,
        onlyPatch: `${defaultPlugin}|${hexClean}`,
        label: `0x${hexClean} (${defaultPlugin})`,
      });
      continue;
    }

    // Fallback: EditorID or string filter
    results.push({
      spidOrKid: line,
      onlyPatch: line,
      label: line,
    });
  }

  return results;
}

export const ONLYPATCH_CATEGORY_META: Record<
  OnlyPatchCategory,
  {
    label: string;
    defaultFilter: OnlyPatchFilterType;
    commonOps: {key: string; label: string; placeholder: string}[];
  }
> = {
  weapon: {
    label: 'Armas (weapon)',
    defaultFilter: 'filterByWeapons',
    commonOps: [
      {key: 'attackDamage', label: 'Dano Base (attackDamage)', placeholder: '14'},
      {key: 'speed', label: 'Velocidade (speed)', placeholder: '1.15'},
      {key: 'reach', label: 'Alcance (reach)', placeholder: '1.0'},
      {key: 'weight', label: 'Peso (weight)', placeholder: '9'},
      {key: 'value', label: 'Valor em Ouro (value)', placeholder: '45'},
      {key: 'critDamage', label: 'Dano Crítico (critDamage)', placeholder: '7'},
      {key: 'keywordsToAdd', label: 'Adicionar Keyword', placeholder: 'Skyrim.esm|1E711'},
    ],
  },
  armor: {
    label: 'Armaduras (armor)',
    defaultFilter: 'filterByArmors',
    commonOps: [
      {key: 'armorRating', label: 'Armadura (armorRating)', placeholder: '38'},
      {key: 'weight', label: 'Peso (weight)', placeholder: '22'},
      {key: 'value', label: 'Valor em Ouro (value)', placeholder: '450'},
      {key: 'keywordsToAdd', label: 'Adicionar Keyword', placeholder: 'Skyrim.esm|6BBD2'},
      {key: 'keywordsToRemove', label: 'Remover Keyword', placeholder: 'Skyrim.esm|6BBD3'},
    ],
  },
  npc: {
    label: 'NPCs (npc)',
    defaultFilter: 'filterByNpcs',
    commonOps: [
      {key: 'outfitDefault', label: 'Outfit Padrão (outfitDefault)', placeholder: 'Skyrim.esm|1697D'},
      {key: 'outfitSleep', label: 'Outfit Dormindo (outfitSleep)', placeholder: 'Skyrim.esm|1697D'},
      {key: 'copyVisualStyle', label: 'Copiar Aparência (copyVisualStyle)', placeholder: 'Replacer.esp|800'},
      {key: 'skin', label: 'Skin / Corpo (skin)', placeholder: 'Skyrim.esm|D64'},
      {key: 'level', label: 'Nível Fixo (level)', placeholder: '25'},
      {key: 'calcLevelMin', label: 'Nível Mínimo (calcLevelMin)', placeholder: '10'},
      {key: 'calcLevelMax', label: 'Nível Máximo (calcLevelMax)', placeholder: '50'},
    ],
  },
  ammo: {
    label: 'Munições (ammo)',
    defaultFilter: 'filterByAmmos',
    commonOps: [
      {key: 'damage', label: 'Dano (damage)', placeholder: '16'},
      {key: 'value', label: 'Valor (value)', placeholder: '4'},
      {key: 'projectile', label: 'Projétil (projectile)', placeholder: 'Skyrim.esm|139C0'},
    ],
  },
  alchemy: {
    label: 'Poções & Comida (alchemy)',
    defaultFilter: 'filterByPotions',
    commonOps: [
      {key: 'weight', label: 'Peso (weight)', placeholder: '0.5'},
      {key: 'value', label: 'Valor (value)', placeholder: '60'},
    ],
  },
  outfit: {
    label: 'Outfits (outfit)',
    defaultFilter: 'filterByOutfits',
    commonOps: [
      {key: 'formsToAdd', label: 'Adicionar Peças (formsToAdd)', placeholder: 'MyArmor.esp|800'},
      {key: 'formsToRemove', label: 'Remover Peças (formsToRemove)', placeholder: 'Skyrim.esm|12E49'},
    ],
  },
  spell: {
    label: 'Feitiços (spell)',
    defaultFilter: 'filterBySpells',
    commonOps: [
      {key: 'baseCost', label: 'Custo de Magicka (baseCost)', placeholder: '35'},
      {key: 'chargeTime', label: 'Tempo de Carga (chargeTime)', placeholder: '0.5'},
    ],
  },
  leveledList: {
    label: 'Leveled Lists (leveledList)',
    defaultFilter: 'filterByModNames',
    commonOps: [
      {key: 'formsToAdd', label: 'Adicionar Item (formsToAdd)', placeholder: 'MyMod.esp|800~1~1'},
      {key: 'clear', label: 'Limpar Lista (clear)', placeholder: 'true'},
    ],
  },
  movementType: {
    label: 'Movimentação (movementType)',
    defaultFilter: 'filterByMovementTypes',
    commonOps: [{key: 'walkForward', label: 'Velocidade Walk', placeholder: '110'}],
  },
  projectile: {
    label: 'Projéteis (projectile)',
    defaultFilter: 'filterByProjectiles',
    commonOps: [
      {key: 'speed', label: 'Velocidade (speed)', placeholder: '5200'},
      {key: 'gravity', label: 'Gravidade (gravity)', placeholder: '0.25'},
    ],
  },
  race: {
    label: 'Raças (race)',
    defaultFilter: 'filterByRaces',
    commonOps: [
      {key: 'startingHealth', label: 'Vida Base', placeholder: '100'},
      {key: 'carryWeight', label: 'Carga Máxima', placeholder: '300'},
    ],
  },
};
