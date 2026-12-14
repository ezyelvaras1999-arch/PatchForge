import type {KidRule, OnlyPatchRule, SpidRule, TesRecord} from '../types/skyrim';
import {getFolderSpec} from './onlyPatchSchema';

export interface RuleSimulationResult {
  matchedRecords: TesRecord[];
  totalCategoryRecords: number;
  unfilteredGlobalMatch: boolean;
  noOpWithoutFilter: boolean;
}

function splitTokens(val: string): string[] {
  return val
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function buildRecordLookup(records: TesRecord[]) {
  const byRef = new Map<string, TesRecord>();
  const byEditor = new Map<string, TesRecord>();
  for (const r of records) {
    byRef.set(`${r.sourcePlugin.toLowerCase()}|${r.localFormIdHex.toLowerCase()}`, r);
    byRef.set(`${r.sourcePlugin.toLowerCase()}|${r.paddedFormIdHex.toLowerCase()}`, r);
    if (r.editorId) byEditor.set(r.editorId.toLowerCase(), r);
  }
  return {byRef, byEditor};
}

function matchesIdentifier(
  rec: TesRecord,
  token: string,
  lookup: ReturnType<typeof buildRecordLookup>,
): boolean {
  const t = token.trim().toLowerCase();
  if (!t) return false;
  if (t.includes('|')) {
    const [plug, hex] = t.split('|');
    const cleanHex = hex.replace(/^0x/i, '').replace(/^0+/, '') || '0';
    return rec.sourcePlugin.toLowerCase() === plug.trim() && rec.localFormIdHex.toLowerCase() === cleanHex;
  }
  if (t.includes('~')) {
    const [idPart, plug] = t.split('~');
    const cleanPlug = plug.trim();
    if (rec.sourcePlugin.toLowerCase() !== cleanPlug) return false;
    if (idPart.startsWith('0x')) {
      const cleanHex = idPart.slice(2).replace(/^0+/, '') || '0';
      return rec.localFormIdHex.toLowerCase() === cleanHex;
    }
    return rec.editorId.toLowerCase() === idPart.trim();
  }
  if (rec.editorId.toLowerCase() === t) return true;
  const resolved = lookup.byEditor.get(t);
  return resolved ? resolved.id === rec.id : false;
}

function resolveKeywordToken(
  token: string,
  lookup: ReturnType<typeof buildRecordLookup>,
): string {
  const t = token.trim().toLowerCase();
  if (t.includes('|')) {
    const [p, h] = t.split('|');
    return `${p.trim()}|${h.replace(/^0+/, '') || '0'}`;
  }
  const kwRec = lookup.byEditor.get(t);
  if (kwRec) return `${kwRec.sourcePlugin.toLowerCase()}|${kwRec.localFormIdHex.toLowerCase()}`;
  return t;
}

function recHasKeyword(
  rec: TesRecord,
  kwToken: string,
  lookup: ReturnType<typeof buildRecordLookup>,
): boolean {
  const targetRef = resolveKeywordToken(kwToken, lookup);
  const kws = rec.keywords || [];
  for (const k of kws) {
    const low = k.toLowerCase();
    if (low === targetRef) return true;
    const kwObj = lookup.byRef.get(low);
    if (kwObj && kwObj.editorId.toLowerCase() === kwToken.trim().toLowerCase()) return true;
  }
  return false;
}

export function simulateOnlyPatchRule(
  rule: OnlyPatchRule,
  allRecords: TesRecord[],
): RuleSimulationResult {
  const spec = getFolderSpec(rule.category);
  const categorySet = new Set(spec.recordTypes);
  const pool = allRecords.filter((r) => categorySet.has(r.recordType));
  const lookup = buildRecordLookup(allRecords);

  // Parse primary filter + extraFilters (colon separated)
  const pairs: {key: string; value: string}[] = [];
  if (rule.filterType && rule.targets.trim()) {
    pairs.push({key: rule.filterType.trim(), value: rule.targets.trim()});
  }
  if (rule.extraFilters.trim()) {
    for (const seg of rule.extraFilters.split(':')) {
      const eq = seg.indexOf('=');
      if (eq > 0) {
        pairs.push({key: seg.slice(0, eq).trim(), value: seg.slice(eq + 1).trim()});
      }
    }
  }

  const positiveFilters = pairs.filter(
    (p) =>
      p.key.toLowerCase().startsWith('filter') &&
      !p.key.toLowerCase().includes('exclude') &&
      !p.key.toLowerCase().startsWith('skip'),
  );
  const excludeFilters = pairs.filter(
    (p) =>
      p.key.toLowerCase().includes('exclude') ||
      p.key.toLowerCase().startsWith('restrict') ||
      p.key.toLowerCase().startsWith('skip'),
  );

  if (positiveFilters.length === 0 && excludeFilters.length === 0) {
    if (!spec.noFilterAppliesToAll) {
      return {
        matchedRecords: [],
        totalCategoryRecords: pool.length,
        unfilteredGlobalMatch: false,
        noOpWithoutFilter: true,
      };
    }
    return {
      matchedRecords: pool,
      totalCategoryRecords: pool.length,
      unfilteredGlobalMatch: true,
      noOpWithoutFilter: false,
    };
  }

  const checkSingleFilter = (rec: TesRecord, key: string, value: string): boolean => {
    const kl = key.toLowerCase();
    const tokens = splitTokens(value);
    if (tokens.length === 0) return false;

    if (kl === spec.primaryFilter.toLowerCase() || kl === 'filterbyforms') {
      return tokens.some((tok) => matchesIdentifier(rec, tok, lookup));
    }
    if (kl === 'filterbykeywords') {
      return tokens.every((tok) => recHasKeyword(rec, tok, lookup));
    }
    if (kl === 'filterbykeywordsor') {
      return tokens.some((tok) => recHasKeyword(rec, tok, lookup));
    }
    if (kl === 'filterbyeditoridcontains') {
      const ed = rec.editorId.toLowerCase();
      return tokens.every((tok) => ed.includes(tok.toLowerCase()));
    }
    if (kl === 'filterbyeditoridcontainsor') {
      const ed = rec.editorId.toLowerCase();
      return tokens.some((tok) => ed.includes(tok.toLowerCase()));
    }
    if (kl === 'filterbynamecontains') {
      const fn = rec.fullName.toLowerCase();
      return tokens.every((tok) => fn.includes(tok.toLowerCase()));
    }
    if (kl === 'filterbynamecontainsor') {
      const fn = rec.fullName.toLowerCase();
      return tokens.some((tok) => fn.includes(tok.toLowerCase()));
    }
    if (kl === 'filterbymodnames') {
      return tokens.some((tok) => rec.sourcePlugin === tok);
    }
    if (kl === 'filterbyarmortypes') {
      return tokens.some((tok) => rec.meta?.armorType === tok.toLowerCase());
    }
    if (kl === 'filterbybipedslots') {
      const slots = rec.meta?.bipedSlots || [];
      return tokens.every((tok) => slots.includes(Number(tok)));
    }
    if (kl === 'filterbybipedslotsor') {
      const slots = rec.meta?.bipedSlots || [];
      return tokens.some((tok) => slots.includes(Number(tok)));
    }
    if (kl === 'filterbyanimationtypeor') {
      return tokens.some((tok) => rec.meta?.animationType === tok.toLowerCase());
    }
    if (kl === 'filterbygender') {
      return rec.meta?.gender === value.toLowerCase();
    }
    if (kl === 'filterbyessential') {
      return Boolean(rec.meta?.essential) === (value.toLowerCase() === 'true');
    }
    if (kl === 'filterbyprotected') {
      return Boolean(rec.meta?.protected) === (value.toLowerCase() === 'true');
    }
    if (kl === 'filterbyraces') {
      return tokens.some((tok) => {
        if (!rec.meta?.race) return false;
        const target = lookup.byEditor.get(tok.toLowerCase());
        const ref = target ? `${target.sourcePlugin}|${target.localFormIdHex}`.toLowerCase() : tok.toLowerCase();
        return rec.meta.race.toLowerCase() === ref;
      });
    }
    if (kl === 'filterbyfactions' || kl === 'filterbyfactionsor') {
      const facs = (rec.meta?.factions || []).map((f) => f.toLowerCase());
      const test = (tok: string) => {
        const target = lookup.byEditor.get(tok.toLowerCase());
        const ref = target ? `${target.sourcePlugin}|${target.localFormIdHex}`.toLowerCase() : tok.toLowerCase();
        return facs.includes(ref);
      };
      return kl === 'filterbyfactions' ? tokens.every(test) : tokens.some(test);
    }
    if (kl === 'filterbymgefs' || kl === 'filterbymgefsor') {
      const mgefs = (rec.magicEffects || []).map((m) => m.toLowerCase());
      const test = (tok: string) => {
        const target = lookup.byEditor.get(tok.toLowerCase());
        const ref = target ? `${target.sourcePlugin}|${target.localFormIdHex}`.toLowerCase() : tok.toLowerCase();
        return mgefs.includes(ref);
      };
      return kl === 'filterbymgefs' ? tokens.every(test) : tokens.some(test);
    }
    if (kl === 'filterbyworkbenchkeywords') {
      return tokens.some((tok) => {
        if (!rec.meta?.workbenchKeyword) return false;
        const target = lookup.byEditor.get(tok.toLowerCase());
        const ref = target ? `${target.sourcePlugin}|${target.localFormIdHex}`.toLowerCase() : tok.toLowerCase();
        return rec.meta.workbenchKeyword.toLowerCase() === ref;
      });
    }
    return false;
  };

  const checkExcludeOrRestrict = (rec: TesRecord, key: string, value: string): boolean => {
    const kl = key.toLowerCase();
    const tokens = splitTokens(value);
    if (tokens.length === 0) return true;

    if (kl.endsWith('excluded') || kl.endsWith('exclude')) {
      if (kl.includes('keyword')) {
        return !tokens.some((tok) => recHasKeyword(rec, tok, lookup));
      }
      if (kl.includes('editoridcontains')) {
        const ed = rec.editorId.toLowerCase();
        return !tokens.some((tok) => ed.includes(tok.toLowerCase()));
      }
      if (kl.includes('namecontains')) {
        const fn = rec.fullName.toLowerCase();
        return !tokens.some((tok) => fn.includes(tok.toLowerCase()));
      }
      if (kl.includes('armortype')) {
        return !tokens.some((tok) => rec.meta?.armorType === tok.toLowerCase());
      }
      if (kl.includes('bipedslot')) {
        const slots = rec.meta?.bipedSlots || [];
        return !tokens.some((tok) => slots.includes(Number(tok)));
      }
      return !tokens.some((tok) => matchesIdentifier(rec, tok, lookup));
    }

    if (kl === 'restricttokeywords') {
      return tokens.some((tok) => recHasKeyword(rec, tok, lookup));
    }
    if (kl === 'restricttobipedslots') {
      const slots = rec.meta?.bipedSlots || [];
      return tokens.some((tok) => slots.includes(Number(tok)));
    }
    if (kl === 'restricttogender') {
      return rec.meta?.gender === value.toLowerCase();
    }
    if (kl === 'restricttobolts') {
      return Boolean(rec.meta?.isBolt);
    }
    return true;
  };

  const matched = pool.filter((rec) => {
    // Different positive filters add up (OR between different filters) per OnlyPatch Guide 2.6
    const passesPositive =
      positiveFilters.length === 0 ||
      positiveFilters.some((f) => checkSingleFilter(rec, f.key, f.value));
    if (!passesPositive) return false;

    return excludeFilters.every((f) => checkExcludeOrRestrict(rec, f.key, f.value));
  });

  return {
    matchedRecords: matched,
    totalCategoryRecords: pool.length,
    unfilteredGlobalMatch: false,
    noOpWithoutFilter: false,
  };
}

export function simulateKidRule(rule: KidRule, allRecords: TesRecord[]): RuleSimulationResult {
  const typeMap: Record<string, string[]> = {
    Armor: ['ARMO'],
    Weapon: ['WEAP'],
    Ammo: ['AMMO'],
    'Magic Effect': ['MGEF'],
    Potion: ['ALCH'],
    Scroll: ['SCRL'],
    Ingredient: ['INGR'],
    Book: ['BOOK'],
    'Misc Item': ['MISC'],
    'Soul Gem': ['SLGM'],
    Spell: ['SPEL'],
    Location: ['LCTN'],
    Race: ['RACE'],
    Enchantment: ['ENCH'],
  };
  const cats = new Set(typeMap[rule.targetType] || []);
  const pool = cats.size > 0 ? allRecords.filter((r) => cats.has(r.recordType)) : allRecords;
  const lookup = buildRecordLookup(allRecords);

  const tokens = splitTokens(rule.targets);
  if (tokens.length === 0 || tokens[0].toUpperCase() === 'NONE') {
    return {
      matchedRecords: pool,
      totalCategoryRecords: pool.length,
      unfilteredGlobalMatch: true,
      noOpWithoutFilter: false,
    };
  }

  const matched = pool.filter((rec) =>
    tokens.some((tok) => {
      const t = tok.toLowerCase();
      if (t.endsWith('.esp') || t.endsWith('.esm')) {
        return rec.sourcePlugin.toLowerCase() === t || rec.loadedFromPlugin.toLowerCase() === t;
      }
      if (t.includes('.nif')) {
        return (rec.meta?.model || '').toLowerCase().includes(t);
      }
      if (t.includes('~')) {
        return matchesIdentifier(rec, tok, lookup);
      }
      if (t.includes('*')) {
        const regex = new RegExp('^' + t.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$', 'i');
        return regex.test(rec.fullName) || regex.test(rec.editorId);
      }
      return (
        rec.editorId.toLowerCase() === t ||
        rec.fullName.toLowerCase().includes(t)
      );
    }),
  );

  return {
    matchedRecords: matched,
    totalCategoryRecords: pool.length,
    unfilteredGlobalMatch: false,
    noOpWithoutFilter: false,
  };
}

export function simulateSpidRule(rule: SpidRule, allRecords: TesRecord[]): RuleSimulationResult {
  const pool = allRecords.filter((r) => r.recordType === 'NPC_');
  const strTokens = splitTokens(rule.stringFilters).filter((t) => t.toUpperCase() !== 'NONE');
  const formTokens = splitTokens(rule.formFilters).filter((t) => t.toUpperCase() !== 'NONE');

  const matched = pool.filter((npc) => {
    if (rule.traits.gender === 'M' && npc.meta?.gender !== 'male') return false;
    if (rule.traits.gender === 'F' && npc.meta?.gender !== 'female') return false;
    if (rule.traits.unique === 'U' && !npc.meta?.unique) return false;
    if (rule.traits.unique === '-U' && npc.meta?.unique) return false;

    if (strTokens.length > 0) {
      const ok = strTokens.some((tok) => {
        const clean = tok.replace(/^-/, '').toLowerCase();
        const regex = new RegExp('^' + clean.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$', 'i');
        const hit = regex.test(npc.fullName) || regex.test(npc.editorId);
        return tok.startsWith('-') ? !hit : hit;
      });
      if (!ok) return false;
    }

    if (formTokens.length > 0) {
      const npcLower = [
        npc.meta?.race || '',
        npc.meta?.npcClass || '',
        ...(npc.meta?.factions || []),
        ...(npc.keywords || []),
      ]
        .join(' ')
        .toLowerCase();
      for (const tok of formTokens) {
        const neg = tok.startsWith('-');
        const clean = tok.replace(/^-/, '').toLowerCase();
        if (neg && npcLower.includes(clean)) return false;
      }
    }

    return true;
  });

  return {
    matchedRecords: matched,
    totalCategoryRecords: pool.length,
    unfilteredGlobalMatch: strTokens.length === 0 && formTokens.length === 0,
    noOpWithoutFilter: false,
  };
}
