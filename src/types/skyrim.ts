export type I18nLocale = 'en' | 'pt-BR' | 'es';

export type RecordCategory =
  | 'WEAP'
  | 'ARMO'
  | 'AMMO'
  | 'PROJ'
  | 'BOOK'
  | 'MISC'
  | 'SLGM'
  | 'INGR'
  | 'ALCH'
  | 'SCRL'
  | 'SPEL'
  | 'ENCH'
  | 'MGEF'
  | 'NPC_'
  | 'RACE'
  | 'OTFT'
  | 'MOVT'
  | 'CONT'
  | 'LVLI'
  | 'LVLN'
  | 'LVSP'
  | 'COBJ'
  | 'FLST'
  | 'FACT'
  | 'CELL'
  | 'LCTN'
  | 'ECZN'
  | 'KYWD'
  | 'PERK'
  | 'SHOU'
  | 'CLAS'
  | 'VTYP'
  | 'ARMA'
  | 'TXST'
  | 'STAT'
  | 'GLOB'
  | 'PACK';

export interface TesRecordMeta {
  model?: string;
  animationType?: string;
  skill?: string;
  bipedSlots?: number[]; // 0..31 (game slot - 30)
  armorType?: 'light' | 'heavy' | 'clothing';
  isBolt?: boolean;
  teachesSpell?: boolean;
  isSkillBook?: boolean;
  gravity?: number;
  speed?: number;
  range?: number;
  minLevel?: number;
  maxLevel?: number;
  isInterior?: boolean;
  gender?: 'male' | 'female';
  essential?: boolean;
  protected?: boolean;
  autoCalc?: boolean;
  pcLevelMult?: boolean;
  unique?: boolean;
  level?: number;
  calcMin?: number;
  calcMax?: number;
  race?: string;
  npcClass?: string;
  defaultOutfit?: string;
  factions?: string[];
  workbenchKeyword?: string;
  createdObject?: string;
}

export interface TesRecord {
  id: string;
  recordType: RecordCategory;
  localFormIdHex: string; // e.g. "12EB7" (without leading zeros)
  paddedFormIdHex: string; // e.g. "00012EB7"
  sourcePlugin: string; // creator plugin (Plugin|FormID owner)
  loadedFromPlugin: string; // winning override plugin
  isOverride: boolean;
  editorId: string;
  fullName: string;
  keywords?: string[];
  magicEffects?: string[];
  referencedForms?: string[];
  stats?: {
    damage?: number;
    armorRating?: number; // maps to OnlyPatch damageResist
    weight?: number;
    value?: number;
    speed?: number;
    reach?: number;
  };
  meta?: TesRecordMeta;
}

export interface PluginInfo {
  filename: string;
  enabled: boolean;
  loadOrderIndex: number;
  isMaster: boolean;
  isLocalized?: boolean;
  masters: string[];
  recordCount: number;
  modFolder?: string;
  fullPath?: string;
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

export type ValidationSeverity = 'valid' | 'warning' | 'error';

export interface RuleDiagnostic {
  severity: ValidationSeverity;
  messages: string[];
}

// SPID (v7.2.0-LE: Data\*_DISTR.ini)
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
  count: string;
  chance: string;
}

// KID (v5.0.1-LE: Data\KeywordItemDistributor\*_KID.ini)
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
  keyword: string; // e.g. "0x1E711~Skyrim.esm" or "Custom_Keyword"
  targetType: KidTargetType;
  targets: string;
  traits: string;
  chance: string;
}

// OnlyPatch (v1.0.0 LE: Data\SKSE\Plugins\SkyPatcher\<26 exact folders>\*.ini)
export type OnlyPatchCategory =
  | 'raceHook'
  | 'magicEffect'
  | 'ammo'
  | 'weapon'
  | 'armor'
  | 'race'
  | 'npc'
  | 'ingestible'
  | 'ingredient'
  | 'spell'
  | 'enchantment'
  | 'projectile'
  | 'outfit'
  | 'scroll'
  | 'misc'
  | 'soulGem'
  | 'faction'
  | 'constructibleObject'
  | 'book'
  | 'movementType'
  | 'leveledList'
  | 'container'
  | 'formList'
  | 'cell'
  | 'location'
  | 'encounterzone';

export interface OnlyPatchOperation {
  key: string;
  value: string;
}

export interface OnlyPatchRule {
  id: string;
  enabled: boolean;
  comment: string;
  category: OnlyPatchCategory;
  targetFile: string; // e.g. "PatchForge_weapon.ini" or "Immersive Weapons.esp.ini"
  filterType: string;
  targets: string;
  extraFilters: string;
  operations: OnlyPatchOperation[];
}

export type WorkspaceTab = 'loadorder' | 'onlypatch' | 'spid' | 'kid' | 'logs';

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

// Desktop IPC Types
export interface DetectedEnvironmentCandidate {
  manager: 'MO2' | 'Vortex' | 'Data';
  label: string;
  rootPath: string;
  gamePath: string;
}

export interface DetectedGameCandidate {
  label: string;
  gamePath: string;
  dataDir: string;
  tesvVersion: string;
}

export interface GameInstallInfo {
  gamePath: string;
  dataDir: string;
  tesvExeExists: boolean;
  tesvVersion: string;
  skseLoaderExists: boolean;
  skseRuntimeDllExists: boolean;
  baseEsms: string[];
  bsaFiles: string[];
  skyrimIniExists: boolean;
  sksePluginsCount: number;
}

export interface DetectEnvironmentsResult {
  candidates: DetectedEnvironmentCandidate[];
  gameCandidates: DetectedGameCandidate[];
  skseLogsDir: string;
  preferredLanguage: string;
}

export interface SkseDllStatus {
  onlyPatchDll: boolean;
  skyPatcherConflictDll: boolean;
  spidDll: boolean;
  kidDll: boolean;
  tweaksDll: boolean;
  papyrusExtenderDll: boolean;
}

export interface OnlyPatchIniInfo {
  filePath: string;
  modName: string;
  rawContent: string;
  sections: Record<string, Record<string, string>>;
}

export interface SkyPatcherHazard {
  modName: string;
  relativePath: string;
  reason: 'backup_ini_read';
}

export interface EnvironmentScanResult {
  manager: 'MO2' | 'Vortex' | 'Data';
  rootPath: string;
  gamePath: string;
  dataDir: string;
  modsDir: string;
  profilesDir: string;
  overwriteDir?: string;
  activeProfile: string;
  availableProfiles: string[];
  gameInfo: GameInstallInfo;
  preferredLanguage: string;
  skseLogsDir: string;
  skseDlls: SkseDllStatus;
  onlyPatchIni: OnlyPatchIniInfo | null;
  skypatcherHazards: SkyPatcherHazard[];
  mods: ModEntry[];
  plugins: PluginInfo[];
  existingPatches: ExistingPatchFile[];
}

export interface SkseLogHighlight {
  line: number;
  severity: 'error' | 'warning' | 'info';
  text: string;
}

export interface SkseLogDiagnostic {
  key: 'onlyPatch' | 'spid' | 'kid' | 'papyrusExtender';
  filename: string;
  errors: number;
  warnings: number;
  changesApplied: number;
  highlights: SkseLogHighlight[];
}

export interface SkseLogEntry {
  key: 'onlyPatch' | 'spid' | 'kid' | 'papyrusExtender';
  filename: string;
  fullPath: string;
  lineCount: number;
  rawContent: string;
}

export interface SkseLogsResult {
  directory: string;
  logs: SkseLogEntry[];
  diagnostics: SkseLogDiagnostic[];
}

export interface DesktopBridge {
  isDesktop: boolean;
  platform: string;
  detectEnvironments: () => Promise<DetectEnvironmentsResult>;
  pickFolder: (title?: string) => Promise<string | null>;
  scanEnvironment: (
    rootPath: string,
    profileName?: string,
    gameRootPath?: string,
  ) => Promise<EnvironmentScanResult>;
  indexEnvironmentPlugins: (
    rootPath: string,
    profileName?: string,
    gameRootPath?: string,
  ) => Promise<{plugins: PluginInfo[]; records: TesRecord[]}>;
  readSkseLogs: (customDir?: string) => Promise<SkseLogsResult>;
  saveOnlyPatchIni: (filePath: string, rawContent: string) => Promise<{ok: boolean; filePath: string}>;
  applyPatchToDisk: (payload: {
    manager: 'MO2' | 'Vortex' | 'Data';
    targetRootPath: string;
    modsDir?: string;
    overwriteDir?: string;
    writeToOverwrite?: boolean;
    profilesDir?: string;
    activeProfile?: string;
    packName: string;
    packVersion: string;
    packAuthor: string;
    files: {path: string; content: string}[];
    includeMetaIni: boolean;
    activateInMo2: boolean;
  }) => Promise<{destRoot: string; writtenCount: number; written: string[]; activatedModlist: boolean}>;
  openPath: (targetPath: string) => Promise<boolean>;
  onIndexProgress: (
    callback: (prog: {current: number; total: number; filename: string}) => void,
  ) => () => void;
}

declare global {
  interface Window {
    patchForgeDesktop?: DesktopBridge;
  }
}
