// Константы, координаты и значения по умолчанию (Idle Obelisk Miner — Pixel 7 Pro 1440x3120)

const APP_VERSION = "v 2.9";
const GAME_PACKAGE = "com.checkbox.minershminer";
const STORAGE_NAME = "iom_autoclicker_profiles_v21";
const DENSITY = context.getResources().getDisplayMetrics().density;
const SCREEN_W = device.width || 1440;
const SCREEN_H = device.height || 3120;

const COORDS = {
    tabBombs:            { x: 1291, y: 2595 },
    tabItems:            { x: 1291, y: 2792 },
    fireModeToggle:      { x: 1074, y: 2670 },
    actionButton:        { x: 1035, y: 2802 },
    mineCenter:          { x: 720,  y: 1280 },
    bombOfPlenty:        { x: 497,  y: 2502 },
    transmuterBomb:      { x: 1106, y: 2514 },
    gemBomb:             { x: 193,  y: 2333 },
    cherryBomb:          { x: 345,  y: 2333 },
    batteryBomb:         { x: 497,  y: 2333 },
    d20Bomb:             { x: 649,  y: 2333 },
    infinityBomb:        { x: 954,  y: 2505 },
    chargeMagnet:        { x: 800,  y: 2365 },
    shopButton:          { x: 1209, y: 2964 },
    shopCloseX:          { x: 892,  y: 2964 },
    lootbugSpot:         { x: 1075, y: 1510 },
    lootbugBuyChecked:   { x: 621,  y: 1410 },
    lootbugCloseBotX:    { x: 719,  y: 2944 },
    lootbugCloseTopX:    { x: 1237, y: 693  },
    eventButton:         { x: 1340, y: 1905 },
    eventCloseX:         { x: 892,  y: 2964 },
    eventTabFight:       { x: 144,  y: 2770 },
    eventSeasonalToggle: { x: 1220, y: 647  }
};

const DEFAULT_SETTINGS = {
    cherryTarget: "BATTERY",
    comboRepeats: 5,
    magnetClicks: 3,
    shotsPerBomb: 1,
    chargeStartGem: true,
    chargeStartInfinity: true,
    chargeUseD20: true,
    chargeEndGem: true,
    chargeEndInfinity: true,
    chargeFireHoldEnabled: false,
    chargeFireHoldMs: 1800,
    floorRespawnDelay: 400,
    farmSwitchDelayMs: 40,
    farmTapHoldMs: 32,
    clickDelay: 110,
    farmFinishOresEnabled: true,
    farmFinishMode: "HOLD",
    farmFinishHoldMs: 200,
    farmFinishFixedTaps: 6,
    farmFinishTapDelayMs: 45,
    holdTarget: "MINE",
    holdCustomX: 720,
    holdCustomY: 1280,
    holdMethod: "HOLD",
    holdDurationMs: 2500,
    holdGapMs: 80,
    autoFarmMinutes: 15,
    autoChargeCycles: 1,
    autoFreebiesEnabled: true,
    freebieCheckIntervalSec: 15,
    autoLootbugEnabled: true,
    lootbugCheckIntervalSec: 20,
    lootbugBuyChecked: true,
    lootbugBuyRetries: 3,
    humanizeEnabled: true,
    humanizeVariancePct: 25,
    tapHoldMs: 65,
    tapJitterPx: 4,
    oledCurtainEnabled: true,
    oledCurtainOpacity: 95,
    hudDimEnabled: true,
    hudDimOpacity: 30,
    dimScreenEnabled: true,
    autoCollapseOnStart: true,
    safetyCheckEnabled: true,
    watchdogEnabled: true,
    watchdogMaxRetries: 4,
    batteryGuardEnabled: true,
    batteryMinPercent: 15,
    sleepTimerMinutes: 0,
    sleepAction: "PAUSE",
    sleepTargetProfileId: "",
    eventCollectOres: true,
    eventOreSwipeMode: false,
    eventOreHoldMs: 100,
    eventAutoCollapseSeasonal: true,
    eventLoopDelayMs: 250,
    eventHybridBombMinutes: 0
};

const DEFAULT_LIFETIME = {
    totalMs: 0, farmThrows: 0, farmFinished: 0, chargeCycles: 0,
    lootbugs: 0, freebies: 0, eventOres: 0, holdCycles: 0
};

module.exports = {
    APP_VERSION: APP_VERSION,
    GAME_PACKAGE: GAME_PACKAGE,
    STORAGE_NAME: STORAGE_NAME,
    DENSITY: DENSITY,
    SCREEN_W: SCREEN_W,
    SCREEN_H: SCREEN_H,
    COORDS: COORDS,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    DEFAULT_LIFETIME: DEFAULT_LIFETIME
};
