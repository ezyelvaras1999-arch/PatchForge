export type RecordCategory =
  | 'WEAP'
  | 'ARMO'
  | 'SPEL'
  | 'PERK'
  | 'NPC_'
  | 'KYWD'
  | 'OTFT'
  | 'FACT'
  | 'RACE'
  | 'ALCH'
  | 'INGR'
  | 'BOOK'
  | 'AMMO'
  | 'SCRL'
  | 'MISC'
  | 'MGEF'
  | 'SHOU'
  | 'FLST'
  | 'PACK'
  | 'PROJ'
  | 'MOVT'
  | 'LVLI'
  | 'LVSP';

export interface TesRecord {
  id: string;
  recordType: RecordCategory;
  localFormIdHex: string; // e.g. "12EB7" (without leading zeros)
  paddedFormIdHex: string; // e.g. "00012EB7"
  sourcePlugin: string; // owning plugin (either master or defining plugin)
  loadedFromPlugin: string; // file where this record was read
  isOverride: boolean;
  editorId: string;
  fullName: string;
  stats?: {
    damage?: number;
    armorRating?: number;
    weight?: number;
    value?: number;
  };
}

export interface PluginInfo {
  filename: string;
  enabled: boolean;
  loadOrderIndex: number;
  isMaster: boolean;
  masters: string[];
  recordCount: number;
  modFolder?: string;
}

export interface ModEntry {
  id: string;
  name: string;
  enabled: boolean;
  priority: number;
  hasSpidIni: boolean;
  hasKidIni: boolean;
  hasOnlyPatchIni: boolean;
  iniFiles: ExistingPatchFile[];
  plugins: string[];
}

export interface ExistingPatchFile {
  id: string;
  modName: string;
  relativePath: string;
  framework: 'SPID' | 'KID' | 'OnlyPatch';
  lineCount: number;
  rawContent: string;
  lines: string[];
}

export type ValidationSeverity = 'valid' | 'warning' | 'error';

export interface RuleDiagnostic {
  severity: ValidationSeverity;
  messages: string[];
}

// SPID (_DISTR.ini)
export type SpidFormType =
  | 'Spell'
  | 'Perk'
  | 'Item'
  | 'Shout'
  | 'Package'
  | 'Outfit'
  | 'Keyword'
  | 'Faction'
  | 'Skin'
  | 'LevSpell'
  | 'FormList'
  | 'DeathItem'
  | 'ExclusiveGroup';

export interface SpidRule {
  id: string;
  enabled: boolean;
  comment: string;
  targetFile: string; // e.g. "PatchForge_DISTR.ini"
  formType: SpidFormType;
  formOrEditorId: string; // e.g. "0x12EB7~Skyrim.esm" or "EditorID"
  stringFilters: string; // e.g. "Bandit*,Marauder*" or "NONE"
  formFilters: string; // e.g. "ActorTypeNPC,-VampireFaction" or "NONE"
  levelFilters: string; // e.g. "10/999,Destruction(25/100)" or "NONE"
  traits: {
    gender: '' | 'M' | 'F';
    unique: '' | 'U' | '-U';
    summonable: '' | 'Summonable' | '-Summonable';
    child: '' | 'Child' | '-Child';
  };
  count: string; // e.g. "1"
  chance: string; // e.g. "100"
}

// KID (_KID.ini)
export type KidTargetType =
  | 'Armor'
  | 'Weapon'
  | 'Ammo'
  | 'Magic Effect'
  | 'Potion'
  | 'Scroll'
  | 'Ingredient'
  | 'Book'
  | 'Misc Item'
  | 'Key'
  | 'Soul Gem'
  | 'Spell'
  | 'Location'
  | 'Activator'
  | 'Flora'
  | 'Furniture'
  | 'Race'
  | 'Talking Activator'
  | 'Enchantment';

export interface KidRule {
  id: string;
  enabled: boolean;
  comment: string;
  targetFile: string; // e.g. "PatchForge_KID.ini"
  keyword: string; // e.g. "0x8F959~Skyrim.esm" or "OCF_WeapTypeKatana"
  targetType: KidTargetType;
  targets: string; // Strings, FormIDs, EditorIDs, .nif paths, or Plugin.esp
  traits: string; // e.g. "Enchanted", "-Playable", or ""
  chance: string; // e.g. "100" or ""
}

// OnlyPatch (Data/SKSE/Plugins/SkyPatcher/<category>/*.ini)
export type OnlyPatchCategory =
  | 'weapon'
  | 'armor'
  | 'npc'
  | 'ammo'
  | 'alchemy'
  | 'outfit'
  | 'spell'
  | 'leveledList'
  | 'movementType'
  | 'projectile'
  | 'race';

export type OnlyPatchFilterType =
  | 'filterByWeapons'
  | 'filterByArmors'
  | 'filterByNpcs'
  | 'filterByAmmos'
  | 'filterByPotions'
  | 'filterByOutfits'
  | 'filterBySpells'
  | 'filterByKeywords'
  | 'filterByRaces'
  | 'filterByFactions'
  | 'filterByModNames'
  | 'filterByProjectiles'
  | 'filterByMovementTypes';

export interface OnlyPatchOperation {
  key: string;
  value: string;
}

export interface OnlyPatchRule {
  id: string;
  enabled: boolean;
  comment: string;
  category: OnlyPatchCategory;
  targetFile: string; // e.g. "PatchForge_Armas.ini"
  filterType: OnlyPatchFilterType;
  targets: string; // e.g. "Skyrim.esm|12EB7,Skyrim.esm|13989"
  extraFilters: string; // e.g. "filterByWeaponsExcluded=Skyrim.esm|139B5"
  operations: OnlyPatchOperation[];
}

export type WorkspaceTab = 'loadorder' | 'spid' | 'kid' | 'onlypatch';

export type ModManagerTarget = 'MO2' | 'Vortex';

export interface PatchWorkspace {
  packName: string;
  packVersion: string;
  packAuthor: string;
  modManager: ModManagerTarget;
  spidRules: SpidRule[];
  kidRules: KidRule[];
  onlyPatchRules: OnlyPatchRule[];
}
