import type {
  ExistingPatchFile,
  I18nLocale,
  KidRule,
  OnlyPatchCategory,
  OnlyPatchRule,
  PluginInfo,
  RuleDiagnostic,
  SpidRule,
  TesRecord,
} from '../types/skyrim';
import {getFolderSpec} from './onlyPatchSchema';

export function formatRecordForSpidOrKid(record: TesRecord): string {
  return `0x${record.localFormIdHex}~${record.sourcePlugin}`;
}

export function formatRecordForOnlyPatch(record: TesRecord): string {
  return `${record.sourcePlugin}|${record.localFormIdHex}`;
}

const RACE_SPACE_KEYS = new Set(['startinghealthmult', 'startingstaminamult', 'startingmagickamult']);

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
  const targets = rule.targets.trim() || 'NONE';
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
  const segments: string[] = [];
  if (rule.filterType.trim() && rule.targets.trim()) {
    segments.push(`${rule.filterType.trim()}=${rule.targets.trim()}`);
  }
  const extra = rule.extraFilters.trim();
  if (extra) {
    segments.push(extra);
  }
  for (const op of rule.operations) {
    const k = op.key.trim();
    const v = op.value.trim();
    if (!k || !v) continue;
    // Creator's Guide p.43: race startingHealthMult= 1.5 requires a space after '='
    if (rule.category === 'race' && RACE_SPACE_KEYS.has(k.toLowerCase())) {
      segments.push(`${k}= ${v}`);
    } else {
      segments.push(`${k}=${v}`);
    }
  }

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

  // SPID v7.2.0-LE: Data\*_DISTR.ini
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
    const header = `; Skyrim LE PatchForge — SPID v7.2.0-LE (${rules.length})\n\n`;
    files.push({
      path: `Data/${fileName}`,
      framework: 'SPID',
      content: header + rules.map(serializeSpidRule).join('\n'),
      ruleCount: rules.length,
    });
  }

  // KID v5.0.1-LE primary path: Data\KeywordItemDistributor\*_KID.ini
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
    const header = `; Skyrim LE PatchForge — KID v5.0.1-LE (${rules.length})\n\n`;
    files.push({
      path: `Data/KeywordItemDistributor/${fileName}`,
      framework: 'KID',
      content: header + rules.map(serializeKidRule).join('\n'),
      ruleCount: rules.length,
    });
  }

  // OnlyPatch v1.0.0 LE: Data\SKSE\Plugins\SkyPatcher\<folder>\<file>.ini
  const opByPath = new Map<string, OnlyPatchRule[]>();
  for (const r of onlyPatchRules) {
    if (!r.enabled) continue;
    const rawName = (r.targetFile.trim() || `PatchForge_${r.category}.ini`).replace(/^.*[\\/]/, '');
    const fileName = rawName.toLowerCase().endsWith('.ini') ? rawName : `${rawName}.ini`;
    const fullPath = `Data/SKSE/Plugins/SkyPatcher/${r.category}/${fileName}`;
    const list = opByPath.get(fullPath) || [];
    list.push(r);
    opByPath.set(fullPath, list);
  }
  for (const [fullPath, rules] of opByPath.entries()) {
    const header = `; Skyrim LE PatchForge — OnlyPatch v1.0.0 LE (${rules.length})\n\n`;
    files.push({
      path: fullPath,
      framework: 'OnlyPatch',
      content: header + rules.map(serializeOnlyPatchRule).join('\n'),
      ruleCount: rules.length,
    });
  }

  return files;
}

const MSG = {
  en: {
    pluginMissing: (p: string) => `Plugin "${p}" is not in your loaded plugins list.`,
    pluginDisabled: (p: string) => `Plugin "${p}" is disabled in your load order.`,
    spidFormReq: 'Source FormID~Plugin or EditorID is required.',
    spidTildePlugin: 'After "~", provide a valid plugin (.esp or .esm).',
    spidTildeId: 'Before "~", use hex FormID (0x...) or EditorID.',
    spidMergeMapper: 'MergeMapper syntax is NOT supported on Skyrim LE (KID/SPID logs confirm this).',
    chanceInt: 'Chance must be an integer between 1 and 100.',
    countInt: 'Count should usually be a positive integer.',
    spidDup: 'Duplicate active SPID rule detected.',
    spidExisting: (m: string, p: string) => `Form already referenced in ${m} (${p}).`,
    spidValid: 'Valid SPID LE syntax',
    kidKwReq: 'Keyword (FormID~Plugin or dynamic EditorID) is required.',
    kidNoTargets: 'Empty targets: will apply keyword to EVERY record of this type.',
    kidDup: 'Duplicate KID rule in current list.',
    kidExisting: (m: string) => `Similar KID rule already exists in ${m}.`,
    kidValid: 'Valid KID LE syntax',
    opNoFilterGlobal: (cat: string) =>
      `No filter set: in "${cat}\\", this line will modify EVERY record of this category in the game (except player).`,
    opNoFilterNoop: (cat: string) =>
      `In "${cat}\\", a line without any filter does nothing — specify targets or a filter.`,
    opOpsReq: 'Add at least one action operation (e.g. attackDamage=14).',
    opCaseMismatch: (typed: string, exact: string) =>
      `Case-sensitive key (Aa): "${typed}" will be ignored by OnlyPatch — write "${exact}".`,
    opCommaDecimal: (k: string) =>
      `Decimal comma detected in "${k}": OnlyPatch reads "1,5" as "1" — always use a dot (1.5).`,
    opInlineComment: 'End-of-line ";" comments are absorbed into values — put comments on their own line starting with ";".',
    opFatalBiped: 'FATAL FOLDER STOP: Biped slots in armor\\ must be numbers 0..31 (game slot minus 30), never text.',
    opFatalMgef4: 'FATAL FOLDER STOP: mgefsToAdd requires all 4 tilde fields (MGEF~mag~dur~area).',
    opFatalTxst3: 'FATAL FOLDER STOP: alternateTexturesToAdd requires 3 tilde fields (TXST~3DName~index).',
    opRequirePluginFormId: (k: string) =>
      `OnlyPatch requires Plugin|FormID=number for "${k}" (EditorID alone is not accepted here).`,
    opCostOverrideHint: 'baseCost only takes effect if "setFlags=costoverride" is also included on the line.',
    opFullNameTilde: 'Text values (fullName / magicItemDescription) must be wrapped in ~...~ without inner tildes.',
    opBadHex: (tok: string) => `Invalid hexadecimal FormID in "${tok}".`,
    opConflictInternal: (t: string, k: string, f: string) =>
      `Internal conflict: "${t}" already modifies "${k}" in ${f}.`,
    opExistingConflict: (m: string, p: string) => `May overlap existing patch in ${m} (${p}).`,
    opValid: 'Valid OnlyPatch LE syntax',
  },
  'pt-BR': {
    pluginMissing: (p: string) => `Plugin "${p}" não consta na ordem de carga carregada.`,
    pluginDisabled: (p: string) => `Plugin "${p}" está desativado na ordem de carga.`,
    spidFormReq: 'FormID~Plugin ou EditorID de origem é obrigatório.',
    spidTildePlugin: 'Após "~", informe um plugin válido (.esp ou .esm).',
    spidTildeId: 'Antes de "~", informe FormID hex (0x...) ou EditorID.',
    spidMergeMapper: 'Sintaxe MergeMapper NÃO funciona no Skyrim LE (confirmado nos logs do LE).',
    chanceInt: 'Chance deve ser um inteiro entre 1 e 100.',
    countInt: 'Count geralmente deve ser um inteiro positivo.',
    spidDup: 'Regra SPID duplicada com outra entrada ativa.',
    spidExisting: (m: string, p: string) => `Registro já referenciado em ${m} (${p}).`,
    spidValid: 'Sintaxe SPID LE válida',
    kidKwReq: 'Keyword (FormID~Plugin ou novo EditorID dinâmico) é obrigatória.',
    kidNoTargets: 'Alvos vazios: aplicará a keyword em TODOS os registros deste tipo.',
    kidDup: 'Regra KID duplicada na lista atual.',
    kidExisting: (m: string) => `Combinação semelhante já existe em ${m}.`,
    kidValid: 'Sintaxe KID LE válida',
    opNoFilterGlobal: (cat: string) =>
      `Linha sem filtro: em "${cat}\\", esta regra alterará TODOS os registros dessa categoria no jogo (exceto o Player).`,
    opNoFilterNoop: (cat: string) =>
      `Em "${cat}\\", uma linha sem filtro não altera nada — defina alvos ou filtros.`,
    opOpsReq: 'Adicione ao menos uma operação (ex.: attackDamage=14).',
    opCaseMismatch: (typed: string, exact: string) =>
      `Chave sensível a maiúsculas (Aa): "${typed}" será ignorada pelo OnlyPatch — escreva "${exact}".`,
    opCommaDecimal: (k: string) =>
      `Vírgula decimal detectada em "${k}": o OnlyPatch lê "1,5" como "1" — use sempre ponto (1.5).`,
    opInlineComment: 'Comentário ";" no fim da linha é engolido pelo valor — comentários só funcionam no início da linha.',
    opFatalBiped: 'ERRO FATAL DE PASTA: Slots em armor\\ devem ser números 0..31 (slot do jogo menos 30), nunca texto.',
    opFatalMgef4: 'ERRO FATAL DE PASTA: mgefsToAdd exige os 4 campos separados por ~ (MGEF~mag~dur~area).',
    opFatalTxst3: 'ERRO FATAL DE PASTA: alternateTexturesToAdd exige 3 campos separados por ~ (TXST~3DName~index).',
    opRequirePluginFormId: (k: string) =>
      `OnlyPatch exige o formato Plugin|FormID=número em "${k}" (EditorID não é aceito aqui).`,
    opCostOverrideHint: 'baseCost só funciona se você também adicionar "setFlags=costoverride" na mesma linha.',
    opFullNameTilde: 'Textos (fullName / magicItemDescription) devem ficar entre ~...~ sem til interno.',
    opBadHex: (tok: string) => `FormID hexadecimal inválido em "${tok}".`,
    opConflictInternal: (t: string, k: string, f: string) =>
      `Conflito interno: "${t}" já altera "${k}" em ${f}.`,
    opExistingConflict: (m: string, p: string) =>
      `Possível sobrescrita com patch existente em ${m} (${p}).`,
    opValid: 'Sintaxe OnlyPatch LE válida',
  },
  es: {
    pluginMissing: (p: string) => `El plugin "${p}" no figura en el orden de carga.`,
    pluginDisabled: (p: string) => `El plugin "${p}" está desactivado en el orden de carga.`,
    spidFormReq: 'El FormID~Plugin o EditorID de origen es obligatorio.',
    spidTildePlugin: 'Después de "~", indica un plugin válido (.esp o .esm).',
    spidTildeId: 'Antes de "~", usa FormID hex (0x...) o EditorID.',
    spidMergeMapper: 'La sintaxis MergeMapper NO funciona en Skyrim LE.',
    chanceInt: 'Chance debe ser un entero entre 1 y 100.',
    countInt: 'Count suele ser un entero positivo.',
    spidDup: 'Regla SPID duplicada con otra entrada activa.',
    spidExisting: (m: string, p: string) => `Registro ya referenciado en ${m} (${p}).`,
    spidValid: 'Sintaxis SPID LE válida',
    kidKwReq: 'La Keyword (FormID~Plugin o EditorID dinámico) es obligatoria.',
    kidNoTargets: 'Objetivos vacíos: aplicará la keyword a TODOS los registros de este tipo.',
    kidDup: 'Regla KID duplicada en la lista actual.',
    kidExisting: (m: string) => `Ya existe una combinación similar en ${m}.`,
    kidValid: 'Sintaxis KID LE válida',
    opNoFilterGlobal: (cat: string) =>
      `Sin filtro: en "${cat}\\", esta línea modificará TODOS los registros de esta categoría en el juego (salvo el jugador).`,
    opNoFilterNoop: (cat: string) =>
      `En "${cat}\\", una línea sin filtro no hace nada — define objetivos o filtros.`,
    opOpsReq: 'Añade al menos una operación (ej.: attackDamage=14).',
    opCaseMismatch: (typed: string, exact: string) =>
      `Clave sensible a mayúsculas (Aa): "${typed}" será ignorada por OnlyPatch — escribe "${exact}".`,
    opCommaDecimal: (k: string) =>
      `Coma decimal detectada en "${k}": OnlyPatch lee "1,5" como "1" — usa siempre punto (1.5).`,
    opInlineComment: 'Los comentarios ";" al final de línea se absorben en el valor — ponlos al inicio de línea.',
    opFatalBiped: 'ERROR FATAL DE CARPETA: Los slots en armor\\ deben ser números 0..31 (slot menos 30), nunca texto.',
    opFatalMgef4: 'ERROR FATAL DE CARPETA: mgefsToAdd exige los 4 campos con ~ (MGEF~mag~dur~area).',
    opFatalTxst3: 'ERROR FATAL DE CARPETA: alternateTexturesToAdd exige 3 campos con ~ (TXST~3DName~index).',
    opRequirePluginFormId: (k: string) =>
      `OnlyPatch exige Plugin|FormID=número en "${k}" (no acepta EditorID aquí).`,
    opCostOverrideHint: 'baseCost solo surte efecto si incluyes también "setFlags=costoverride" en la línea.',
    opFullNameTilde: 'Los textos (fullName / magicItemDescription) deben ir entre ~...~ sin tilde interna.',
    opBadHex: (tok: string) => `FormID hexadecimal inválido en "${tok}".`,
    opConflictInternal: (t: string, k: string, f: string) =>
      `Conflicto interno: "${t}" ya modifica "${k}" en ${f}.`,
    opExistingConflict: (m: string, p: string) =>
      `Posible solapamiento con parche existente en ${m} (${p}).`,
    opValid: 'Sintaxis OnlyPatch LE válida',
  },
};

function checkPluginReference(ref: string, loadedPlugins: PluginInfo[], locale: I18nLocale): string | null {
  if (loadedPlugins.length === 0) return null;
  const m = MSG[locale];
  const match = ref.match(/~([^|,\s]+\.(?:esp|esm))/i) || ref.match(/([^|,\s]+\.(?:esp|esm))\|/i);
  if (!match) return null;
  const pluginName = match[1].toLowerCase();
  const found = loadedPlugins.find((p) => p.filename.toLowerCase() === pluginName);
  if (!found) return m.pluginMissing(match[1]);
  if (!found.enabled) return m.pluginDisabled(match[1]);
  return null;
}

export function validateSpidRule(
  rule: SpidRule,
  allRules: SpidRule[],
  loadedPlugins: PluginInfo[],
  existingPatches: ExistingPatchFile[],
  locale: I18nLocale = 'pt-BR',
): RuleDiagnostic {
  const m = MSG[locale];
  const errors: string[] = [];
  const warnings: string[] = [];

  const formRef = rule.formOrEditorId.trim();
  if (!formRef || formRef.toUpperCase() === 'NONE') {
    errors.push(m.spidFormReq);
  } else {
    if (formRef.includes('$') || rule.formFilters.includes('$')) {
      errors.push(m.spidMergeMapper);
    }
    if (formRef.includes('~')) {
      const [idPart, pluginPart] = formRef.split('~');
      if (!pluginPart || !/\.(esp|esm)$/i.test(pluginPart.trim())) {
        errors.push(m.spidTildePlugin);
      }
      if (!/^(0x[0-9a-fA-F]{1,8}|[A-Za-z0-9_]+)$/.test(idPart.trim())) {
        errors.push(m.spidTildeId);
      }
      const pluginWarn = checkPluginReference(formRef, loadedPlugins, locale);
      if (pluginWarn) warnings.push(pluginWarn);
    }
  }

  if (rule.chance.trim()) {
    const num = Number(rule.chance.trim());
    if (!Number.isInteger(num) || num < 1 || num > 100) {
      errors.push(m.chanceInt);
    }
  }

  if (rule.count.trim() && !/^\d+$/.test(rule.count.trim()) && rule.count.trim() !== 'NONE') {
    warnings.push(m.countInt);
  }

  const dup = allRules.find(
    (other) =>
      other.id !== rule.id &&
      other.enabled &&
      other.formType === rule.formType &&
      other.formOrEditorId.trim().toLowerCase() === formRef.toLowerCase() &&
      other.stringFilters.trim().toLowerCase() === rule.stringFilters.trim().toLowerCase() &&
      other.formFilters.trim().toLowerCase() === rule.formFilters.trim().toLowerCase(),
  );
  if (dup) warnings.push(m.spidDup);

  if (formRef) {
    const existingHit = existingPatches.find(
      (p) =>
        p.framework === 'SPID' &&
        p.lines.some((l) => l.toLowerCase().includes(formRef.toLowerCase())),
    );
    if (existingHit) {
      warnings.push(m.spidExisting(existingHit.modName, existingHit.relativePath));
    }
  }

  if (errors.length > 0) return {severity: 'error', messages: [...errors, ...warnings]};
  if (warnings.length > 0) return {severity: 'warning', messages: warnings};
  return {severity: 'valid', messages: [m.spidValid]};
}

export function validateKidRule(
  rule: KidRule,
  allRules: KidRule[],
  loadedPlugins: PluginInfo[],
  existingPatches: ExistingPatchFile[],
  locale: I18nLocale = 'pt-BR',
): RuleDiagnostic {
  const m = MSG[locale];
  const errors: string[] = [];
  const warnings: string[] = [];

  const kw = rule.keyword.trim();
  if (!kw) {
    errors.push(m.kidKwReq);
  } else {
    if (kw.includes('$') || rule.targets.includes('$')) {
      errors.push(m.spidMergeMapper);
    }
    if (kw.includes('~')) {
      const pluginWarn = checkPluginReference(kw, loadedPlugins, locale);
      if (pluginWarn) warnings.push(pluginWarn);
    }
  }

  if (rule.chance.trim()) {
    const num = Number(rule.chance.trim());
    if (!Number.isInteger(num) || num < 1 || num > 100) {
      errors.push(m.chanceInt);
    }
  }

  if (!rule.targets.trim()) {
    warnings.push(m.kidNoTargets);
  } else {
    for (const token of rule.targets.split(',').map((t) => t.trim()).filter(Boolean)) {
      const warn = checkPluginReference(token, loadedPlugins, locale);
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
  if (dup) warnings.push(m.kidDup);

  if (kw && rule.targets.trim()) {
    const firstTarget = rule.targets.split(',')[0].trim().toLowerCase();
    const existingHit = existingPatches.find(
      (p) =>
        p.framework === 'KID' &&
        p.lines.some(
          (l) => l.toLowerCase().includes(kw.toLowerCase()) && l.toLowerCase().includes(firstTarget),
        ),
    );
    if (existingHit) warnings.push(m.kidExisting(existingHit.modName));
  }

  if (errors.length > 0) return {severity: 'error', messages: [...errors, ...warnings]};
  if (warnings.length > 0) return {severity: 'warning', messages: warnings};
  return {severity: 'valid', messages: [m.kidValid]};
}

export function validateOnlyPatchRule(
  rule: OnlyPatchRule,
  allRules: OnlyPatchRule[],
  loadedPlugins: PluginInfo[],
  existingPatches: ExistingPatchFile[],
  locale: I18nLocale = 'pt-BR',
): RuleDiagnostic {
  const m = MSG[locale];
  const spec = getFolderSpec(rule.category);
  const errors: string[] = [];
  const warnings: string[] = [];

  const hasTargets = Boolean(rule.targets.trim());
  const hasExtraFilter = rule.extraFilters
    .split(':')
    .some((seg) => seg.trim().toLowerCase().startsWith('filter'));

  if (!hasTargets && !hasExtraFilter) {
    if (spec.noFilterAppliesToAll) {
      warnings.push(m.opNoFilterGlobal(rule.category));
    } else {
      errors.push(m.opNoFilterNoop(rule.category));
    }
  }

  // Validate targets (Plugin|FormID or EditorID depending on filter)
  if (hasTargets) {
    const tokens = rule.targets.split(',').map((t) => t.trim()).filter(Boolean);
    for (const token of tokens) {
      if (token.includes('|')) {
        const parts = token.split('|');
        const hexPart = parts[1] || '';
        if (!/^(?:0x)?[0-9a-fA-F]{1,8}$/.test(hexPart.trim())) {
          errors.push(m.opBadHex(token));
          break;
        }
      }
      const warn = checkPluginReference(token, loadedPlugins, locale);
      if (warn) {
        warnings.push(warn);
        break;
      }
    }
  }

  // Check fatal armor biped slots
  if (
    rule.category === 'armor' &&
    (rule.filterType.toLowerCase().includes('bipedslot') ||
      rule.extraFilters.toLowerCase().includes('bipedslots'))
  ) {
    const slotSrc = rule.filterType.toLowerCase().includes('bipedslot')
      ? rule.targets
      : (rule.extraFilters.match(/bipedslots\w*=([^:]+)/i)?.[1] || '');
    for (const s of slotSrc.split(',').map((x) => x.trim()).filter(Boolean)) {
      if (!/^\d+$/.test(s) || Number(s) < 0 || Number(s) > 31) {
        errors.push(m.opFatalBiped);
        break;
      }
    }
  }

  // Check LE-ignored filters in extraFilters or primary filter
  if (spec.ignoredOnLe) {
    const ftLow = rule.filterType.toLowerCase();
    if (spec.ignoredOnLe[ftLow]) {
      warnings.push(spec.ignoredOnLe[ftLow]);
    }
  }

  const validOps = rule.operations.filter((o) => o.key.trim() && o.value.trim());
  if (validOps.length === 0) {
    errors.push(m.opOpsReq);
  }

  let hasBaseCost = false;
  let hasCostOverride = false;

  for (const op of validOps) {
    const k = op.key.trim();
    const kl = k.toLowerCase();
    const v = op.value.trim();

    if (v.includes(';')) {
      errors.push(m.opInlineComment);
    }

    // Appendix A LE-ignored key check
    if (spec.ignoredOnLe?.[kl]) {
      errors.push(`${k}: ${spec.ignoredOnLe[kl]}`);
      continue;
    }

    // Exact Aa case-sensitivity check against folder actions
    const actionDef = spec.actions.find((a) => a.key.toLowerCase() === kl);
    if (actionDef?.caseSensitive && actionDef.key !== k) {
      errors.push(m.opCaseMismatch(k, actionDef.key));
    }

    // Comma decimal check
    if (
      (actionDef?.valueType === 'number' ||
        actionDef?.valueType === 'wholeNumber' ||
        actionDef?.valueType === 'spaceAfterEqNumber') &&
      /^\s*-?\d+,\d+\s*$/.test(v)
    ) {
      errors.push(m.opCommaDecimal(k));
    }

    // Fatal folder-stopping checks (Section 5.3)
    if (kl === 'mgefstoadd') {
      const items = v.split(',').map((s) => s.trim()).filter(Boolean);
      for (const item of items) {
        const parts = item.split('~');
        if (parts.length < 4 || parts.slice(0, 4).some((p) => !p.trim())) {
          errors.push(m.opFatalMgef4);
          break;
        }
      }
    }
    if (kl === 'alternatetexturestoadd') {
      const items = v.split(',').map((s) => s.trim()).filter(Boolean);
      for (const item of items) {
        const parts = item.split('~');
        if (parts.length < 3 || !/^\d+$/.test(parts[2].trim())) {
          errors.push(m.opFatalTxst3);
          break;
        }
      }
    }

    // NPC objectsToAdd / factionsToAdd must be Plugin|FormID=N
    if (rule.category === 'npc' && (kl === 'objectstoadd' || kl === 'factionstoadd')) {
      const entries = v.split(',').map((s) => s.trim()).filter(Boolean);
      for (const ent of entries) {
        if (!/^[^|]+\.(?:esp|esm)\|(?:0x)?[0-9a-fA-F]+=\d+$/i.test(ent)) {
          errors.push(m.opRequirePluginFormId(k));
          break;
        }
      }
    }

    // fullName / magicItemDescription ~text~ check
    if (kl === 'fullname' || kl === 'magicitemdescription') {
      if (!v.startsWith('~') || !v.endsWith('~') || v.length < 2 || v.slice(1, -1).includes('~')) {
        errors.push(m.opFullNameTilde);
      }
    }

    if (kl === 'basecost') hasBaseCost = true;
    if (kl === 'setflags' && v.toLowerCase().includes('costoverride')) hasCostOverride = true;
  }

  if (hasBaseCost && (rule.category === 'spell' || rule.category === 'enchantment') && !hasCostOverride) {
    warnings.push(m.opCostOverrideHint);
  }

  // Conflict checks across rules & existing INIs
  const targetTokens = rule.targets
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  const opKeys = validOps.map((o) => o.key.trim().toLowerCase());

  for (const other of allRules) {
    if (other.id === rule.id || !other.enabled || other.category !== rule.category) continue;
    const otherTargets = other.targets
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    const sharedTarget = targetTokens.find((t) => otherTargets.includes(t));
    if (sharedTarget) {
      const sharedOp = other.operations.find((o) => opKeys.includes(o.key.trim().toLowerCase()));
      if (sharedOp) {
        warnings.push(m.opConflictInternal(sharedTarget, sharedOp.key, other.targetFile));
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
      warnings.push(m.opExistingConflict(existingHit.modName, existingHit.relativePath));
    }
  }

  if (errors.length > 0) return {severity: 'error', messages: [...errors, ...warnings]};
  if (warnings.length > 0) return {severity: 'warning', messages: warnings};
  return {severity: 'valid', messages: [m.opValid]};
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

    results.push({
      spidOrKid: line,
      onlyPatch: line,
      label: line,
    });
  }

  return results;
}

export function getDefaultFilterForCategory(cat: OnlyPatchCategory): string {
  return getFolderSpec(cat).primaryFilter;
}
