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
    exportCta: string;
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
  };
  presets: {
    presetIronWeapons: {title: string; desc: string};
    presetArmorSteel: {title: string; desc: string};
    presetCheaperFlames: {title: string; desc: string};
    presetLydiaEssential: {title: string; desc: string};
    presetFasterHorses: {title: string; desc: string};
    presetHealingPotions: {title: string; desc: string};
  };
  loadorder: {
    title: string;
    subtitleDesktop: string;
    subtitleBrowser: string;
    detectedTitle: string;
    noDetected: string;
    browseFolder: string;
    rescanEnv: string;
    indexPlugins: string;
    indexingLabel: string;
    profileLabel: string;
    skseDllStatusTitle: string;
    conflictSkyPatcherTitle: string;
    conflictSkyPatcherBody: string;
    hazardTitle: string;
    hazardBody: string;
    browserConnect: string;
    browserSelectFolder: string;
    browserLoadEsp: string;
    browserDemo: string;
    browserDropHint: string;
    managerLabel: string;
    directWriteActive: string;
    zipExportMode: string;
    metricPlugins: string;
    metricMods: string;
    metricRecords: string;
    metricInis: string;
    metricLimitLe: string;
    tabPlugins: string;
    tabMods: string;
    tabInis: string;
    filterPlaceholder: string;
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
    iniContentOf: string;
    linesCount: string;
    localizedBadge: string;
    dataFolderFallback: string;
  };
  sidebar: {
    title: string;
    pasteIds: string;
    recordsAvailable: string;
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
    applyToBuilder: string;
    overrideLabel: string;
  };
  onlypatch: {
    title: string;
    subtitle: string;
    newRule: string;
    presetsTitle: string;
    rulesConfigured: string;
    emptyState: string;
    createFirst: string;
    editorTitle: string;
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
  preview: {
    title: string;
    filesLabel: string;
    errorsLabel: string;
    warningsLabel: string;
    emptyState: string;
    rulesLabel: string;
    noBomNote: string;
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
  exportModal: {
    title: string;
    packName: string;
    version: string;
    targetManager: string;
    author: string;
    includeMetaIni: string;
    activateInMo2: string;
    packageStructure: string;
    noActiveRules: string;
    linesCount: string;
    noBomReminder: string;
    downloadPs1: string;
    downloadSourceZip: string;
    applyDesktopDisk: string;
    applyBrowserFolder: string;
    downloadZip: string;
    writingDisk: string;
    desktopSuccess: string;
  };
  toasts: {
    envScanned: string;
    pluginsIndexed: string;
    browserImported: string;
    sampleRestored: string;
    addedSpidBatch: string;
    addedKidBatch: string;
    addedOnlyPatchBatch: string;
    pastedApplied: string;
    iniSaved: string;
    noBrowserWriteSupport: string;
    folderConnected: string;
    directAccessBlocked: string;
  };
}

export const TRANSLATIONS: Record<I18nLocale, AppStrings> = {
  en: {
    nav: {
      loadorder: 'Load Order & Env',
      onlypatch: 'OnlyPatch',
      spid: 'SPID',
      kid: 'KID',
      logs: 'SKSE Logs & INI',
      exportCta: 'Export Package',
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
    },
    presets: {
      presetIronWeapons: {
        title: 'Buff Iron Weapons (+33%)',
        desc: 'Multiplies attackDamageMult=1.33 on WeapMaterialIron without editing plugins.',
      },
      presetArmorSteel: {
        title: 'Steel Cuirasses (+10% AR)',
        desc: 'Increases damageResistMultiply=1.1 on ArmorMaterialSteel slot 2 (chest).',
      },
      presetCheaperFlames: {
        title: 'Flames Spell (10 Base Cost)',
        desc: 'Sets baseCost=10 with setFlags=costoverride so Skyrim LE respects custom cost.',
      },
      presetLydiaEssential: {
        title: 'Make Lydia Essential',
        desc: 'Marks Skyrim.esm|A2C8E with setEssential=true in npc\\.',
      },
      presetFasterHorses: {
        title: 'Faster Horses (585)',
        desc: 'Sets runForward=585 on Horse_Default_MT in movementType\\.',
      },
      presetHealingPotions: {
        title: 'Stronger Healing Potions (+50%)',
        desc: 'Scales Restore Health magnitude by 1.5x via mgefsToChange in ingestible\\.',
      },
    },
    loadorder: {
      title: 'Load Order, Mod Manager & TES4 Indexer',
      subtitleDesktop:
        'Connect directly to Mod Organizer 2, Vortex or Skyrim LE Data to parse real .esp/.esm, .bsa and .STRINGS files.',
      subtitleBrowser:
        'Import your MO2, Vortex or Skyrim LE Data folder to extract real FormIDs from .esp/.esm/.bsa and inspect existing patches.',
      detectedTitle: 'Detected Local Installations',
      noDetected: 'No MO2 or Skyrim LE folder auto-detected — browse manually.',
      browseFolder: 'Browse MO2 / Vortex / Data Folder',
      rescanEnv: 'Rescan Environment',
      indexPlugins: 'Index TES4 + BSA + STRINGS',
      indexingLabel: 'Indexing TES4 / BSA',
      profileLabel: 'MO2 Profile',
      skseDllStatusTitle: 'SKSE LE Plugins & Environment Check',
      conflictSkyPatcherTitle: 'WARNING: SkyPatcher LE DLL Conflict Detected',
      conflictSkyPatcherBody:
        'Both OnlyPatch.dll and a SkyPatcher DLL were detected in Data/SKSE/Plugins. Per the OnlyPatch Creator\'s Guide, disable SkyPatcher LE — OnlyPatch supersedes it.',
      hazardTitle: 'SkyPatcher Folder Backup INI Hazard',
      hazardBody:
        'OnlyPatch reads ANY file whose filename contains ".ini" inside SkyPatcher\\ (including .ini.bak). Move backup files out of SkyPatcher\\:',
      browserConnect: 'Connect Folder (Read/Write)',
      browserSelectFolder: 'Select Folder (MO2/Vortex)',
      browserLoadEsp: 'Load .ESP / .ESM / .BSA',
      browserDemo: 'Load LE Sample',
      browserDropHint:
        'Drag .esp, .esm, .bsa, .strings, modlist.txt, plugins.txt or *.ini files here.',
      managerLabel: 'Manager',
      directWriteActive: 'Direct write active',
      zipExportMode: 'ZIP / Folder export',
      metricPlugins: 'Plugins in Order',
      metricMods: 'Detected Mods',
      metricRecords: 'Indexed Records',
      metricInis: 'Existing INIs',
      metricLimitLe: 'LE 255 Plugin Cap',
      tabPlugins: 'Plugins',
      tabMods: 'Mod List',
      tabInis: 'Existing Patches',
      filterPlaceholder: 'Filter list...',
      colOrder: 'Order',
      colState: 'State',
      colPlugin: 'Plugin File',
      colModSource: 'Source / Mod',
      colRecords: 'Records',
      colPriority: 'Priority',
      colModName: 'Mod Name',
      colFrameworks: 'Frameworks',
      colPluginsCount: 'Plugins',
      noPluginsEmpty: 'No plugins loaded yet. Select your MO2/Vortex/Data folder or index active plugins.',
      noModsEmpty: 'No mods detected yet.',
      noInisEmpty: 'No _DISTR.ini, _KID.ini or SkyPatcher\\*.ini files found.',
      inspectIni: 'Inspect INI',
      closeIni: 'Close Code',
      iniContentOf: 'Contents of',
      linesCount: 'rule lines',
      localizedBadge: 'Localized',
      dataFolderFallback: 'Data Folder',
    },
    sidebar: {
      title: 'Record Catalog',
      pasteIds: 'Paste IDs',
      recordsAvailable: 'records indexed',
      searchPlaceholder: 'Search name, EditorID or FormID...',
      allTypes: 'All Types',
      allPlugins: 'All Plugins',
      selectedCount: 'selected',
      clear: 'Clear',
      batchSpid: 'Batch SPID',
      batchKid: 'Batch KID',
      batchOnlyPatch: 'Batch OnlyPatch',
      showingCount: 'Showing',
      selectVisible: 'Select visible',
      noResults: 'No records match the current filters.',
      applyToBuilder: 'Send to active builder',
      overrideLabel: 'Override in',
    },
    onlypatch: {
      title: 'OnlyPatch Builder (Skyrim LE v1.0.0)',
      subtitle:
        'Patch weapons, armor, NPCs, spells, races, leveled lists and all 26 runtime folders under Data/SKSE/Plugins/SkyPatcher/.',
      newRule: 'New OnlyPatch Rule',
      presetsTitle: 'Quick Skyrim LE Templates',
      rulesConfigured: 'Configured OnlyPatch Rules',
      emptyState: 'No OnlyPatch rules created yet.',
      createFirst: 'Create First OnlyPatch Rule',
      editorTitle: 'Selected OnlyPatch Rule Editor',
      folderLabel: 'Target Folder (26 OnlyPatch Execution Phases)',
      phaseDuringLoad: 'Phase: During plugin load',
      phaseAfterLoad: 'Phase: After plugins load',
      iniSwitchLabel: 'OnlyPatch.ini switch',
      targetFileLabel: 'Target INI Filename',
      conditionalBtn: 'Conditional <Plugin.esp>.ini',
      conditionalHint: 'Only loads if that plugin is active in your load order.',
      primaryFilterLabel: 'Primary Filter (Folder-Specific)',
      commentLabel: 'Descriptive Comment (optional)',
      commentPlaceholder: 'e.g., Rebalance steel sword damage',
      targetsLabel: 'Targets (Plugin.esp|FormID or EditorID, comma-separated)',
      targetsPlaceholder: 'Skyrim.esm|12EB7,Skyrim.esm|13989',
      extraFiltersLabel: 'Extra Filters / Restrictions (colon-separated)',
      extraFiltersPlaceholder: 'e.g., filterByBipedSlots=2:filterByWeaponsExcluded=Skyrim.esm|139B1',
      operationsTitle: 'Chained Actions (:key=value)',
      addOperation: 'Add Action',
      quickFiltersLabel: 'Add Filter:',
      caseSensitiveTip: 'Aa = case-sensitive key in OnlyPatch LE. Use dots (1.5), never commas.',
      opKeyPlaceholder: 'key (e.g. attackDamage)',
      opValPlaceholder: 'value',
      generatedLinePath: 'Generated line in',
      noOpsYet: 'No actions',
    },
    spid: {
      title: 'SPID Builder (v7.2.0-LE)',
      subtitle:
        'Distribute spells, perks, items, shouts and outfits to NPCs at runtime via Data/*_DISTR.ini without touching ESPs.',
      newRule: 'New SPID Rule',
      rulesConfigured: 'Configured SPID Rules',
      emptyState: 'No SPID rules created yet.',
      createFirst: 'Create First SPID Rule',
      editorTitle: 'Selected SPID Rule Editor',
      toggleHelp: 'SPID LE Syntax Guide',
      hideHelp: 'Hide syntax guide',
      helpText:
        'LE Syntax: FormType = FormID~Plugin.esp | StringFilters | FormFilters | LevelFilters | Traits | Count | Chance. Prefix "-" excludes, "*" is wildcard. MergeMapper "$" is NOT supported on LE.',
      targetFileLabel: 'Target File (_DISTR.ini)',
      commentLabel: 'Descriptive Comment (optional)',
      commentPlaceholder: 'e.g., Give healing potions to bandits',
      formTypeLabel: 'FormType',
      formIdLabel: 'Source FormID~Plugin or EditorID',
      stringFiltersLabel: 'StringFilters (NPC Name or EditorID)',
      formFiltersLabel: 'FormFilters (Factions, Races, Keywords)',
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
      generatedLine: 'Generated line in Data/*_DISTR.ini',
      filtersPrefix: 'Filters',
    },
    kid: {
      title: 'KID Builder (v5.0.1-LE)',
      subtitle:
        'Distribute existing or dynamic keywords to items, spells and locations via Data/KeywordItemDistributor/*_KID.ini.',
      newRule: 'New KID Rule',
      rulesConfigured: 'Configured KID Rules',
      emptyState: 'No KID rules created yet.',
      createFirst: 'Create First KID Rule',
      editorTitle: 'Selected KID Rule Editor',
      targetFileLabel: 'Target File (_KID.ini)',
      commentLabel: 'Descriptive Comment (optional)',
      commentPlaceholder: 'e.g., Tag modded swords with WeapMaterialSteel',
      keywordLabel: 'Keyword (FormID~Plugin or dynamic EditorID)',
      targetTypeLabel: 'Target Type',
      targetsLabel: 'Targets (FormID~Plugin, EditorID, .nif path, or Plugin.esp)',
      insertWholePlugin: '+ Insert Whole Plugin',
      traitsLabel: 'Traits (optional)',
      chanceLabel: 'Chance (%) (optional, default 100)',
      generatedLine: 'Generated line in Data/KeywordItemDistributor/*_KID.ini',
      allOfType: 'All records of this type',
      targetsPrefix: 'Targets',
    },
    logs: {
      title: 'SKSE Logs Diagnostics & OnlyPatch.ini',
      subtitle:
        'Inspect real SKSE logs from Documents\\My Games\\Skyrim\\SKSE to spot folder halts, invalid FormIDs, 0-match filters and toggle OnlyPatch.ini sections.',
      logsFolderLabel: 'SKSE Logs Folder',
      pickLogsFolder: 'Choose SKSE Logs Folder',
      refreshLogs: 'Reload Logs',
      noLogsFound: 'No SKSE logs found in this folder yet.',
      errorsFound: 'Errors',
      warningsFound: 'Warnings',
      changesApplied: 'Changes Applied',
      highlightsTitle: 'Detected Issues & Key Events',
      rawLogTitle: 'Raw Log Excerpt',
      onlyPatchIniTitle: 'OnlyPatch.ini Live Switches',
      onlyPatchIniMissing:
        'OnlyPatch.ini was not detected in the scanned MO2/Vortex/Data environment.',
      saveOnlyPatchIni: 'Save OnlyPatch.ini',
      savedOnlyPatchIni: 'OnlyPatch.ini saved without BOM.',
    },
    simulator: {
      title: 'Live Load-Order Match Preview',
      matchedOf: 'matches out of',
      noRecordsLoaded: 'Index plugins first to simulate live matches against your real load order.',
      unfilteredWarning:
        'Unfiltered rule: this folder applies to ALL records of this category in your load order (except Player).',
      noOpWarning: 'This folder does nothing without a filter — specify targets or filters.',
      moreMatches: 'more matched records...',
    },
    preview: {
      title: 'Generated INI Preview',
      filesLabel: 'files',
      errorsLabel: 'errors',
      warningsLabel: 'warnings',
      emptyState: 'Enable at least one SPID, KID or OnlyPatch rule to inspect the generated INI files.',
      rulesLabel: 'rules',
      noBomNote: 'Saved as UTF-8 without BOM + CRLF.',
    },
    pasteModal: {
      title: 'Paste FormIDs, EditorIDs or xEdit Lines',
      defaultPlugin: 'Default Plugin (for raw FormIDs)',
      targetBuilder: 'Send to Builder',
      inputLabel: 'Paste one or more identifiers (newline or comma separated)',
      placeholder:
        'Accepted examples:\n0x12EB7~Skyrim.esm\n[WEAP:00013989] SteelSword\nMyMod.esp|805\n00012E49',
      normalizedPreview: 'Normalized Preview',
      emptyPreview: 'Nothing pasted yet.',
      applyBtn: 'Apply to Builder',
    },
    exportModal: {
      title: 'Export & Apply Patch Package',
      packName: 'Mod / Package Name',
      version: 'Version',
      targetManager: 'Target Mod Manager',
      author: 'Author',
      includeMetaIni: 'Include meta.ini for MO2 registration',
      activateInMo2: 'Activate mod in MO2 modlist.txt automatically',
      packageStructure: 'Package Structure',
      noActiveRules: 'No active rules to export. Create or enable at least one rule.',
      linesCount: 'rules',
      noBomReminder:
        'All INI files are written in UTF-8 without BOM (CRLF). OnlyPatch.dll and OnlyPatch.ini are never bundled inside your patch mod.',
      downloadPs1: '.PS1 Script',
      downloadSourceZip: 'GitHub Source (.ZIP for .EXE)',
      applyDesktopDisk: 'Write Directly to MO2 / Vortex / Data',
      applyBrowserFolder: 'Apply to Local Folder',
      downloadZip: 'Download .ZIP',
      writingDisk: 'Writing patch files to disk...',
      desktopSuccess: 'Written successfully to',
    },
    toasts: {
      envScanned: 'Environment scanned',
      pluginsIndexed: 'Indexing complete',
      browserImported: 'Import complete',
      sampleRestored: 'Skyrim LE sample data restored.',
      addedSpidBatch: 'SPID rules added.',
      addedKidBatch: 'KID rule created with selected records.',
      addedOnlyPatchBatch: 'OnlyPatch rule created with selected records.',
      pastedApplied: 'identifier(s) applied.',
      iniSaved: 'OnlyPatch.ini saved.',
      noBrowserWriteSupport:
        'Direct folder writing is unsupported here. Use "Select Folder" and export .ZIP.',
      folderConnected: 'Folder connected for direct writing.',
      directAccessBlocked:
        'Direct access blocked in this browser context. Use "Select Folder" and export .ZIP.',
    },
  },

  'pt-BR': {
    nav: {
      loadorder: 'Ordem de Carga',
      onlypatch: 'OnlyPatch',
      spid: 'SPID',
      kid: 'KID',
      logs: 'Logs SKSE & INI',
      exportCta: 'Exportar Pacote',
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
    },
    presets: {
      presetIronWeapons: {
        title: 'Fortalecer Armas de Ferro (+33%)',
        desc: 'Multiplica attackDamageMult=1.33 em WeapMaterialIron sem editar ESPs.',
      },
      presetArmorSteel: {
        title: 'Couraças de Aço (+10% Armadura)',
        desc: 'Aumenta damageResistMultiply=1.1 em ArmorMaterialSteel no slot 2 (peitoral).',
      },
      presetCheaperFlames: {
        title: 'Chamas com Custo Base 10',
        desc: 'Define baseCost=10 junto de setFlags=costoverride exigido pelo Skyrim LE.',
      },
      presetLydiaEssential: {
        title: 'Tornar Lydia Essencial',
        desc: 'Marca Skyrim.esm|A2C8E com setEssential=true na pasta npc\\.',
      },
      presetFasterHorses: {
        title: 'Cavalos Mais Rápidos (585)',
        desc: 'Define runForward=585 em Horse_Default_MT na pasta movementType\\.',
      },
      presetHealingPotions: {
        title: 'Poções de Cura +50%',
        desc: 'Multiplica a magnitude de Restore Health por 1.5 via mgefsToChange.',
      },
    },
    loadorder: {
      title: 'Ordem de Carga, Gerenciador & Indexador TES4',
      subtitleDesktop:
        'Conecte diretamente às pastas reais do Mod Organizer 2, Vortex ou Skyrim LE Data para ler .esp/.esm, .bsa e .STRINGS.',
      subtitleBrowser:
        'Importe sua pasta do MO2, Vortex ou Skyrim LE Data para extrair FormIDs reais de .esp/.esm/.bsa e mapear patches.',
      detectedTitle: 'Instalações Locais Detectadas',
      noDetected: 'Nenhuma pasta MO2 ou Skyrim LE detectada automaticamente — selecione manualmente.',
      browseFolder: 'Escolher Pasta MO2 / Vortex / Data',
      rescanEnv: 'Reescanear Ambiente',
      indexPlugins: 'Indexar TES4 + BSA + STRINGS',
      indexingLabel: 'Indexando TES4 / BSA',
      profileLabel: 'Perfil MO2',
      skseDllStatusTitle: 'Verificação de DLLs SKSE (LE)',
      conflictSkyPatcherTitle: 'ALERTA: Conflito com DLL do SkyPatcher LE',
      conflictSkyPatcherBody:
        'OnlyPatch.dll e uma DLL do SkyPatcher foram encontradas juntas em Data/SKSE/Plugins. Conforme o Guia do OnlyPatch, desative o SkyPatcher LE.',
      hazardTitle: 'Risco de Backup .INI na Pasta SkyPatcher',
      hazardBody:
        'O OnlyPatch lê QUALQUER arquivo que contenha ".ini" no nome dentro de SkyPatcher\\ (mesmo .ini.bak). Mova estes backups para fora:',
      browserConnect: 'Conectar Pasta (Leitura/Escrita)',
      browserSelectFolder: 'Selecionar Pasta (MO2/Vortex)',
      browserLoadEsp: 'Carregar .ESP / .ESM / .BSA',
      browserDemo: 'Exemplo LE',
      browserDropHint:
        'Arraste arquivos .esp, .esm, .bsa, .strings, modlist.txt, plugins.txt ou *.ini para importar.',
      managerLabel: 'Gerenciador',
      directWriteActive: 'Escrita direta ativa',
      zipExportMode: 'Exportação via ZIP / Pasta',
      metricPlugins: 'Plugins na Ordem',
      metricMods: 'Mods Detectados',
      metricRecords: 'Registros Indexados',
      metricInis: 'INIs Existentes',
      metricLimitLe: 'Limite de 255 Plugins LE',
      tabPlugins: 'Plugins',
      tabMods: 'Lista de Mods',
      tabInis: 'Patches Existentes',
      filterPlaceholder: 'Filtrar lista...',
      colOrder: 'Ordem',
      colState: 'Estado',
      colPlugin: 'Arquivo Plugin',
      colModSource: 'Origem / Mod',
      colRecords: 'Registros',
      colPriority: 'Prioridade',
      colModName: 'Nome do Mod',
      colFrameworks: 'Frameworks',
      colPluginsCount: 'Plugins',
      noPluginsEmpty: 'Nenhum plugin carregado. Selecione a pasta do MO2/Vortex/Data ou indexe seus plugins.',
      noModsEmpty: 'Nenhum mod detectado.',
      noInisEmpty: 'Nenhum arquivo _DISTR.ini, _KID.ini ou SkyPatcher\\*.ini encontrado.',
      inspectIni: 'Inspecionar INI',
      closeIni: 'Fechar Código',
      iniContentOf: 'Conteúdo de',
      linesCount: 'linhas de regra',
      localizedBadge: 'Localizado',
      dataFolderFallback: 'Pasta Data',
    },
    sidebar: {
      title: 'Catálogo de Registros',
      pasteIds: 'Colar IDs',
      recordsAvailable: 'registros indexados',
      searchPlaceholder: 'Buscar nome, EditorID ou FormID...',
      allTypes: 'Todos os Tipos',
      allPlugins: 'Todos os Plugins',
      selectedCount: 'selecionado(s)',
      clear: 'Limpar',
      batchSpid: 'Lote SPID',
      batchKid: 'Lote KID',
      batchOnlyPatch: 'Lote OnlyPatch',
      showingCount: 'Exibindo',
      selectVisible: 'Selecionar visíveis',
      noResults: 'Nenhum registro encontrado para os filtros aplicados.',
      applyToBuilder: 'Enviar para o construtor ativo',
      overrideLabel: 'Sobrescrito em',
    },
    onlypatch: {
      title: 'Construtor OnlyPatch (Skyrim LE v1.0.0)',
      subtitle:
        'Altere armas, armaduras, NPCs, magias, raças, leveled lists e todas as 26 pastas de execução em Data/SKSE/Plugins/SkyPatcher/.',
      newRule: 'Nova Regra OnlyPatch',
      presetsTitle: 'Modelos Rápidos de Skyrim LE',
      rulesConfigured: 'Regras OnlyPatch Configuradas',
      emptyState: 'Nenhuma regra OnlyPatch criada ainda.',
      createFirst: 'Criar Primeira Regra OnlyPatch',
      editorTitle: 'Editor da Regra OnlyPatch Selecionada',
      folderLabel: 'Pasta de Destino (26 Fases do OnlyPatch)',
      phaseDuringLoad: 'Fase: Durante carga dos plugins',
      phaseAfterLoad: 'Fase: Após carga dos plugins',
      iniSwitchLabel: 'Chave no OnlyPatch.ini',
      targetFileLabel: 'Arquivo .INI de Destino',
      conditionalBtn: 'Condicional <Plugin.esp>.ini',
      conditionalHint: 'Só carrega se esse plugin estiver ativo na ordem de carga.',
      primaryFilterLabel: 'Filtro Primário da Pasta',
      commentLabel: 'Comentário Descritivo (opcional)',
      commentPlaceholder: 'Ex.: Ajustar dano das espadas de aço',
      targetsLabel: 'Alvos (Plugin.esp|FormID ou EditorID separados por vírgula)',
      targetsPlaceholder: 'Skyrim.esm|12EB7,Skyrim.esm|13989',
      extraFiltersLabel: 'Filtros Extras / Restrições (separados por :)',
      extraFiltersPlaceholder: 'Ex.: filterByBipedSlots=2:filterByWeaponsExcluded=Skyrim.esm|139B1',
      operationsTitle: 'Operações Encadeadas (:chave=valor)',
      addOperation: 'Adicionar Operação',
      quickFiltersLabel: 'Adicionar Filtro:',
      caseSensitiveTip: 'Aa = sensível a maiúsculas no OnlyPatch LE. Use ponto decimal (1.5), nunca vírgula.',
      opKeyPlaceholder: 'chave (ex.: attackDamage)',
      opValPlaceholder: 'valor',
      generatedLinePath: 'Linha gerada em',
      noOpsYet: 'Sem operações',
    },
    spid: {
      title: 'Construtor SPID (v7.2.0-LE)',
      subtitle:
        'Distribua feitiços, perks, itens, gritos e roupas para NPCs via Data/*_DISTR.ini sem alterar plugins ESP.',
      newRule: 'Nova Regra SPID',
      rulesConfigured: 'Regras SPID Configuradas',
      emptyState: 'Nenhuma regra SPID criada ainda.',
      createFirst: 'Criar Primeira Regra SPID',
      editorTitle: 'Editor da Regra SPID Selecionada',
      toggleHelp: 'Guia de Sintaxe SPID LE',
      hideHelp: 'Ocultar guia de sintaxe',
      helpText:
        'Sintaxe LE: FormType = FormID~Plugin.esp | StringFilters | FormFilters | LevelFilters | Traits | Count | Chance. "-" exclui e "*" é coringa. MergeMapper "$" NÃO funciona no LE.',
      targetFileLabel: 'Arquivo de Destino (_DISTR.ini)',
      commentLabel: 'Comentário Descritivo (opcional)',
      commentPlaceholder: 'Ex.: Entregar poções de cura para bandidos',
      formTypeLabel: 'Tipo de Registro (FormType)',
      formIdLabel: 'FormID~Plugin ou EditorID de Origem',
      stringFiltersLabel: 'StringFilters (Nomes ou EditorIDs de NPCs)',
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
      ageNotChild: '-Child (Excluir Crianças)',
      ageChild: 'Child (Apenas Crianças)',
      generatedLine: 'Linha gerada em Data/*_DISTR.ini',
      filtersPrefix: 'Filtros',
    },
    kid: {
      title: 'Construtor KID (v5.0.1-LE)',
      subtitle:
        'Distribua keywords existentes ou dinâmicas em armas, armaduras, feitiços e locais via Data/KeywordItemDistributor/*_KID.ini.',
      newRule: 'Nova Regra KID',
      rulesConfigured: 'Regras KID Configuradas',
      emptyState: 'Nenhuma regra KID criada ainda.',
      createFirst: 'Criar Primeira Regra KID',
      editorTitle: 'Editor da Regra KID Selecionada',
      targetFileLabel: 'Arquivo de Destino (_KID.ini)',
      commentLabel: 'Comentário Descritivo (opcional)',
      commentPlaceholder: 'Ex.: Marcar espadas de mod com WeapMaterialSteel',
      keywordLabel: 'Keyword (FormID~Plugin ou EditorID dinâmico)',
      targetTypeLabel: 'Tipo Alvo (Type)',
      targetsLabel: 'Alvos (FormID~Plugin, EditorID, .nif ou Plugin.esp inteiro)',
      insertWholePlugin: '+ Inserir Plugin Inteiro',
      traitsLabel: 'Traits (opcional)',
      chanceLabel: 'Chance (%) (opcional, padrão 100)',
      generatedLine: 'Linha gerada em Data/KeywordItemDistributor/*_KID.ini',
      allOfType: 'Todos os registros deste tipo',
      targetsPrefix: 'Alvos',
    },
    logs: {
      title: 'Diagnóstico de Logs SKSE & OnlyPatch.ini',
      subtitle:
        'Analise os logs reais em Documents\\My Games\\Skyrim\\SKSE para detectar travamentos de pasta, FormIDs inválidos, filtros zerados e ajustar o OnlyPatch.ini.',
      logsFolderLabel: 'Pasta dos Logs SKSE',
      pickLogsFolder: 'Escolher Pasta de Logs SKSE',
      refreshLogs: 'Recarregar Logs',
      noLogsFound: 'Nenhum log do SKSE encontrado nesta pasta ainda.',
      errorsFound: 'Erros',
      warningsFound: 'Avisos',
      changesApplied: 'Alterações Aplicadas',
      highlightsTitle: 'Problemas Detectados & Eventos Principais',
      rawLogTitle: 'Trecho do Log Original',
      onlyPatchIniTitle: 'Chaves do OnlyPatch.ini',
      onlyPatchIniMissing:
        'OnlyPatch.ini não foi encontrado no ambiente MO2/Vortex/Data escaneado.',
      saveOnlyPatchIni: 'Salvar OnlyPatch.ini',
      savedOnlyPatchIni: 'OnlyPatch.ini salvo sem BOM.',
    },
    simulator: {
      title: 'Prévia de Alvos na Ordem de Carga Real',
      matchedOf: 'correspondências de',
      noRecordsLoaded: 'Indexe os plugins na aba Ordem de Carga para simular correspondências reais.',
      unfilteredWarning:
        'Regra sem filtro: esta pasta altera TODOS os registros desta categoria no jogo (exceto Player).',
      noOpWarning: 'Esta pasta não faz nada sem filtro — informe alvos ou filtros.',
      moreMatches: 'outros registros atingidos...',
    },
    preview: {
      title: 'Prévia dos Arquivos INI',
      filesLabel: 'arquivo(s)',
      errorsLabel: 'erro(s)',
      warningsLabel: 'aviso(s)',
      emptyState: 'Ative ao menos uma regra SPID, KID ou OnlyPatch para visualizar os INIs gerados.',
      rulesLabel: 'regra(s)',
      noBomNote: 'Salvo em UTF-8 sem BOM + CRLF.',
    },
    pasteModal: {
      title: 'Colar FormIDs, EditorIDs ou Linhas do xEdit',
      defaultPlugin: 'Plugin Padrão (para FormIDs crus)',
      targetBuilder: 'Enviar para Construtor',
      inputLabel: 'Cole um ou mais identificadores (um por linha ou separados por vírgula)',
      placeholder:
        'Exemplos aceitos:\n0x12EB7~Skyrim.esm\n[WEAP:00013989] SteelSword\nMyMod.esp|805\n00012E49',
      normalizedPreview: 'Prévia Normalizada',
      emptyPreview: 'Nenhum item colado ainda.',
      applyBtn: 'Aplicar no Construtor',
    },
    exportModal: {
      title: 'Exportar e Aplicar Pacote de Patch',
      packName: 'Nome do Mod / Pacote',
      version: 'Versão',
      targetManager: 'Gerenciador Alvo',
      author: 'Autor',
      includeMetaIni: 'Incluir meta.ini para registro automático no MO2',
      activateInMo2: 'Ativar mod automaticamente no modlist.txt do MO2',
      packageStructure: 'Estrutura do Pacote',
      noActiveRules: 'Nenhuma regra ativa para exportar. Crie ou ative ao menos uma regra.',
      linesCount: 'regras',
      noBomReminder:
        'Todos os INIs são gravados em UTF-8 sem BOM (CRLF). OnlyPatch.dll e OnlyPatch.ini nunca são empacotados dentro do seu mod.',
      downloadPs1: 'Script .PS1',
      downloadSourceZip: 'Código GitHub (.ZIP para .EXE)',
      applyDesktopDisk: 'Gravar Direto no MO2 / Vortex / Data',
      applyBrowserFolder: 'Aplicar na Pasta Local',
      downloadZip: 'Baixar .ZIP',
      writingDisk: 'Gravando arquivos de patch no disco...',
      desktopSuccess: 'Gravado com sucesso em',
    },
    toasts: {
      envScanned: 'Ambiente escaneado',
      pluginsIndexed: 'Indexação concluída',
      browserImported: 'Importação concluída',
      sampleRestored: 'Conjunto de exemplo de Skyrim LE restaurado.',
      addedSpidBatch: 'regras adicionadas ao SPID.',
      addedKidBatch: 'Regra KID criada com os registros selecionados.',
      addedOnlyPatchBatch: 'Regra OnlyPatch criada com os alvos selecionados.',
      pastedApplied: 'identificador(es) aplicado(s).',
      iniSaved: 'OnlyPatch.ini salvo com sucesso.',
      noBrowserWriteSupport:
        'Seu navegador não suporta escrita direta aqui. Use "Selecionar Pasta" e exporte em .ZIP.',
      folderConnected: 'Pasta conectada para gravação direta.',
      directAccessBlocked:
        'Acesso direto bloqueado neste contexto. Use "Selecionar Pasta" e exporte o .ZIP.',
    },
  },

  es: {
    nav: {
      loadorder: 'Orden de Carga',
      onlypatch: 'OnlyPatch',
      spid: 'SPID',
      kid: 'KID',
      logs: 'Logs SKSE & INI',
      exportCta: 'Exportar Paquete',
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
    },
    presets: {
      presetIronWeapons: {
        title: 'Reforzar Armas de Hierro (+33%)',
        desc: 'Multiplica attackDamageMult=1.33 en WeapMaterialIron sin tocar plugins.',
      },
      presetArmorSteel: {
        title: 'Corazas de Acero (+10% Armadura)',
        desc: 'Aumenta damageResistMultiply=1.1 en ArmorMaterialSteel en el slot 2 (pecho).',
      },
      presetCheaperFlames: {
        title: 'Llamas con Coste Base 10',
        desc: 'Define baseCost=10 junto a setFlags=costoverride requerido por Skyrim LE.',
      },
      presetLydiaEssential: {
        title: 'Hacer a Lydia Esencial',
        desc: 'Marca Skyrim.esm|A2C8E con setEssential=true en npc\\.',
      },
      presetFasterHorses: {
        title: 'Caballos Más Rápidos (585)',
        desc: 'Define runForward=585 en Horse_Default_MT en movementType\\.',
      },
      presetHealingPotions: {
        title: 'Pociones de Curación +50%',
        desc: 'Escala la magnitud de Restore Health 1.5x mediante mgefsToChange.',
      },
    },
    loadorder: {
      title: 'Orden de Carga, Gestor e Indexador TES4',
      subtitleDesktop:
        'Conéctate directamente a tus carpetas de Mod Organizer 2, Vortex o Skyrim LE Data para leer .esp/.esm, .bsa y .STRINGS.',
      subtitleBrowser:
        'Importa tu carpeta de MO2, Vortex o Skyrim LE Data para extraer FormIDs reales de .esp/.esm/.bsa e inspeccionar parches.',
      detectedTitle: 'Instalaciones Locales Detectadas',
      noDetected: 'No se detectó ninguna carpeta MO2 o Skyrim LE — selecciónala manualmente.',
      browseFolder: 'Elegir Carpeta MO2 / Vortex / Data',
      rescanEnv: 'Reescanear Entorno',
      indexPlugins: 'Indexar TES4 + BSA + STRINGS',
      indexingLabel: 'Indexando TES4 / BSA',
      profileLabel: 'Perfil MO2',
      skseDllStatusTitle: 'Comprobación de DLLs SKSE (LE)',
      conflictSkyPatcherTitle: 'ALERTA: Conflicto con DLL de SkyPatcher LE',
      conflictSkyPatcherBody:
        'Se detectaron OnlyPatch.dll y una DLL de SkyPatcher en Data/SKSE/Plugins. Según la Guía de OnlyPatch, desactiva SkyPatcher LE.',
      hazardTitle: 'Riesgo de Backup .INI en Carpeta SkyPatcher',
      hazardBody:
        'OnlyPatch lee CUALQUIER archivo que contenga ".ini" dentro de SkyPatcher\\ (incluso .ini.bak). Mueve estos archivos fuera:',
      browserConnect: 'Conectar Carpeta (Lectura/Escritura)',
      browserSelectFolder: 'Seleccionar Carpeta (MO2/Vortex)',
      browserLoadEsp: 'Cargar .ESP / .ESM / .BSA',
      browserDemo: 'Ejemplo LE',
      browserDropHint:
        'Arrastra archivos .esp, .esm, .bsa, .strings, modlist.txt, plugins.txt o *.ini aquí.',
      managerLabel: 'Gestor',
      directWriteActive: 'Escritura directa activa',
      zipExportMode: 'Exportación por ZIP / Carpeta',
      metricPlugins: 'Plugins en Orden',
      metricMods: 'Mods Detectados',
      metricRecords: 'Registros Indexados',
      metricInis: 'INIs Existentes',
      metricLimitLe: 'Límite de 255 Plugins LE',
      tabPlugins: 'Plugins',
      tabMods: 'Lista de Mods',
      tabInis: 'Parches Existentes',
      filterPlaceholder: 'Filtrar lista...',
      colOrder: 'Orden',
      colState: 'Estado',
      colPlugin: 'Archivo Plugin',
      colModSource: 'Origen / Mod',
      colRecords: 'Registros',
      colPriority: 'Prioridad',
      colModName: 'Nombre del Mod',
      colFrameworks: 'Frameworks',
      colPluginsCount: 'Plugins',
      noPluginsEmpty: 'No hay plugins cargados. Elige la carpeta MO2/Vortex/Data o indexa tus plugins.',
      noModsEmpty: 'No se detectaron mods.',
      noInisEmpty: 'No se encontraron archivos _DISTR.ini, _KID.ini o SkyPatcher\\*.ini.',
      inspectIni: 'Inspeccionar INI',
      closeIni: 'Cerrar Código',
      iniContentOf: 'Contenido de',
      linesCount: 'líneas de regla',
      localizedBadge: 'Localizado',
      dataFolderFallback: 'Carpeta Data',
    },
    sidebar: {
      title: 'Catálogo de Registros',
      pasteIds: 'Pegar IDs',
      recordsAvailable: 'registros indexados',
      searchPlaceholder: 'Buscar nombre, EditorID o FormID...',
      allTypes: 'Todos los Tipos',
      allPlugins: 'Todos los Plugins',
      selectedCount: 'seleccionado(s)',
      clear: 'Limpiar',
      batchSpid: 'Lote SPID',
      batchKid: 'Lote KID',
      batchOnlyPatch: 'Lote OnlyPatch',
      showingCount: 'Mostrando',
      selectVisible: 'Seleccionar visibles',
      noResults: 'Ningún registro coincide con los filtros.',
      applyToBuilder: 'Enviar al constructor activo',
      overrideLabel: 'Sobrescrito en',
    },
    onlypatch: {
      title: 'Constructor OnlyPatch (Skyrim LE v1.0.0)',
      subtitle:
        'Modifica armas, armaduras, NPCs, hechizos, razas, listas niveladas y las 26 carpetas en Data/SKSE/Plugins/SkyPatcher/.',
      newRule: 'Nueva Regla OnlyPatch',
      presetsTitle: 'Plantillas Rápidas de Skyrim LE',
      rulesConfigured: 'Reglas OnlyPatch Configuradas',
      emptyState: 'Aún no hay reglas OnlyPatch creadas.',
      createFirst: 'Crear Primera Regla OnlyPatch',
      editorTitle: 'Editor de la Regla OnlyPatch Seleccionada',
      folderLabel: 'Carpeta de Destino (26 Fases de OnlyPatch)',
      phaseDuringLoad: 'Fase: Durante carga de plugins',
      phaseAfterLoad: 'Fase: Tras carga de plugins',
      iniSwitchLabel: 'Interruptor OnlyPatch.ini',
      targetFileLabel: 'Archivo .INI de Destino',
      conditionalBtn: 'Condicional <Plugin.esp>.ini',
      conditionalHint: 'Solo se carga si ese plugin está activo en el orden de carga.',
      primaryFilterLabel: 'Filtro Primario de Carpeta',
      commentLabel: 'Comentario Descriptivo (opcional)',
      commentPlaceholder: 'Ej.: Ajustar daño de espadas de acero',
      targetsLabel: 'Objetivos (Plugin.esp|FormID o EditorID separados por coma)',
      targetsPlaceholder: 'Skyrim.esm|12EB7,Skyrim.esm|13989',
      extraFiltersLabel: 'Filtros Extras / Restricciones (separados por :)',
      extraFiltersPlaceholder: 'Ej.: filterByBipedSlots=2:filterByWeaponsExcluded=Skyrim.esm|139B1',
      operationsTitle: 'Operaciones Encadenadas (:clave=valor)',
      addOperation: 'Añadir Operación',
      quickFiltersLabel: 'Añadir Filtro:',
      caseSensitiveTip: 'Aa = sensible a mayúsculas en OnlyPatch LE. Usa punto decimal (1.5), nunca coma.',
      opKeyPlaceholder: 'clave (ej.: attackDamage)',
      opValPlaceholder: 'valor',
      generatedLinePath: 'Línea generada en',
      noOpsYet: 'Sin operaciones',
    },
    spid: {
      title: 'Constructor SPID (v7.2.0-LE)',
      subtitle:
        'Distribuye hechizos, perks, objetos, gritos y atuendos a NPCs mediante Data/*_DISTR.ini sin modificar plugins ESP.',
      newRule: 'Nueva Regla SPID',
      rulesConfigured: 'Reglas SPID Configuradas',
      emptyState: 'Aún no hay reglas SPID creadas.',
      createFirst: 'Crear Primera Regla SPID',
      editorTitle: 'Editor de la Regla SPID Seleccionada',
      toggleHelp: 'Guía de Sintaxis SPID LE',
      hideHelp: 'Ocultar guía de sintaxis',
      helpText:
        'Sintaxis LE: FormType = FormID~Plugin.esp | StringFilters | FormFilters | LevelFilters | Traits | Count | Chance. "-" excluye y "*" es comodín. MergeMapper "$" NO funciona en LE.',
      targetFileLabel: 'Archivo de Destino (_DISTR.ini)',
      commentLabel: 'Comentario Descriptivo (opcional)',
      commentPlaceholder: 'Ej.: Dar pociones de curación a bandidos',
      formTypeLabel: 'Tipo de Registro (FormType)',
      formIdLabel: 'FormID~Plugin o EditorID de Origen',
      stringFiltersLabel: 'StringFilters (Nombres o EditorIDs de NPCs)',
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
      ageNotChild: '-Child (Excluir Niños)',
      ageChild: 'Child (Solo Niños)',
      generatedLine: 'Línea generada en Data/*_DISTR.ini',
      filtersPrefix: 'Filtros',
    },
    kid: {
      title: 'Constructor KID (v5.0.1-LE)',
      subtitle:
        'Distribuye keywords existentes o dinámicas en armas, armaduras, hechizos y ubicaciones vía Data/KeywordItemDistributor/*_KID.ini.',
      newRule: 'Nueva Regla KID',
      rulesConfigured: 'Reglas KID Configuradas',
      emptyState: 'Aún no hay reglas KID creadas.',
      createFirst: 'Crear Primera Regla KID',
      editorTitle: 'Editor de la Regla KID Seleccionada',
      targetFileLabel: 'Archivo de Destino (_KID.ini)',
      commentLabel: 'Comentario Descriptivo (opcional)',
      commentPlaceholder: 'Ej.: Etiquetar espadas con WeapMaterialSteel',
      keywordLabel: 'Keyword (FormID~Plugin o EditorID dinámico)',
      targetTypeLabel: 'Tipo de Objetivo (Type)',
      targetsLabel: 'Objetivos (FormID~Plugin, EditorID, .nif o Plugin.esp completo)',
      insertWholePlugin: '+ Insertar Plugin Completo',
      traitsLabel: 'Traits (opcional)',
      chanceLabel: 'Probabilidad (%) (opcional, 100 por defecto)',
      generatedLine: 'Línea generada en Data/KeywordItemDistributor/*_KID.ini',
      allOfType: 'Todos los registros de este tipo',
      targetsPrefix: 'Objetivos',
    },
    logs: {
      title: 'Diagnóstico de Logs SKSE & OnlyPatch.ini',
      subtitle:
        'Inspecciona los logs reales en Documents\\My Games\\Skyrim\\SKSE para detectar detenciones de carpeta, FormIDs inválidos, filtros vacíos y ajustar OnlyPatch.ini.',
      logsFolderLabel: 'Carpeta de Logs SKSE',
      pickLogsFolder: 'Elegir Carpeta de Logs SKSE',
      refreshLogs: 'Recargar Logs',
      noLogsFound: 'No se encontraron logs de SKSE en esta carpeta todavía.',
      errorsFound: 'Errores',
      warningsFound: 'Avisos',
      changesApplied: 'Cambios Aplicados',
      highlightsTitle: 'Problemas Detectados y Eventos Clave',
      rawLogTitle: 'Extracto del Log Original',
      onlyPatchIniTitle: 'Interruptores de OnlyPatch.ini',
      onlyPatchIniMissing:
        'No se encontró OnlyPatch.ini en el entorno MO2/Vortex/Data escaneado.',
      saveOnlyPatchIni: 'Guardar OnlyPatch.ini',
      savedOnlyPatchIni: 'OnlyPatch.ini guardado sin BOM.',
    },
    simulator: {
      title: 'Vista Previa en tu Orden de Carga Real',
      matchedOf: 'coincidencias de',
      noRecordsLoaded: 'Indexa los plugins en Orden de Carga para simular coincidencias reales.',
      unfilteredWarning:
        'Regla sin filtro: esta carpeta afectará a TODOS los registros de esta categoría en el juego (salvo al Jugador).',
      noOpWarning: 'Esta carpeta no hace nada sin filtro — define objetivos o filtros.',
      moreMatches: 'registros más coincidentes...',
    },
    preview: {
      title: 'Vista Previa de Archivos INI',
      filesLabel: 'archivo(s)',
      errorsLabel: 'error(es)',
      warningsLabel: 'aviso(s)',
      emptyState: 'Activa al menos una regla SPID, KID o OnlyPatch para ver los archivos INI generados.',
      rulesLabel: 'regla(s)',
      noBomNote: 'Guardado en UTF-8 sin BOM + CRLF.',
    },
    pasteModal: {
      title: 'Pegar FormIDs, EditorIDs o Líneas de xEdit',
      defaultPlugin: 'Plugin por Defecto (para FormIDs sueltos)',
      targetBuilder: 'Enviar al Constructor',
      inputLabel: 'Pega uno o más identificadores (uno por línea o separados por coma)',
      placeholder:
        'Ejemplos aceptados:\n0x12EB7~Skyrim.esm\n[WEAP:00013989] SteelSword\nMyMod.esp|805\n00012E49',
      normalizedPreview: 'Vista Previa Normalizada',
      emptyPreview: 'Nada pegado todavía.',
      applyBtn: 'Aplicar al Constructor',
    },
    exportModal: {
      title: 'Exportar y Aplicar Paquete de Parche',
      packName: 'Nombre del Mod / Paquete',
      version: 'Versión',
      targetManager: 'Gestor Destino',
      author: 'Autor',
      includeMetaIni: 'Incluir meta.ini para registro automático en MO2',
      activateInMo2: 'Activar mod automáticamente en modlist.txt de MO2',
      packageStructure: 'Estructura del Paquete',
      noActiveRules: 'No hay reglas activas para exportar. Crea o activa al menos una.',
      linesCount: 'reglas',
      noBomReminder:
        'Todos los INI se guardan en UTF-8 sin BOM (CRLF). OnlyPatch.dll y OnlyPatch.ini nunca se incluyen dentro de tu mod.',
      downloadPs1: 'Script .PS1',
      downloadSourceZip: 'Código GitHub (.ZIP para .EXE)',
      applyDesktopDisk: 'Escribir Directo en MO2 / Vortex / Data',
      applyBrowserFolder: 'Aplicar en Carpeta Local',
      downloadZip: 'Descargar .ZIP',
      writingDisk: 'Escribiendo archivos de parche en disco...',
      desktopSuccess: 'Escrito correctamente en',
    },
    toasts: {
      envScanned: 'Entorno escaneado',
      pluginsIndexed: 'Indexación completada',
      browserImported: 'Importación completada',
      sampleRestored: 'Datos de ejemplo de Skyrim LE restaurados.',
      addedSpidBatch: 'reglas añadidas a SPID.',
      addedKidBatch: 'Regla KID creada con los registros seleccionados.',
      addedOnlyPatchBatch: 'Regla OnlyPatch creada con los registros seleccionados.',
      pastedApplied: 'identificador(es) aplicado(s).',
      iniSaved: 'OnlyPatch.ini guardado.',
      noBrowserWriteSupport:
        'Tu navegador no permite escritura directa aquí. Usa "Seleccionar Carpeta" y exporta .ZIP.',
      folderConnected: 'Carpeta conectada para escritura directa.',
      directAccessBlocked:
        'Acceso directo bloqueado en este contexto. Usa "Seleccionar Carpeta" y exporta .ZIP.',
    },
  },
};

export function getTranslator(locale: I18nLocale): AppStrings {
  return TRANSLATIONS[locale] || TRANSLATIONS['pt-BR'];
}
