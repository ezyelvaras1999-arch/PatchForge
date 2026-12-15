import type {
  ExistingPatchFile,
  KidRule,
  KidTargetType,
  OnlyPatchCategory,
  OnlyPatchOperation,
  OnlyPatchRule,
  SpidFormType,
  SpidRule,
} from '../types/skyrim';
import {getFolderSpec, ONLYPATCH_FOLDERS} from './onlyPatchSchema';

const SPID_TYPES: SpidFormType[] = [
  'Spell',
  'Perk',
  'Item',
  'Shout',
  'Package',
  'Outfit',
  'Keyword',
  'Faction',
  'Skin',
  'LevSpell',
  'FormList',
  'DeathItem',
  'ExclusiveGroup',
];

const KID_TYPES: KidTargetType[] = [
  'Armor',
  'Weapon',
  'Ammo',
  'Magic Effect',
  'Potion',
  'Scroll',
  'Ingredient',
  'Book',
  'Misc Item',
  'Key',
  'Soul Gem',
  'Spell',
  'Location',
  'Activator',
  'Flora',
  'Furniture',
  'Race',
  'Talking Activator',
  'Enchantment',
];

function makeId(prefix: string, index: number): string {
  return `${prefix}-imp-${Date.now().toString(36)}-${index}-${Math.random().toString(36).slice(2, 5)}`;
}

function baseNameOf(relPath: string): string {
  const parts = relPath.replace(/\\/g, '/').split('/').filter(Boolean);
  return parts[parts.length - 1] || 'Imported.ini';
}

function detectOnlyPatchCategory(relPath: string): OnlyPatchCategory {
  const norm = relPath.replace(/\\/g, '/').toLowerCase();
  const match = norm.match(/skse\/plugins\/skypatcher\/([^/]+)\//i);
  if (match) {
    const folderLower = match[1].toLowerCase();
    const spec = ONLYPATCH_FOLDERS.find((f) => f.folder.toLowerCase() === folderLower);
    if (spec) return spec.folder;
  }
  return 'weapon';
}

function isFilterKey(key: string, specFilters: string[]): boolean {
  const kl = key.toLowerCase();
  if (specFilters.some((f) => f.toLowerCase() === kl)) return true;
  return (
    kl.startsWith('filter') ||
    kl.startsWith('restrict') ||
    kl.startsWith('skip') ||
    kl === 'hasplugins' ||
    kl === 'haspluginsor' ||
    kl === 'modnamesexcluded' ||
    kl === 'modnameslastoverriddenexcluded' ||
    kl === 'effectshadersexcluded'
  );
}

export type ParsedIniImportResult =
  | {framework: 'OnlyPatch'; onlyPatchRules: OnlyPatchRule[]}
  | {framework: 'SPID'; spidRules: SpidRule[]}
  | {framework: 'KID'; kidRules: KidRule[]};

export function parseExistingPatchToRules(file: ExistingPatchFile): ParsedIniImportResult {
  const rawLines = file.rawContent.split(/\r?\n/);
  const targetFile = baseNameOf(file.relativePath);

  if (file.framework === 'OnlyPatch') {
    const category = detectOnlyPatchCategory(file.relativePath);
    const spec = getFolderSpec(category);
    const rules: OnlyPatchRule[] = [];
    let pendingComments: string[] = [];

    for (let i = 0; i < rawLines.length; i++) {
      const trimmed = rawLines[i].trim();
      if (!trimmed) {
        pendingComments = [];
        continue;
      }
      if (trimmed.startsWith(';') || trimmed.startsWith('#')) {
        const cleanComment = trimmed.slice(1).trim();
        if (cleanComment && !cleanComment.toLowerCase().startsWith('skyrim le patchforge')) {
          pendingComments.push(cleanComment);
        }
        continue;
      }
      if (trimmed.startsWith('[') && trimmed.endsWith(']')) continue;

      const segments = trimmed
        .split(':')
        .map((s) => s.trim())
        .filter(Boolean);

      let primaryFilter = '';
      let primaryTargets = '';
      const extraFilterList: string[] = [];
      const operations: OnlyPatchOperation[] = [];

      for (const seg of segments) {
        const eq = seg.indexOf('=');
        if (eq <= 0) continue;
        const k = seg.slice(0, eq).trim();
        const v = seg.slice(eq + 1).trim();
        if (!k) continue;

        if (isFilterKey(k, spec.filters)) {
          if (!primaryFilter && !k.toLowerCase().includes('excluded')) {
            primaryFilter = k;
            primaryTargets = v;
          } else if (!primaryFilter && segments.filter((s) => isFilterKey(s.split('=')[0].trim(), spec.filters)).length === 1) {
            primaryFilter = k;
            primaryTargets = v;
          } else {
            extraFilterList.push(`${k}=${v}`);
          }
        } else {
          operations.push({key: k, value: v});
        }
      }

      if (primaryFilter || extraFilterList.length > 0 || operations.length > 0) {
        rules.push({
          id: makeId('op', i),
          enabled: true,
          comment: pendingComments.join(' | '),
          category,
          targetFile,
          filterType: primaryFilter || spec.primaryFilter,
          targets: primaryTargets,
          extraFilters: extraFilterList.join(':'),
          operations: operations.length > 0 ? operations : [{key: '', value: ''}],
        });
      }
      pendingComments = [];
    }

    return {framework: 'OnlyPatch', onlyPatchRules: rules};
  }

  if (file.framework === 'SPID') {
    const rules: SpidRule[] = [];
    let pendingComments: string[] = [];

    for (let i = 0; i < rawLines.length; i++) {
      const trimmed = rawLines[i].trim();
      if (!trimmed) {
        pendingComments = [];
        continue;
      }
      if (trimmed.startsWith(';') || trimmed.startsWith('#')) {
        const cleanComment = trimmed.slice(1).trim();
        if (cleanComment && !cleanComment.toLowerCase().startsWith('skyrim le patchforge')) {
          pendingComments.push(cleanComment);
        }
        continue;
      }
      const eq = trimmed.indexOf('=');
      if (eq <= 0) {
        pendingComments = [];
        continue;
      }
      const rawType = trimmed.slice(0, eq).trim();
      const matchedType = SPID_TYPES.find((t) => t.toLowerCase() === rawType.toLowerCase());
      if (!matchedType) {
        pendingComments = [];
        continue;
      }

      const rhs = trimmed.slice(eq + 1);
      const parts = rhs.split('|').map((p) => p.trim());
      const formOrEditorId = parts[0] || '';
      const stringFilters = parts[1] || 'NONE';
      const formFilters = parts[2] || 'NONE';
      const levelFilters = parts[3] || 'NONE';
      const traitsRaw = parts[4] || '';
      const count = parts[5] || '1';
      const chance = parts[6] || '100';

      const traitTokens = traitsRaw
        .split('/')
        .map((t) => t.trim())
        .filter((t) => t && t.toUpperCase() !== 'NONE');

      let gender: '' | 'M' | 'F' = '';
      let unique: '' | 'U' | '-U' = '';
      let summonable: '' | 'Summonable' | '-Summonable' = '';
      let child: '' | 'Child' | '-Child' = '';

      for (const tok of traitTokens) {
        const tl = tok.toLowerCase();
        if (tl === 'm') gender = 'M';
        else if (tl === 'f') gender = 'F';
        else if (tl === 'u') unique = 'U';
        else if (tl === '-u') unique = '-U';
        else if (tl === 'summonable') summonable = 'Summonable';
        else if (tl === '-summonable') summonable = '-Summonable';
        else if (tl === 'child') child = 'Child';
        else if (tl === '-child') child = '-Child';
      }

      rules.push({
        id: makeId('spid', i),
        enabled: true,
        comment: pendingComments.join(' | '),
        targetFile,
        formType: matchedType,
        formOrEditorId,
        stringFilters,
        formFilters,
        levelFilters,
        traits: {gender, unique, summonable, child},
        count,
        chance,
      });
      pendingComments = [];
    }

    return {framework: 'SPID', spidRules: rules};
  }

  // KID
  const rules: KidRule[] = [];
  let pendingComments: string[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const trimmed = rawLines[i].trim();
    if (!trimmed) {
      pendingComments = [];
      continue;
    }
    if (trimmed.startsWith(';') || trimmed.startsWith('#')) {
      const cleanComment = trimmed.slice(1).trim();
      if (cleanComment && !cleanComment.toLowerCase().startsWith('skyrim le patchforge')) {
        pendingComments.push(cleanComment);
      }
      continue;
    }
    const eq = trimmed.indexOf('=');
    if (eq <= 0) {
      pendingComments = [];
      continue;
    }
    const lhs = trimmed.slice(0, eq).trim().toLowerCase();
    if (lhs !== 'keyword') {
      pendingComments = [];
      continue;
    }

    const parts = trimmed
      .slice(eq + 1)
      .split('|')
      .map((p) => p.trim());
    const keyword = parts[0] || '';
    const rawTargetType = parts[1] || 'Weapon';
    const matchedTargetType =
      KID_TYPES.find((kt) => kt.toLowerCase() === rawTargetType.toLowerCase()) || 'Weapon';
    const targets = parts[2] || '';
    const traits = parts[3] && parts[3].toUpperCase() !== 'NONE' ? parts[3] : '';
    const chance = parts[4] || '';

    rules.push({
      id: makeId('kid', i),
      enabled: true,
      comment: pendingComments.join(' | '),
      targetFile,
      keyword,
      targetType: matchedTargetType,
      targets,
      traits,
      chance,
    });
    pendingComments = [];
  }

  return {framework: 'KID', kidRules: rules};
}
