import type {SaveBehaviorKey} from '../core/onlyPatchSchema';
import type {I18nLocale, OnlyPatchCategory} from '../types/skyrim';

export const LOCALE_LABELS: Record<I18nLocale, string> = {
  en: 'EN',
  'pt-BR': 'PT-BR',
  es: 'ES',
};

export const FOLDER_LABELS: Record<I18nLocale, Record<OnlyPatchCategory, string>> = {
  en: {
    raceHook: 'raceHook\\ — Race Attack Data (During Load)',
    magicEffect: 'magicEffect\\ — Magic Effects (MGEF)',
    ammo: 'ammo\\ — Ammunition & Bolts (AMMO)',
    weapon: 'weapon\\ — Weapons (WEAP)',
    armor: 'armor\\ — Armor & Clothing (ARMO)',
    race: 'race\\ — Races (RACE)',
    npc: 'npc\\ — NPCs & Actors (NPC_)',
    ingestible: 'ingestible\\ — Potions, Food & Poisons (ALCH)',
    ingredient: 'ingredient\\ — Alchemy Ingredients (INGR)',
    spell: 'spell\\ — Spells & Powers (SPEL)',
    enchantment: 'enchantment\\ — Enchantments (ENCH)',
    projectile: 'projectile\\ — Projectiles (PROJ)',
    outfit: 'outfit\\ — Outfits (OTFT)',
    scroll: 'scroll\\ — Scrolls (SCRL)',
    misc: 'misc\\ — Misc Items (MISC)',
    soulGem: 'soulGem\\ — Soul Gems (SLGM)',
    faction: 'faction\\ — Factions (FACT)',
    constructibleObject: 'constructibleObject\\ — Crafting Recipes (COBJ)',
    book: 'book\\ — Books & Spell Tomes (BOOK)',
    movementType: 'movementType\\ — Movement Speeds (MOVT)',
    leveledList: 'leveledList\\ — Leveled Lists (LVLI / LVLN)',
    container: 'container\\ — Containers & Chests (CONT)',
    formList: 'formList\\ — Form Lists (FLST)',
    cell: 'cell\\ — Interior & Exterior Cells (CELL)',
    location: 'location\\ — Locations (LCTN)',
    encounterzone: 'encounterzone\\ — Encounter Zones (ECZN)',
  },
  'pt-BR': {
    raceHook: 'raceHook\\ — Ataques de Raça (Durante Carga)',
    magicEffect: 'magicEffect\\ — Efeitos Mágicos (MGEF)',
    ammo: 'ammo\\ — Munições e Virotes (AMMO)',
    weapon: 'weapon\\ — Armas (WEAP)',
    armor: 'armor\\ — Armaduras e Roupas (ARMO)',
    race: 'race\\ — Raças (RACE)',
    npc: 'npc\\ — NPCs e Atores (NPC_)',
    ingestible: 'ingestible\\ — Poções, Comida e Venenos (ALCH)',
    ingredient: 'ingredient\\ — Ingredientes Alquímicos (INGR)',
    spell: 'spell\\ — Feitiços e Poderes (SPEL)',
    enchantment: 'enchantment\\ — Encantamentos (ENCH)',
    projectile: 'projectile\\ — Projéteis (PROJ)',
    outfit: 'outfit\\ — Conjuntos / Outfits (OTFT)',
    scroll: 'scroll\\ — Pergaminhos (SCRL)',
    misc: 'misc\\ — Itens Diversos (MISC)',
    soulGem: 'soulGem\\ — Gemas da Alma (SLGM)',
    faction: 'faction\\ — Facções (FACT)',
    constructibleObject: 'constructibleObject\\ — Receitas de Forja (COBJ)',
    book: 'book\\ — Livros e Tomos de Magia (BOOK)',
    movementType: 'movementType\\ — Tipos de Movimento (MOVT)',
    leveledList: 'leveledList\\ — Listas Niveladas (LVLI / LVLN)',
    container: 'container\\ — Baús e Contêineres (CONT)',
    formList: 'formList\\ — Listas de Formulários (FLST)',
    cell: 'cell\\ — Células e Interiores (CELL)',
    location: 'location\\ — Localizações (LCTN)',
    encounterzone: 'encounterzone\\ — Zonas de Encontro (ECZN)',
  },
  es: {
    raceHook: 'raceHook\\ — Ataques de Raza (Durante Carga)',
    magicEffect: 'magicEffect\\ — Efectos Mágicos (MGEF)',
    ammo: 'ammo\\ — Munición y Virotes (AMMO)',
    weapon: 'weapon\\ — Armas (WEAP)',
    armor: 'armor\\ — Armaduras y Ropa (ARMO)',
    race: 'race\\ — Razas (RACE)',
    npc: 'npc\\ — NPCs y Actores (NPC_)',
    ingestible: 'ingestible\\ — Pociones, Comida y Venenos (ALCH)',
    ingredient: 'ingredient\\ — Ingredientes de Alquimia (INGR)',
    spell: 'spell\\ — Hechizos y Poderes (SPEL)',
    enchantment: 'enchantment\\ — Encantamientos (ENCH)',
    projectile: 'projectile\\ — Proyectiles (PROJ)',
    outfit: 'outfit\\ — Atuendos / Outfits (OTFT)',
    scroll: 'scroll\\ — Pergaminos (SCRL)',
    misc: 'misc\\ — Objetos Varios (MISC)',
    soulGem: 'soulGem\\ — Gemas de Alma (SLGM)',
    faction: 'faction\\ — Facciones (FACT)',
    constructibleObject: 'constructibleObject\\ — Recetas de Forja (COBJ)',
    book: 'book\\ — Libros y Tomos (BOOK)',
    movementType: 'movementType\\ — Tipos de Movimiento (MOVT)',
    leveledList: 'leveledList\\ — Listas Niveladas (LVLI / LVLN)',
    container: 'container\\ — Contenedores y Cofres (CONT)',
    formList: 'formList\\ — Listas de Formularios (FLST)',
    cell: 'cell\\ — Celdas e Interiores (CELL)',
    location: 'location\\ — Ubicaciones (LCTN)',
    encounterzone: 'encounterzone\\ — Zonas de Encuentro (ECZN)',
  },
};

export const SAVE_BEHAVIOR_INFO: Record<I18nLocale, Record<SaveBehaviorKey, string>> = {
  en: {
    immediate: 'Save Behavior: Applies immediately on existing saves without starting a new game.',
    npcFlagsAndNew:
      'Save Behavior: Flags, skills & stats apply immediately; inventory/outfits/spells added to NPCs already spawned in a save may need "resurrect" / respawn or a new game.',
    newOrReset:
      'Save Behavior: Applies to newly spawned NPCs/cells or after resetting existing ones; saved NPCs keep baked race/outfit state.',
    containerRespawn:
      'Save Behavior: Applies to unvisited containers immediately; visited containers update when the cell respawns.',
    leveledRoll:
      'Save Behavior: Applies whenever a leveled list is rolled next (new chest, respawned NPC, merchant inventory refresh).',
    zoneReset:
      'Save Behavior: Unvisited zones update immediately; visited zones update after cell reset or new game.',
    raceAttack:
      'Save Behavior: Runs during plugin loading (raceHook). Always applies immediately on every launch.',
  },
  'pt-BR': {
    immediate: 'Comportamento no Save: Aplica imediatamente mesmo em saves existentes.',
    npcFlagsAndNew:
      'Comportamento no Save: Flags, skills e status aplicam na hora; inventário/outfits/magias em NPCs já gerados no save exigem respawn ou novo jogo.',
    newOrReset:
      'Comportamento no Save: Aplica em novos NPCs ou após reset/respawn; saves antigos preservam o estado gravado.',
    containerRespawn:
      'Comportamento no Save: Baús não visitados atualizam na hora; baús já abertos atualizam após o respawn da célula.',
    leveledRoll:
      'Comportamento no Save: Aplica na próxima vez que a lista for sorteada (mercador, respawn ou novo baú).',
    zoneReset:
      'Comportamento no Save: Zonas não visitadas atualizam na hora; zonas já visitadas atualizam após reset da célula.',
    raceAttack:
      'Comportamento no Save: Executa durante o carregamento inicial (raceHook). Sempre ativo imediatamente.',
  },
  es: {
    immediate: 'Comportamiento en Partida: Se aplica de inmediato incluso en partidas guardadas.',
    npcFlagsAndNew:
      'Comportamiento en Partida: Flags, habilidades y estadísticas aplican al instante; inventario/atuendos/hechizos en NPCs ya generados requieren respawn o nueva partida.',
    newOrReset:
      'Comportamiento en Partida: Aplica a NPCs nuevos o tras resetear/reaparecer; partidas guardadas conservan estado previo.',
    containerRespawn:
      'Comportamiento en Partida: Contenedores sin visitar actualizan al instante; los ya abiertos tras el respawn de celda.',
    leveledRoll:
      'Comportamiento en Partida: Aplica en la próxima tirada de la lista (mercader, cofre nuevo o respawn).',
    zoneReset:
      'Comportamiento en Partida: Zonas sin visitar actualizan al instante; las visitadas tras el reinicio de celda.',
    raceAttack:
      'Comportamiento en Partida: Se ejecuta durante la carga inicial (raceHook). Activo siempre de inmediato.',
  },
};

export interface AppStrings {
  nav: {
    loadorder: string;
    onlypatch: string;
    spid: string;
    kid: string;
    logs: string;
  };
  common: {
    active: string;
    inactive: string;
    enabled: string;
    disabled: string;
    duplicate: string;
    remove: string;
    error: string;
    warning: string;
    valid: string;
    cancel: string;
    apply: string;
    copy: string;
    copied: string;
    none: string;
    all: string;
    enableRule: string;
    openFolder: string;
  };
  loadorder: {
    title: string;
    subtitleDesktop: string;
    subtitleBrowser: string;
    gameCardTitle: string;
    gameCardDesc: string;
    browseGameFolder: string;
    detectedGamesLabel: string;
    tesvMissing: string;
    tesvVersionLabel: string;
    tesvLeOk: string;
    tesvVersionWarn: string;
    skseLoaderLabel: string;
    baseEsmsLabel: string;
    bsaCountLabel: string;
    sksePluginsDirCount: string;
    managerCardTitle: string;
    managerCardDesc: string;
    browseManagerFolder: string;
    detectedManagersLabel: string;
    noDetected: string;
    profileLabel: string;
    overwriteBadge: string;
    scanNow: string;
    indexPlugins: string;
    indexingLabel: string;
    skseDllStatusTitle: string;
    conflictSkyPatcherTitle: string;
    conflictSkyPatcherBody: string;
    hazardTitle: string;
    hazardBody: string;
    browserConnect: string;
    browserSelectFolder: string;
    browserLoadEsp: string;
    browserDropHint: string;
    downloadSourceZipBtn: string;
    managerLabel: string;
    directWriteActive: string;
    zipFallbackMode: string;
    metricPlugins: string;
    metricMods: string;
    metricRecords: string;
    metricInis: string;
    metricLimitLe: string;
    tabMods: string;
    tabPlugins: string;
    tabInis: string;
    filterPlaceholder: string;
    onlyActiveMods: string;
    colOrder: string;
    colState: string;
    colPlugin: string;
    colModSource: string;
    colRecords: string;
    colPriority: string;
    colModName: string;
    colFrameworks: string;
    colPluginsCount: string;
    noPluginsEmpty: string;
    noModsEmpty: string;
    noInisEmpty: string;
    inspectIni: string;
    closeIni: string;
    openInEditor: string;
    iniContentOf: string;
    linesCount: string;
    localizedBadge: string;
    dataFolderFallback: string;
  };
  sidebar: {
    title: string;
    pasteIds: string;
    recordsAvailable: string;
    noRecordsHint: string;
    goToScanner: string;
    searchPlaceholder: string;
    allTypes: string;
    allPlugins: string;
    selectedCount: string;
    clear: string;
    batchSpid: string;
    batchKid: string;
    batchOnlyPatch: string;
    showingCount: string;
    selectVisible: string;
    noResults: string;
    insertIntoCurrent: string;
    createNewRule: string;
    overrideLabel: string;
  };
  onlypatch: {
    title: string;
    subtitle: string;
    newRule: string;
    importIniLabel: string;
    importIniPlaceholder: string;
    rulesConfigured: string;
    emptyState: string;
    createFirst: string;
    editorTitle: string;
    stepTarget: string;
    stepFilters: string;
    stepActions: string;
    folderLabel: string;
    phaseDuringLoad: string;
    phaseAfterLoad: string;
    iniSwitchLabel: string;
    targetFileLabel: string;
    conditionalBtn: string;
    conditionalHint: string;
    primaryFilterLabel: string;
    commentLabel: string;
    commentPlaceholder: string;
    targetsLabel: string;
    targetsPlaceholder: string;
    extraFiltersLabel: string;
    extraFiltersPlaceholder: string;
    operationsTitle: string;
    addOperation: string;
    quickFiltersLabel: string;
    caseSensitiveTip: string;
    opKeyPlaceholder: string;
    opValPlaceholder: string;
    generatedLinePath: string;
    noOpsYet: string;
  };
  spid: {
    title: string;
    subtitle: string;
    newRule: string;
    importIniLabel: string;
    importIniPlaceholder: string;
    rulesConfigured: string;
    emptyState: string;
    createFirst: string;
    editorTitle: string;
    toggleHelp: string;
    hideHelp: string;
    helpText: string;
    targetFileLabel: string;
    commentLabel: string;
    commentPlaceholder: string;
    formTypeLabel: string;
    formIdLabel: string;
    stringFiltersLabel: string;
    formFiltersLabel: string;
    levelFiltersLabel: string;
    countLabel: string;
    chanceLabel: string;
    traitsTitle: string;
    genderAny: string;
    genderM: string;
    genderF: string;
    uniqueAny: string;
    uniqueU: string;
    uniqueNotU: string;
    summonAny: string;
    ageAny: string;
    ageNotChild: string;
    ageChild: string;
    generatedLine: string;
    filtersPrefix: string;
  };
  kid: {
    title: string;
    subtitle: string;
    newRule: string;
    importIniLabel: string;
    importIniPlaceholder: string;
    rulesConfigured: string;
    emptyState: string;
    createFirst: string;
    editorTitle: string;
    targetFileLabel: string;
    commentLabel: string;
    commentPlaceholder: string;
    keywordLabel: string;
    targetTypeLabel: string;
    targetsLabel: string;
    insertWholePlugin: string;
    traitsLabel: string;
    chanceLabel: string;
    generatedLine: string;
    allOfType: string;
    targetsPrefix: string;
  };
  logs: {
    title: string;
    subtitle: string;
    logsFolderLabel: string;
    pickLogsFolder: string;
    refreshLogs: string;
    noLogsFound: string;
    errorsFound: string;
    warningsFound: string;
    changesApplied: string;
    highlightsTitle: string;
    rawLogTitle: string;
    onlyPatchIniTitle: string;
    onlyPatchIniMissing: string;
    saveOnlyPatchIni: string;
    savedOnlyPatchIni: string;
  };
  simulator: {
    title: string;
    matchedOf: string;
    noRecordsLoaded: string;
    unfilteredWarning: string;
    noOpWarning: string;
    moreMatches: string;
  };
  diskBar: {
    title: string;
    destLabel: string;
    destMo2Mod: string;
    destMo2Overwrite: string;
    destData: string;
    modFolderNameLabel: string;
    includeMetaIni: string;
    activateInMo2: string;
    saveToDiskBtn: string;
    saveToBrowserFolderBtn: string;
    downloadIniFilesBtn: string;
    savingText: string;
    savedSuccess: string;
    noActiveForTool: string;
    utf8Reminder: string;
  };
  pasteModal: {
    title: string;
    defaultPlugin: string;
    targetBuilder: string;
    inputLabel: string;
    placeholder: string;
    normalizedPreview: string;
    emptyPreview: string;
    applyBtn: string;
  };
  toasts: {
    envScanned: string;
    pluginsIndexed: string;
    browserImported: string;
    addedSpidBatch: string;
    addedKidBatch: string;
    addedOnlyPatchBatch: string;
    insertedIntoRule: string;
    importedIniRules: string;
    pastedApplied: string;
    iniSaved: string;
    diskSaved: string;
    noBrowserWriteSupport: string;
    folderConnected: string;
    directAccessBlocked: string;
  };
}

export const TRANSLATIONS: Record<I18nLocale, AppStrings> = {
  en: {
    nav: {
      loadorder: '1. Environment & Mods',
      onlypatch: 'OnlyPatch',
      spid: 'SPID',
      kid: 'KID',
      logs: 'SKSE Logs & INI',
    },
    common: {
      active: 'Active',
      inactive: 'Inactive',
      enabled: 'Enabled',
      disabled: 'Disabled',
      duplicate: 'Duplicate rule',
      remove: 'Remove rule',
      error: 'Error',
      warning: 'Warning',
      valid: 'Valid',
      cancel: 'Cancel',
      apply: 'Apply',
      copy: 'Copy',
      copied: 'Copied',
      none: 'None',
      all: 'All',
      enableRule: 'Enable rule',
      openFolder: 'Open Folder',
    },
    loadorder: {
      title: 'Skyrim LE Environment & Real Mod List Scanner',
      subtitleDesktop:
        'Select your Original Skyrim LE Folder (TESV.exe + Data) and your Mod Manager (MO2 / Vortex) to inspect real mods, overwrite/, plugins and existing INIs.',
      subtitleBrowser:
        'Web Preview: select your local MO2, Vortex or Skyrim Data folder to parse real .esp/.esm/.bsa and existing INIs.',
      gameCardTitle: 'A. Original Game Folder (TESV.exe + Data)',
      gameCardDesc: 'Reads TESV.exe version (1.9.32.x LE), SKSE loader, base ESMs and BSA archives.',
      browseGameFolder: 'Browse Skyrim LE Folder',
      detectedGamesLabel: 'Detected Game Installs',
      tesvMissing: 'TESV.exe not found in selected game path',
      tesvVersionLabel: 'TESV.exe',
      tesvLeOk: 'Skyrim LE 1.9.32 verified',
      tesvVersionWarn: 'Non-LE executable version detected',
      skseLoaderLabel: 'SKSE Loader & Runtime',
      baseEsmsLabel: 'Base ESMs',
      bsaCountLabel: 'BSA Archives',
      sksePluginsDirCount: 'Data/SKSE/Plugins DLLs',
      managerCardTitle: 'B. Mod Manager & Mod List (MO2 / Vortex)',
      managerCardDesc: 'Reads modlist.txt, active profile, overwrite/ folder, loadorder.txt and mod INIs.',
      browseManagerFolder: 'Browse MO2 / Vortex Folder',
      detectedManagersLabel: 'Detected Mod Managers',
      noDetected: 'No folder auto-detected — choose manually above.',
      profileLabel: 'MO2 Profile',
      overwriteBadge: 'Overwrite scanned',
      scanNow: 'Scan Folders Now',
      indexPlugins: 'Index TES4 + BSA + STRINGS',
      indexingLabel: 'Indexing TES4 / BSA',
      skseDllStatusTitle: 'Detected SKSE LE Framework DLLs',
      conflictSkyPatcherTitle: 'WARNING: SkyPatcher LE DLL Conflict Detected',
      conflictSkyPatcherBody:
        'Both OnlyPatch.dll and a SkyPatcher DLL exist in SKSE/Plugins. Disable SkyPatcher LE — OnlyPatch supersedes it.',
      hazardTitle: 'SkyPatcher Folder Backup INI Hazard',
      hazardBody:
        'OnlyPatch reads ANY file containing ".ini" inside SkyPatcher\\ (even .ini.bak). Move backups out:',
      browserConnect: 'Connect Folder (Read/Write)',
      browserSelectFolder: 'Select Folder (MO2/Vortex)',
      browserLoadEsp: 'Load .ESP / .ESM / .BSA',
      browserDropHint: 'Drop .esp, .esm, .bsa, .strings, modlist.txt, plugins.txt or *.ini files here.',
      downloadSourceZipBtn: 'Download GitHub Source (.zip to build .exe)',
      managerLabel: 'Manager',
      directWriteActive: 'Direct write active',
      zipFallbackMode: 'Folder / ZIP fallback',
      metricPlugins: 'Active Plugins',
      metricMods: 'Mod List Entries',
      metricRecords: 'Indexed Records',
      metricInis: 'Real Patch INIs',
      metricLimitLe: 'LE 255 Plugin Cap',
      tabMods: 'Mod List',
      tabPlugins: 'Plugins (Load Order)',
      tabInis: 'Real Mod INIs',
      filterPlaceholder: 'Filter by name, mod or path...',
      onlyActiveMods: 'Active mods only',
      colOrder: 'Index',
      colState: 'State',
      colPlugin: 'Plugin File',
      colModSource: 'Providing Mod',
      colRecords: 'Records',
      colPriority: 'Priority',
      colModName: 'Mod Name',
      colFrameworks: 'Frameworks',
      colPluginsCount: 'Plugins',
      noPluginsEmpty: 'No plugins scanned yet. Choose your Game + Mod Manager folders and click Scan.',
      noModsEmpty: 'No mods scanned yet.',
      noInisEmpty: 'No _DISTR.ini, _KID.ini or SkyPatcher\\*.ini files found in active mods.',
      inspectIni: 'View Code',
      closeIni: 'Close',
      openInEditor: 'Open in Editor',
      iniContentOf: 'File contents:',
      linesCount: 'rule lines',
      localizedBadge: 'Localized',
      dataFolderFallback: 'Game Data',
    },
    sidebar: {
      title: 'Indexed Game Records',
      pasteIds: 'Paste IDs',
      recordsAvailable: 'real records indexed',
      noRecordsHint: 'No records indexed yet. Scan and index your .esp/.esm/.bsa files in Step 1.',
      goToScanner: 'Go to Environment & Mods',
      searchPlaceholder: 'Search name, EditorID, FormID...',
      allTypes: 'All Types',
      allPlugins: 'All Plugins',
      selectedCount: 'selected',
      clear: 'Clear',
      batchSpid: 'New SPID Rules',
      batchKid: 'New KID Rule',
      batchOnlyPatch: 'New OnlyPatch Rule',
      showingCount: 'Showing',
      selectVisible: 'Select visible',
      noResults: 'No records match your filters.',
      insertIntoCurrent: 'Add to current rule',
      createNewRule: 'Create new rule',
      overrideLabel: 'Winning override:',
    },
    onlypatch: {
      title: 'OnlyPatch Builder (Skyrim LE v1.0.0)',
      subtitle:
        'Create or edit real SkyPatcher/<folder>/*.ini patches across all 26 execution phases.',
      newRule: 'New Rule',
      importIniLabel: 'Import real INI from mods:',
      importIniPlaceholder: 'Choose scanned OnlyPatch INI...',
      rulesConfigured: 'OnlyPatch Rules',
      emptyState: 'No OnlyPatch rules yet. Click "New Rule" or import an existing INI from your mods.',
      createFirst: 'Create First Rule',
      editorTitle: 'Rule Editor',
      stepTarget: '1. Folder & Target INI File',
      stepFilters: '2. Record Filters',
      stepActions: '3. Stat & Property Changes',
      folderLabel: 'Target Folder (26 OnlyPatch Phases)',
      phaseDuringLoad: 'During plugin load',
      phaseAfterLoad: 'After plugins load',
      iniSwitchLabel: 'OnlyPatch.ini switch',
      targetFileLabel: 'Target .INI Filename',
      conditionalBtn: 'Conditional <Plugin.esp>.ini',
      conditionalHint: 'Only loads if that plugin is active in your load order.',
      primaryFilterLabel: 'Primary Filter',
      commentLabel: 'Comment (optional)',
      commentPlaceholder: 'Describe what this rule patches',
      targetsLabel: 'Targets (Plugin.esp|FormID or EditorID, comma-separated)',
      targetsPlaceholder: 'Skyrim.esm|12EB7,ModName.esp|805',
      extraFiltersLabel: 'Extra Filters / Restrictions (colon-separated)',
      extraFiltersPlaceholder: 'filterByBipedSlots=2:filterByWeaponsExcluded=Skyrim.esm|139B1',
      operationsTitle: 'Operations (:key=value)',
      addOperation: 'Add Operation',
      quickFiltersLabel: 'Add Filter:',
      caseSensitiveTip: 'Aa = case-sensitive key. Always use dots (1.5) for decimals.',
      opKeyPlaceholder: 'key (e.g. attackDamage)',
      opValPlaceholder: 'value',
      generatedLinePath: 'Output line in',
      noOpsYet: 'No operations',
    },
    spid: {
      title: 'SPID Builder (v7.2.0-LE)',
      subtitle: 'Distribute spells, perks, items, shouts and outfits to NPCs via Data/*_DISTR.ini.',
      newRule: 'New Rule',
      importIniLabel: 'Import real INI from mods:',
      importIniPlaceholder: 'Choose scanned SPID INI...',
      rulesConfigured: 'SPID Rules',
      emptyState: 'No SPID rules yet. Click "New Rule" or import an existing *_DISTR.ini from your mods.',
      createFirst: 'Create First Rule',
      editorTitle: 'Rule Editor',
      toggleHelp: 'SPID LE Syntax',
      hideHelp: 'Hide syntax',
      helpText:
        'LE Syntax: FormType = FormID~Plugin.esp | StringFilters | FormFilters | LevelFilters | Traits | Count | Chance. "-" excludes, "*" wildcard. MergeMapper "$" NOT supported on LE.',
      targetFileLabel: 'Target File (_DISTR.ini)',
      commentLabel: 'Comment (optional)',
      commentPlaceholder: 'Describe this distribution rule',
      formTypeLabel: 'FormType',
      formIdLabel: 'FormID~Plugin or EditorID to distribute',
      stringFiltersLabel: 'StringFilters (NPC Name / EditorID)',
      formFiltersLabel: 'FormFilters (Factions / Races / Keywords)',
      levelFiltersLabel: 'LevelFilters (Level / Skill)',
      countLabel: 'Count',
      chanceLabel: 'Chance (%)',
      traitsTitle: 'NPC Traits',
      genderAny: 'Gender: Any',
      genderM: 'M (Male)',
      genderF: 'F (Female)',
      uniqueAny: 'Unique: Any',
      uniqueU: 'U (Unique Only)',
      uniqueNotU: '-U (Exclude Unique)',
      summonAny: 'Summonable: Any',
      ageAny: 'Age: Any',
      ageNotChild: '-Child (Exclude Children)',
      ageChild: 'Child (Children Only)',
      generatedLine: 'Output line in Data/*_DISTR.ini',
      filtersPrefix: 'Filters',
    },
    kid: {
      title: 'KID Builder (v5.0.1-LE)',
      subtitle:
        'Assign keywords to weapons, armor, spells and locations via Data/KeywordItemDistributor/*_KID.ini.',
      newRule: 'New Rule',
      importIniLabel: 'Import real INI from mods:',
      importIniPlaceholder: 'Choose scanned KID INI...',
      rulesConfigured: 'KID Rules',
      emptyState: 'No KID rules yet. Click "New Rule" or import an existing *_KID.ini from your mods.',
      createFirst: 'Create First Rule',
      editorTitle: 'Rule Editor',
      targetFileLabel: 'Target File (_KID.ini)',
      commentLabel: 'Comment (optional)',
      commentPlaceholder: 'Describe what this keyword rule tags',
      keywordLabel: 'Keyword (FormID~Plugin or dynamic EditorID)',
      targetTypeLabel: 'Target Type',
      targetsLabel: 'Targets (FormID~Plugin, EditorID, .nif, or Plugin.esp)',
      insertWholePlugin: '+ Insert Plugin',
      traitsLabel: 'Traits (optional)',
      chanceLabel: 'Chance (%) (optional, default 100)',
      generatedLine: 'Output line in Data/KeywordItemDistributor/*_KID.ini',
      allOfType: 'All records of this type',
      targetsPrefix: 'Targets',
    },
    logs: {
      title: 'SKSE Logs Diagnostics & OnlyPatch.ini',
      subtitle:
        'Inspect real SKSE logs from Documents\\My Games\\Skyrim\\SKSE and toggle OnlyPatch.ini switches.',
      logsFolderLabel: 'SKSE Logs Folder',
      pickLogsFolder: 'Choose SKSE Logs Folder',
      refreshLogs: 'Reload Logs',
      noLogsFound: 'No SKSE logs found in this folder.',
      errorsFound: 'Errors',
      warningsFound: 'Warnings',
      changesApplied: 'Changes Applied',
      highlightsTitle: 'Detected Issues & Events',
      rawLogTitle: 'Raw Log Tail',
      onlyPatchIniTitle: 'OnlyPatch.ini Switches',
      onlyPatchIniMissing: 'OnlyPatch.ini was not found in the scanned environment.',
      saveOnlyPatchIni: 'Save OnlyPatch.ini',
      savedOnlyPatchIni: 'OnlyPatch.ini saved.',
    },
    simulator: {
      title: 'Matched Real Game Records',
      matchedOf: 'matched out of',
      noRecordsLoaded: 'Index your plugins in Step 1 to see which real game records match this rule.',
      unfilteredWarning:
        'Unfiltered rule: applies to ALL records of this type in your load order (except player).',
      noOpWarning: 'This folder requires a filter — specify targets or filters.',
      moreMatches: 'more matched records...',
    },
    diskBar: {
      title: 'Save Patch Files to Disk (UTF-8 without BOM + CRLF)',
      destLabel: 'Destination',
      destMo2Mod: 'MO2 Mod Folder',
      destMo2Overwrite: 'MO2 Overwrite',
      destData: 'Skyrim Data / Vortex',
      modFolderNameLabel: 'Mod Folder Name',
      includeMetaIni: 'Write MO2 meta.ini',
      activateInMo2: 'Activate in modlist.txt',
      saveToDiskBtn: 'Save Files to Disk',
      saveToBrowserFolderBtn: 'Write to Connected Folder',
      downloadIniFilesBtn: 'Download .ZIP',
      savingText: 'Writing INI files...',
      savedSuccess: 'Saved to',
      noActiveForTool: 'Create and enable at least one rule above to write INI files.',
      utf8Reminder: 'Strict UTF-8 without BOM + CRLF.',
    },
    pasteModal: {
      title: 'Paste FormIDs, EditorIDs or xEdit Lines',
      defaultPlugin: 'Default Plugin (for raw FormIDs)',
      targetBuilder: 'Send to Builder',
      inputLabel: 'Paste one or more identifiers (newline or comma separated)',
      placeholder:
        'Examples:\n0x12EB7~Skyrim.esm\n[WEAP:00013989] SteelSword\nMyMod.esp|805\n00012E49',
      normalizedPreview: 'Normalized Output',
      emptyPreview: 'Nothing pasted yet.',
      applyBtn: 'Apply to Builder',
    },
    toasts: {
      envScanned: 'Environment scanned',
      pluginsIndexed: 'Indexing complete',
      browserImported: 'Import complete',
      addedSpidBatch: 'SPID rules created.',
      addedKidBatch: 'KID rule created.',
      addedOnlyPatchBatch: 'OnlyPatch rule created.',
      insertedIntoRule: 'Target added to active rule.',
      importedIniRules: 'rule(s) imported into editor.',
      pastedApplied: 'identifier(s) applied.',
      iniSaved: 'OnlyPatch.ini saved.',
      diskSaved: 'Patch INI files written to disk.',
      noBrowserWriteSupport: 'Direct folder write unsupported in this browser. Connect a folder in Step 1.',
      folderConnected: 'Folder connected.',
      directAccessBlocked: 'Direct folder access blocked here.',
    },
  },

  'pt-BR': {
    nav: {
      loadorder: '1. Ambiente & Mods',
      onlypatch: 'OnlyPatch',
      spid: 'SPID',
      kid: 'KID',
      logs: 'Logs SKSE & INI',
    },
    common: {
      active: 'Ativo',
      inactive: 'Inativo',
      enabled: 'Ativado',
      disabled: 'Desativado',
      duplicate: 'Duplicar regra',
      remove: 'Remover regra',
      error: 'Erro',
      warning: 'Aviso',
      valid: 'Válido',
      cancel: 'Cancelar',
      apply: 'Aplicar',
      copy: 'Copiar',
      copied: 'Copiado',
      none: 'Nenhum',
      all: 'Todos',
      enableRule: 'Ativar regra',
      openFolder: 'Abrir Pasta',
    },
    loadorder: {
      title: 'Leitor de Ambiente Skyrim LE & Lista de Mods Real',
      subtitleDesktop:
        'Selecione a Pasta Original do Jogo (TESV.exe + Data) e o Gerenciador de Mods (MO2 / Vortex) para ler seus mods reais, overwrite/, plugins e arquivos INI existentes.',
      subtitleBrowser:
        'Prévia Web: conecte sua pasta local do MO2, Vortex ou Skyrim Data para ler .esp/.esm/.bsa e INIs reais.',
      gameCardTitle: 'A. Pasta Original do Jogo (TESV.exe + Data)',
      gameCardDesc: 'Verifica versão do TESV.exe (1.9.32.x LE), SKSE loader, ESMs base e arquivos BSA.',
      browseGameFolder: 'Selecionar Pasta do Skyrim LE',
      detectedGamesLabel: 'Instalações do Jogo Detectadas',
      tesvMissing: 'TESV.exe não encontrado na pasta selecionada',
      tesvVersionLabel: 'TESV.exe',
      tesvLeOk: 'Skyrim LE 1.9.32 confirmado',
      tesvVersionWarn: 'Versão diferente do Skyrim LE 1.9.32',
      skseLoaderLabel: 'SKSE Loader & Runtime',
      baseEsmsLabel: 'ESMs Base',
      bsaCountLabel: 'Arquivos BSA',
      sksePluginsDirCount: 'DLLs em Data/SKSE/Plugins',
      managerCardTitle: 'B. Gerenciador & Lista de Mods (MO2 / Vortex)',
      managerCardDesc: 'Lê modlist.txt, perfil ativo, pasta overwrite/, loadorder.txt e INIs dos mods.',
      browseManagerFolder: 'Selecionar Pasta MO2 / Vortex',
      detectedManagersLabel: 'Gerenciadores Detectados',
      noDetected: 'Nenhuma pasta detectada automaticamente — selecione acima.',
      profileLabel: 'Perfil MO2',
      overwriteBadge: 'Overwrite escaneada',
      scanNow: 'Escanear Pastas Agora',
      indexPlugins: 'Indexar TES4 + BSA + STRINGS',
      indexingLabel: 'Indexando TES4 / BSA',
      skseDllStatusTitle: 'DLLs dos Frameworks SKSE (LE) Detectadas',
      conflictSkyPatcherTitle: 'ALERTA: Conflito com DLL do SkyPatcher LE',
      conflictSkyPatcherBody:
        'OnlyPatch.dll e uma DLL do SkyPatcher estão ativas juntas. Desative o SkyPatcher LE — o OnlyPatch o substitui.',
      hazardTitle: 'Risco de Backup .INI na Pasta SkyPatcher',
      hazardBody:
        'O OnlyPatch lê QUALQUER arquivo com ".ini" no nome dentro de SkyPatcher\\ (até .ini.bak). Mova estes arquivos para fora:',
      browserConnect: 'Conectar Pasta (Leitura/Escrita)',
      browserSelectFolder: 'Selecionar Pasta (MO2/Vortex)',
      browserLoadEsp: 'Carregar .ESP / .ESM / .BSA',
      browserDropHint: 'Arraste .esp, .esm, .bsa, .strings, modlist.txt, plugins.txt ou *.ini aqui.',
      downloadSourceZipBtn: 'Baixar Código GitHub (.ZIP para compilar .EXE)',
      managerLabel: 'Gerenciador',
      directWriteActive: 'Escrita direta ativa',
      zipFallbackMode: 'Modo Pasta / ZIP',
      metricPlugins: 'Plugins Ativos',
      metricMods: 'Mods na Lista',
      metricRecords: 'Registros Indexados',
      metricInis: 'INIs Reais nos Mods',
      metricLimitLe: 'Limite 255 Plugins LE',
      tabMods: 'Lista de Mods',
      tabPlugins: 'Plugins (Load Order)',
      tabInis: 'INIs Reais nos Mods',
      filterPlaceholder: 'Filtrar por nome, mod ou caminho...',
      onlyActiveMods: 'Apenas mods ativos',
      colOrder: 'Índice',
      colState: 'Estado',
      colPlugin: 'Arquivo Plugin',
      colModSource: 'Mod de Origem',
      colRecords: 'Registros',
      colPriority: 'Prioridade',
      colModName: 'Nome do Mod',
      colFrameworks: 'Frameworks',
      colPluginsCount: 'Plugins',
      noPluginsEmpty: 'Nenhum plugin escaneado ainda. Selecione suas pastas do Jogo e do MO2/Vortex e clique em Escanear.',
      noModsEmpty: 'Nenhum mod escaneado ainda.',
      noInisEmpty: 'Nenhum arquivo _DISTR.ini, _KID.ini ou SkyPatcher\\*.ini encontrado nos mods ativos.',
      inspectIni: 'Ver Código',
      closeIni: 'Fechar',
      openInEditor: 'Abrir no Editor',
      iniContentOf: 'Conteúdo de:',
      linesCount: 'linhas de regra',
      localizedBadge: 'Localizado',
      dataFolderFallback: 'Data do Jogo',
    },
    sidebar: {
      title: 'Registros Indexados do Jogo',
      pasteIds: 'Colar IDs',
      recordsAvailable: 'registros reais indexados',
      noRecordsHint: 'Nenhum registro indexado ainda. Escaneie e indexe os .esp/.esm/.bsa na aba 1.',
      goToScanner: 'Ir para Ambiente & Mods',
      searchPlaceholder: 'Buscar nome, EditorID ou FormID...',
      allTypes: 'Todos os Tipos',
      allPlugins: 'Todos os Plugins',
      selectedCount: 'selecionado(s)',
      clear: 'Limpar',
      batchSpid: 'Novas Regras SPID',
      batchKid: 'Nova Regra KID',
      batchOnlyPatch: 'Nova Regra OnlyPatch',
      showingCount: 'Exibindo',
      selectVisible: 'Selecionar visíveis',
      noResults: 'Nenhum registro encontrado com os filtros atuais.',
      insertIntoCurrent: 'Inserir na regra atual',
      createNewRule: 'Criar nova regra',
      overrideLabel: 'Sobrescrito em:',
    },
    onlypatch: {
      title: 'Construtor OnlyPatch (Skyrim LE v1.0.0)',
      subtitle:
        'Crie ou edite arquivos reais SkyPatcher/<pasta>/*.ini nas 26 fases de execução do jogo.',
      newRule: 'Nova Regra',
      importIniLabel: 'Importar INI real dos mods:',
      importIniPlaceholder: 'Selecionar INI do OnlyPatch...',
      rulesConfigured: 'Regras OnlyPatch',
      emptyState: 'Nenhuma regra OnlyPatch criada. Clique em "Nova Regra" ou importe um INI existente dos seus mods.',
      createFirst: 'Criar Primeira Regra',
      editorTitle: 'Editor da Regra',
      stepTarget: '1. Pasta & Arquivo .INI',
      stepFilters: '2. Filtros de Alvo',
      stepActions: '3. Alterações Aplicadas',
      folderLabel: 'Pasta de Destino (26 Fases OnlyPatch)',
      phaseDuringLoad: 'Durante carga dos plugins',
      phaseAfterLoad: 'Após carga dos plugins',
      iniSwitchLabel: 'Chave OnlyPatch.ini',
      targetFileLabel: 'Nome do Arquivo .INI',
      conditionalBtn: 'Condicional <Plugin.esp>.ini',
      conditionalHint: 'Só executa se esse plugin estiver ativo na ordem de carga.',
      primaryFilterLabel: 'Filtro Primário',
      commentLabel: 'Comentário (opcional)',
      commentPlaceholder: 'Descreva o que esta regra altera',
      targetsLabel: 'Alvos (Plugin.esp|FormID ou EditorID separados por vírgula)',
      targetsPlaceholder: 'Skyrim.esm|12EB7,NomeDoMod.esp|805',
      extraFiltersLabel: 'Filtros Extras / Restrições (separados por :)',
      extraFiltersPlaceholder: 'filterByBipedSlots=2:filterByWeaponsExcluded=Skyrim.esm|139B1',
      operationsTitle: 'Operações (:chave=valor)',
      addOperation: 'Adicionar Operação',
      quickFiltersLabel: 'Adicionar Filtro:',
      caseSensitiveTip: 'Aa = sensível a maiúsculas/minúsculas. Use sempre ponto (1.5) em decimais.',
      opKeyPlaceholder: 'chave (ex.: attackDamage)',
      opValPlaceholder: 'valor',
      generatedLinePath: 'Linha gerada em',
      noOpsYet: 'Sem operações',
    },
    spid: {
      title: 'Construtor SPID (v7.2.0-LE)',
      subtitle: 'Distribua feitiços, perks, itens, gritos e roupas para NPCs via Data/*_DISTR.ini.',
      newRule: 'Nova Regra',
      importIniLabel: 'Importar INI real dos mods:',
      importIniPlaceholder: 'Selecionar *_DISTR.ini...',
      rulesConfigured: 'Regras SPID',
      emptyState: 'Nenhuma regra SPID criada. Clique em "Nova Regra" ou importe um *_DISTR.ini real dos seus mods.',
      createFirst: 'Criar Primeira Regra',
      editorTitle: 'Editor da Regra',
      toggleHelp: 'Sintaxe SPID LE',
      hideHelp: 'Ocultar sintaxe',
      helpText:
        'Sintaxe LE: FormType = FormID~Plugin.esp | StringFilters | FormFilters | LevelFilters | Traits | Count | Chance. "-" exclui e "*" é coringa. MergeMapper "$" NÃO funciona no LE.',
      targetFileLabel: 'Arquivo de Destino (_DISTR.ini)',
      commentLabel: 'Comentário (opcional)',
      commentPlaceholder: 'Descreva esta regra de distribuição',
      formTypeLabel: 'Tipo (FormType)',
      formIdLabel: 'FormID~Plugin ou EditorID a distribuir',
      stringFiltersLabel: 'StringFilters (Nome ou EditorID de NPC)',
      formFiltersLabel: 'FormFilters (Facções, Raças, Keywords)',
      levelFiltersLabel: 'LevelFilters (Nível / Skill)',
      countLabel: 'Quantidade (Count)',
      chanceLabel: 'Chance (%)',
      traitsTitle: 'Traits do NPC',
      genderAny: 'Gênero: Qualquer',
      genderM: 'M (Masculino)',
      genderF: 'F (Feminino)',
      uniqueAny: 'Único: Qualquer',
      uniqueU: 'U (Apenas Únicos)',
      uniqueNotU: '-U (Sem Únicos)',
      summonAny: 'Invocável: Qualquer',
      ageAny: 'Idade: Qualquer',
      ageNotChild: '-Child (Sem Crianças)',
      ageChild: 'Child (Apenas Crianças)',
      generatedLine: 'Linha gerada em Data/*_DISTR.ini',
      filtersPrefix: 'Filtros',
    },
    kid: {
      title: 'Construtor KID (v5.0.1-LE)',
      subtitle:
        'Distribua keywords em armas, armaduras, feitiços e locais via Data/KeywordItemDistributor/*_KID.ini.',
      newRule: 'Nova Regra',
      importIniLabel: 'Importar INI real dos mods:',
      importIniPlaceholder: 'Selecionar *_KID.ini...',
      rulesConfigured: 'Regras KID',
      emptyState: 'Nenhuma regra KID criada. Clique em "Nova Regra" ou importe um *_KID.ini real dos seus mods.',
      createFirst: 'Criar Primeira Regra',
      editorTitle: 'Editor da Regra',
      targetFileLabel: 'Arquivo de Destino (_KID.ini)',
      commentLabel: 'Comentário (opcional)',
      commentPlaceholder: 'Descreva o que esta regra marca',
      keywordLabel: 'Keyword (FormID~Plugin ou EditorID dinâmico)',
      targetTypeLabel: 'Tipo Alvo (Type)',
      targetsLabel: 'Alvos (FormID~Plugin, EditorID, .nif ou Plugin.esp)',
      insertWholePlugin: '+ Inserir Plugin',
      traitsLabel: 'Traits (opcional)',
      chanceLabel: 'Chance (%) (opcional, padrão 100)',
      generatedLine: 'Linha gerada em Data/KeywordItemDistributor/*_KID.ini',
      allOfType: 'Todos os registros deste tipo',
      targetsPrefix: 'Alvos',
    },
    logs: {
      title: 'Diagnóstico de Logs SKSE & OnlyPatch.ini',
      subtitle:
        'Analise os logs reais em Documents\\My Games\\Skyrim\\SKSE e ative/desative chaves no OnlyPatch.ini.',
      logsFolderLabel: 'Pasta dos Logs SKSE',
      pickLogsFolder: 'Escolher Pasta de Logs SKSE',
      refreshLogs: 'Recarregar Logs',
      noLogsFound: 'Nenhum log do SKSE encontrado nesta pasta.',
      errorsFound: 'Erros',
      warningsFound: 'Avisos',
      changesApplied: 'Alterações Aplicadas',
      highlightsTitle: 'Problemas e Eventos Detectados',
      rawLogTitle: 'Trecho do Log Original',
      onlyPatchIniTitle: 'Chaves do OnlyPatch.ini',
      onlyPatchIniMissing: 'OnlyPatch.ini não encontrado no ambiente escaneado.',
      saveOnlyPatchIni: 'Salvar OnlyPatch.ini',
      savedOnlyPatchIni: 'OnlyPatch.ini salvo sem BOM.',
    },
    simulator: {
      title: 'Registros Reais Atingidos na Ordem de Carga',
      matchedOf: 'atingidos de',
      noRecordsLoaded: 'Indexe seus plugins na aba 1 para verificar quais registros reais do jogo correspondem a esta regra.',
      unfilteredWarning:
        'Regra sem filtro: aplica a TODOS os registros desta categoria no jogo (exceto Player).',
      noOpWarning: 'Esta pasta exige filtro — informe alvos ou filtros.',
      moreMatches: 'outros registros atingidos...',
    },
    diskBar: {
      title: 'Salvar Arquivos .INI no Disco (UTF-8 sem BOM + CRLF)',
      destLabel: 'Destino',
      destMo2Mod: 'Pasta de Mod no MO2',
      destMo2Overwrite: 'MO2 Overwrite',
      destData: 'Skyrim Data / Vortex',
      modFolderNameLabel: 'Nome da Pasta do Mod',
      includeMetaIni: 'Gerar meta.ini do MO2',
      activateInMo2: 'Ativar no modlist.txt',
      saveToDiskBtn: 'Salvar Arquivos no Disco',
      saveToBrowserFolderBtn: 'Gravar na Pasta Conectada',
      downloadIniFilesBtn: 'Baixar .ZIP',
      savingText: 'Gravando arquivos INI no disco...',
      savedSuccess: 'Salvo em',
      noActiveForTool: 'Crie e ative pelo menos uma regra acima para salvar os arquivos INI.',
      utf8Reminder: 'UTF-8 estrito sem BOM + CRLF.',
    },
    pasteModal: {
      title: 'Colar FormIDs, EditorIDs ou Linhas do xEdit',
      defaultPlugin: 'Plugin Padrão (para FormIDs crus)',
      targetBuilder: 'Enviar para Ferramenta',
      inputLabel: 'Cole um ou mais identificadores (um por linha ou separados por vírgula)',
      placeholder:
        'Exemplos:\n0x12EB7~Skyrim.esm\n[WEAP:00013989] SteelSword\nMeuMod.esp|805\n00012E49',
      normalizedPreview: 'Formato Normalizado',
      emptyPreview: 'Nenhum item colado ainda.',
      applyBtn: 'Aplicar na Ferramenta',
    },
    toasts: {
      envScanned: 'Ambiente escaneado',
      pluginsIndexed: 'Indexação concluída',
      browserImported: 'Importação concluída',
      addedSpidBatch: 'regras criadas no SPID.',
      addedKidBatch: 'Regra criada no KID.',
      addedOnlyPatchBatch: 'Regra criada no OnlyPatch.',
      insertedIntoRule: 'Alvo adicionado à regra atual.',
      importedIniRules: 'regra(s) importada(s) para edição.',
      pastedApplied: 'identificador(es) aplicado(s).',
      iniSaved: 'OnlyPatch.ini salvo com sucesso.',
      diskSaved: 'Arquivos INI salvos no disco.',
      noBrowserWriteSupport: 'Escrita direta indisponível neste navegador. Conecte a pasta na aba 1.',
      folderConnected: 'Pasta conectada.',
      directAccessBlocked: 'Acesso direto bloqueado neste navegador.',
    },
  },

  es: {
    nav: {
      loadorder: '1. Entorno y Mods',
      onlypatch: 'OnlyPatch',
      spid: 'SPID',
      kid: 'KID',
      logs: 'Logs SKSE & INI',
    },
    common: {
      active: 'Activo',
      inactive: 'Inactivo',
      enabled: 'Activado',
      disabled: 'Desactivado',
      duplicate: 'Duplicar regla',
      remove: 'Eliminar regla',
      error: 'Error',
      warning: 'Aviso',
      valid: 'Válido',
      cancel: 'Cancelar',
      apply: 'Aplicar',
      copy: 'Copiar',
      copied: 'Copiado',
      none: 'Ninguno',
      all: 'Todos',
      enableRule: 'Activar regla',
      openFolder: 'Abrir Carpeta',
    },
    loadorder: {
      title: 'Escáner de Entorno Skyrim LE y Lista Real de Mods',
      subtitleDesktop:
        'Selecciona la Carpeta Original del Juego (TESV.exe + Data) y tu Gestor de Mods (MO2 / Vortex) para leer mods reales, overwrite/, plugins e INIs existentes.',
      subtitleBrowser:
        'Vista Web: conecta tu carpeta local de MO2, Vortex o Skyrim Data para leer .esp/.esm/.bsa e INIs reales.',
      gameCardTitle: 'A. Carpeta Original del Juego (TESV.exe + Data)',
      gameCardDesc: 'Verifica versión de TESV.exe (1.9.32.x LE), SKSE loader, ESMs base y archivos BSA.',
      browseGameFolder: 'Elegir Carpeta Skyrim LE',
      detectedGamesLabel: 'Instalaciones Detectadas',
      tesvMissing: 'TESV.exe no encontrado en la ruta del juego',
      tesvVersionLabel: 'TESV.exe',
      tesvLeOk: 'Skyrim LE 1.9.32 verificado',
      tesvVersionWarn: 'Versión distinta de Skyrim LE 1.9.32',
      skseLoaderLabel: 'SKSE Loader & Runtime',
      baseEsmsLabel: 'ESMs Base',
      bsaCountLabel: 'Archivos BSA',
      sksePluginsDirCount: 'DLLs en Data/SKSE/Plugins',
      managerCardTitle: 'B. Gestor y Lista de Mods (MO2 / Vortex)',
      managerCardDesc: 'Lee modlist.txt, perfil activo, overwrite/, loadorder.txt e INIs de los mods.',
      browseManagerFolder: 'Elegir Carpeta MO2 / Vortex',
      detectedManagersLabel: 'Gestores Detectados',
      noDetected: 'No se detectó carpeta automáticamente — elige arriba.',
      profileLabel: 'Perfil MO2',
      overwriteBadge: 'Overwrite escaneado',
      scanNow: 'Escanear Carpetas Ahora',
      indexPlugins: 'Indexar TES4 + BSA + STRINGS',
      indexingLabel: 'Indexando TES4 / BSA',
      skseDllStatusTitle: 'DLLs de Frameworks SKSE (LE) Detectadas',
      conflictSkyPatcherTitle: 'ALERTA: Conflicto con DLL de SkyPatcher LE',
      conflictSkyPatcherBody:
        'OnlyPatch.dll y una DLL de SkyPatcher están presentes juntas. Desactiva SkyPatcher LE.',
      hazardTitle: 'Riesgo de Backup .INI en Carpeta SkyPatcher',
      hazardBody:
        'OnlyPatch lee CUALQUIER archivo con ".ini" dentro de SkyPatcher\\ (incluso .ini.bak). Muévelos fuera:',
      browserConnect: 'Conectar Carpeta (Lectura/Escritura)',
      browserSelectFolder: 'Seleccionar Carpeta (MO2/Vortex)',
      browserLoadEsp: 'Cargar .ESP / .ESM / .BSA',
      browserDropHint: 'Arrastra .esp, .esm, .bsa, .strings, modlist.txt, plugins.txt o *.ini aquí.',
      downloadSourceZipBtn: 'Descargar Código GitHub (.ZIP para compilar .EXE)',
      managerLabel: 'Gestor',
      directWriteActive: 'Escritura directa activa',
      zipFallbackMode: 'Modo Carpeta / ZIP',
      metricPlugins: 'Plugins Activos',
      metricMods: 'Mods en Lista',
      metricRecords: 'Registros Indexados',
      metricInis: 'INIs Reales',
      metricLimitLe: 'Límite 255 Plugins LE',
      tabMods: 'Lista de Mods',
      tabPlugins: 'Plugins (Orden de Carga)',
      tabInis: 'INIs Reales de Mods',
      filterPlaceholder: 'Filtrar por nombre, mod o ruta...',
      onlyActiveMods: 'Solo mods activos',
      colOrder: 'Índice',
      colState: 'Estado',
      colPlugin: 'Archivo Plugin',
      colModSource: 'Mod Origen',
      colRecords: 'Registros',
      colPriority: 'Prioridad',
      colModName: 'Nombre del Mod',
      colFrameworks: 'Frameworks',
      colPluginsCount: 'Plugins',
      noPluginsEmpty: 'Aún no hay plugins escaneados. Selecciona tus carpetas y pulsa Escanear.',
      noModsEmpty: 'Aún no hay mods escaneados.',
      noInisEmpty: 'No se encontraron _DISTR.ini, _KID.ini ni SkyPatcher\\*.ini en los mods activos.',
      inspectIni: 'Ver Código',
      closeIni: 'Cerrar',
      openInEditor: 'Abrir en Editor',
      iniContentOf: 'Contenido de:',
      linesCount: 'líneas de regla',
      localizedBadge: 'Localizado',
      dataFolderFallback: 'Data del Juego',
    },
    sidebar: {
      title: 'Registros Indexados del Juego',
      pasteIds: 'Pegar IDs',
      recordsAvailable: 'registros reales indexados',
      noRecordsHint: 'Sin registros indexados. Escanea e indexa tus .esp/.esm/.bsa en el paso 1.',
      goToScanner: 'Ir a Entorno y Mods',
      searchPlaceholder: 'Buscar nombre, EditorID o FormID...',
      allTypes: 'Todos los Tipos',
      allPlugins: 'Todos los Plugins',
      selectedCount: 'seleccionado(s)',
      clear: 'Limpiar',
      batchSpid: 'Nuevas Reglas SPID',
      batchKid: 'Nueva Regla KID',
      batchOnlyPatch: 'Nueva Regla OnlyPatch',
      showingCount: 'Mostrando',
      selectVisible: 'Seleccionar visibles',
      noResults: 'Sin registros para los filtros aplicados.',
      insertIntoCurrent: 'Añadir a regla actual',
      createNewRule: 'Crear nueva regla',
      overrideLabel: 'Sobrescrito en:',
    },
    onlypatch: {
      title: 'Constructor OnlyPatch (Skyrim LE v1.0.0)',
      subtitle:
        'Crea o edita archivos reales SkyPatcher/<carpeta>/*.ini en las 26 fases de ejecución.',
      newRule: 'Nueva Regla',
      importIniLabel: 'Importar INI real de los mods:',
      importIniPlaceholder: 'Elegir INI de OnlyPatch...',
      rulesConfigured: 'Reglas OnlyPatch',
      emptyState: 'Sin reglas OnlyPatch. Pulsa "Nueva Regla" o importa un INI existente de tus mods.',
      createFirst: 'Crear Primera Regla',
      editorTitle: 'Editor de Regla',
      stepTarget: '1. Carpeta y Archivo .INI',
      stepFilters: '2. Filtros de Objetivo',
      stepActions: '3. Cambios Aplicados',
      folderLabel: 'Carpeta Destino (26 Fases OnlyPatch)',
      phaseDuringLoad: 'Durante carga de plugins',
      phaseAfterLoad: 'Tras carga de plugins',
      iniSwitchLabel: 'Interruptor OnlyPatch.ini',
      targetFileLabel: 'Nombre del Archivo .INI',
      conditionalBtn: 'Condicional <Plugin.esp>.ini',
      conditionalHint: 'Solo se carga si ese plugin está activo en el orden de carga.',
      primaryFilterLabel: 'Filtro Primario',
      commentLabel: 'Comentario (opcional)',
      commentPlaceholder: 'Describe qué modifica esta regla',
      targetsLabel: 'Objetivos (Plugin.esp|FormID o EditorID separados por coma)',
      targetsPlaceholder: 'Skyrim.esm|12EB7,MiMod.esp|805',
      extraFiltersLabel: 'Filtros Extra / Restricciones (separados por :)',
      extraFiltersPlaceholder: 'filterByBipedSlots=2:filterByWeaponsExcluded=Skyrim.esm|139B1',
      operationsTitle: 'Operaciones (:clave=valor)',
      addOperation: 'Añadir Operación',
      quickFiltersLabel: 'Añadir Filtro:',
      caseSensitiveTip: 'Aa = clave sensible a mayúsculas. Usa siempre punto decimal (1.5).',
      opKeyPlaceholder: 'clave (ej. attackDamage)',
      opValPlaceholder: 'valor',
      generatedLinePath: 'Línea generada en',
      noOpsYet: 'Sin operaciones',
    },
    spid: {
      title: 'Constructor SPID (v7.2.0-LE)',
      subtitle: 'Distribuye hechizos, perks, objetos, gritos y atuendos a NPCs mediante Data/*_DISTR.ini.',
      newRule: 'Nueva Regla',
      importIniLabel: 'Importar INI real de los mods:',
      importIniPlaceholder: 'Elegir *_DISTR.ini...',
      rulesConfigured: 'Reglas SPID',
      emptyState: 'Sin reglas SPID. Pulsa "Nueva Regla" o importa un *_DISTR.ini real de tus mods.',
      createFirst: 'Crear Primera Regla',
      editorTitle: 'Editor de Regla',
      toggleHelp: 'Sintaxis SPID LE',
      hideHelp: 'Ocultar sintaxis',
      helpText:
        'Sintaxis LE: FormType = FormID~Plugin.esp | StringFilters | FormFilters | LevelFilters | Traits | Count | Chance. "-" excluye y "*" comodín. MergeMapper "$" NO funciona en LE.',
      targetFileLabel: 'Archivo Destino (_DISTR.ini)',
      commentLabel: 'Comentario (opcional)',
      commentPlaceholder: 'Describe esta regla de distribución',
      formTypeLabel: 'Tipo (FormType)',
      formIdLabel: 'FormID~Plugin o EditorID a distribuir',
      stringFiltersLabel: 'StringFilters (Nombre o EditorID de NPC)',
      formFiltersLabel: 'FormFilters (Facciones, Razas, Keywords)',
      levelFiltersLabel: 'LevelFilters (Nivel / Habilidad)',
      countLabel: 'Cantidad (Count)',
      chanceLabel: 'Probabilidad (%)',
      traitsTitle: 'Traits del NPC',
      genderAny: 'Género: Cualquiera',
      genderM: 'M (Masculino)',
      genderF: 'F (Femenino)',
      uniqueAny: 'Único: Cualquiera',
      uniqueU: 'U (Solo Únicos)',
      uniqueNotU: '-U (Sin Únicos)',
      summonAny: 'Invocable: Cualquiera',
      ageAny: 'Edad: Cualquiera',
      ageNotChild: '-Child (Sin Niños)',
      ageChild: 'Child (Solo Niños)',
      generatedLine: 'Línea generada en Data/*_DISTR.ini',
      filtersPrefix: 'Filtros',
    },
    kid: {
      title: 'Constructor KID (v5.0.1-LE)',
      subtitle:
        'Asigna keywords a armas, armaduras, hechizos y ubicaciones mediante Data/KeywordItemDistributor/*_KID.ini.',
      newRule: 'Nueva Regla',
      importIniLabel: 'Importar INI real de los mods:',
      importIniPlaceholder: 'Elegir *_KID.ini...',
      rulesConfigured: 'Reglas KID',
      emptyState: 'Sin reglas KID. Pulsa "Nueva Regla" o importa un *_KID.ini real de tus mods.',
      createFirst: 'Crear Primera Regla',
      editorTitle: 'Editor de Regla',
      targetFileLabel: 'Archivo Destino (_KID.ini)',
      commentLabel: 'Comentario (opcional)',
      commentPlaceholder: 'Describe esta regla de keyword',
      keywordLabel: 'Keyword (FormID~Plugin o EditorID dinámico)',
      targetTypeLabel: 'Tipo Objetivo (Type)',
      targetsLabel: 'Objetivos (FormID~Plugin, EditorID, .nif o Plugin.esp)',
      insertWholePlugin: '+ Insertar Plugin',
      traitsLabel: 'Traits (opcional)',
      chanceLabel: 'Probabilidad (%) (opcional, 100 por defecto)',
      generatedLine: 'Línea generada en Data/KeywordItemDistributor/*_KID.ini',
      allOfType: 'Todos los registros de este tipo',
      targetsPrefix: 'Objetivos',
    },
    logs: {
      title: 'Diagnóstico de Logs SKSE y OnlyPatch.ini',
      subtitle:
        'Analiza los logs reales en Documents\\My Games\\Skyrim\\SKSE y alterna interruptores de OnlyPatch.ini.',
      logsFolderLabel: 'Carpeta de Logs SKSE',
      pickLogsFolder: 'Elegir Carpeta de Logs SKSE',
      refreshLogs: 'Recargar Logs',
      noLogsFound: 'No se encontraron logs de SKSE en esta carpeta.',
      errorsFound: 'Errores',
      warningsFound: 'Avisos',
      changesApplied: 'Cambios Aplicados',
      highlightsTitle: 'Problemas y Eventos Detectados',
      rawLogTitle: 'Fragmento del Log Original',
      onlyPatchIniTitle: 'Interruptores de OnlyPatch.ini',
      onlyPatchIniMissing: 'No se encontró OnlyPatch.ini en el entorno escaneado.',
      saveOnlyPatchIni: 'Guardar OnlyPatch.ini',
      savedOnlyPatchIni: 'OnlyPatch.ini guardado sin BOM.',
    },
    simulator: {
      title: 'Registros Reales Alcanzados en el Orden de Carga',
      matchedOf: 'alcanzados de',
      noRecordsLoaded: 'Indexa tus plugins en el paso 1 para ver los registros reales afectados.',
      unfilteredWarning:
        'Regla sin filtro: aplica a TODOS los registros de esta categoría en el juego (salvo el jugador).',
      noOpWarning: 'Esta carpeta requiere filtro — indica objetivos o filtros.',
      moreMatches: 'registros más alcanzados...',
    },
    diskBar: {
      title: 'Guardar Archivos .INI en Disco (UTF-8 sin BOM + CRLF)',
      destLabel: 'Destino',
      destMo2Mod: 'Carpeta de Mod en MO2',
      destMo2Overwrite: 'MO2 Overwrite',
      destData: 'Skyrim Data / Vortex',
      modFolderNameLabel: 'Nombre de Carpeta del Mod',
      includeMetaIni: 'Escribir meta.ini de MO2',
      activateInMo2: 'Activar en modlist.txt',
      saveToDiskBtn: 'Guardar Archivos en Disco',
      saveToBrowserFolderBtn: 'Escribir en Carpeta Conectada',
      downloadIniFilesBtn: 'Descargar .ZIP',
      savingText: 'Escribiendo archivos INI en disco...',
      savedSuccess: 'Guardado en',
      noActiveForTool: 'Crea y activa al menos una regla arriba para guardar archivos INI.',
      utf8Reminder: 'UTF-8 estricto sin BOM + CRLF.',
    },
    pasteModal: {
      title: 'Pegar FormIDs, EditorIDs o Líneas de xEdit',
      defaultPlugin: 'Plugin por Defecto (para FormIDs sueltos)',
      targetBuilder: 'Enviar a Constructor',
      inputLabel: 'Pega uno o más identificadores (por línea o separados por coma)',
      placeholder:
        'Ejemplos:\n0x12EB7~Skyrim.esm\n[WEAP:00013989] SteelSword\nMiMod.esp|805\n00012E49',
      normalizedPreview: 'Formato Normalizado',
      emptyPreview: 'Nada pegado aún.',
      applyBtn: 'Aplicar al Constructor',
    },
    toasts: {
      envScanned: 'Entorno escaneado',
      pluginsIndexed: 'Indexación completada',
      browserImported: 'Importación completada',
      addedSpidBatch: 'reglas SPID creadas.',
      addedKidBatch: 'Regla KID creada.',
      addedOnlyPatchBatch: 'Regla OnlyPatch creada.',
      insertedIntoRule: 'Objetivo añadido a la regla actual.',
      importedIniRules: 'regla(s) importada(s) al editor.',
      pastedApplied: 'identificador(es) aplicado(s).',
      iniSaved: 'OnlyPatch.ini guardado.',
      diskSaved: 'Archivos INI guardados en disco.',
      noBrowserWriteSupport: 'Escritura directa no soportada aquí. Conecta una carpeta en el paso 1.',
      folderConnected: 'Carpeta conectada.',
      directAccessBlocked: 'Acceso directo bloqueado en este navegador.',
    },
  },
};

export function getTranslator(locale: I18nLocale): AppStrings {
  return TRANSLATIONS[locale] || TRANSLATIONS.en;
}
