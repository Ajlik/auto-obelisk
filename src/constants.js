// Константы, эталонные координаты (Pixel 7 Pro 1440x3120) с якорями и настройки

const APP_VERSION = "v 3.1.1";
const GAME_PACKAGE = "com.checkbox.minershminer";
const STORAGE_NAME = "iom_autoclicker_profiles_v21";
const DEVICE_CAL_STORAGE = "iom_device_cal_v30";
const DENSITY = context.getResources().getDisplayMetrics().density;
const SCREEN_W = device.width || 1440;
const SCREEN_H = device.height || 3120;

const BASE_W = 1440;
const BASE_H = 3120;

const BASE_COORDS = {
    tabBombs:            { x: 1291, y: 2595, anchor: "BOTTOM" },
    tabItems:            { x: 1291, y: 2792, anchor: "BOTTOM" },
    fireModeToggle:      { x: 1074, y: 2670, anchor: "BOTTOM" },
    actionButton:        { x: 1035, y: 2802, anchor: "BOTTOM" },
    mineCenter:          { x: 720,  y: 1280, anchor: "CENTER" },
    gemBomb:             { x: 193,  y: 2333, anchor: "BOTTOM" },
    cherryBomb:          { x: 345,  y: 2333, anchor: "BOTTOM" },
    batteryBomb:         { x: 497,  y: 2333, anchor: "BOTTOM" },
    d20Bomb:             { x: 649,  y: 2333, anchor: "BOTTOM" },
    veinmorpherBomb:     { x: 801,  y: 2333, anchor: "BOTTOM" },
    normalBomb:          { x: 193,  y: 2505, anchor: "BOTTOM" },
    chainBomb:           { x: 345,  y: 2505, anchor: "BOTTOM" },
    bombOfPlenty:        { x: 497,  y: 2502, anchor: "BOTTOM" },
    expBomb:             { x: 649,  y: 2505, anchor: "BOTTOM" },
    megaBomb:            { x: 801,  y: 2505, anchor: "BOTTOM" },
    infinityBomb:        { x: 954,  y: 2505, anchor: "BOTTOM" },
    transmuterBomb:      { x: 1106, y: 2514, anchor: "BOTTOM" },
    chargeMagnet:        { x: 800,  y: 2365, anchor: "BOTTOM" },
    shopButton:          { x: 1209, y: 2964, anchor: "BOTTOM" },
    shopCloseX:          { x: 892,  y: 2964, anchor: "BOTTOM" },
    lootbugSpot:         { x: 1075, y: 1510, anchor: "CENTER" },
    lootbugBuyChecked:   { x: 621,  y: 1410, anchor: "CENTER" },
    lootbugCloseBotX:    { x: 719,  y: 2944, anchor: "BOTTOM" },
    lootbugCloseTopX:    { x: 1237, y: 693,  anchor: "CENTER" },
    eventButton:         { x: 1340, y: 1905, anchor: "BOTTOM" },
    eventCloseX:         { x: 892,  y: 2964, anchor: "BOTTOM" },
    eventTabFight:       { x: 144,  y: 2770, anchor: "BOTTOM" },
    eventSeasonalToggle: { x: 1220, y: 647,  anchor: "TOP"    }
};

const COORDS = {};
for (let k in BASE_COORDS) {
    COORDS[k] = { x: BASE_COORDS[k].x, y: BASE_COORDS[k].y };
}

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
    farmBombMode: "COMBO_TP",
    farmCustomBombs: ["bombOfPlenty"],
    farmShotsPerBomb: 1,
    farmFireMode: "SLOW",
    clickDelay: 110,
    farmFinishOresEnabled: true,
    farmFinishMode: "HOLD",
    farmFinishHoldMs: 200,
    farmFinishFixedTaps: 6,
    farmFinishTapDelayMs: 45,
    holdTarget: "MINE",
    holdCustomX: Math.round(SCREEN_W / 2),
    holdCustomY: Math.round(SCREEN_H * 0.41),
    holdMethod: "HOLD",
    holdDurationMs: 2500,
    holdGapMs: 80,
    holdWiggleEnabled: false,
    holdWiggleRadiusPx: 14,
    autoFarmMinutes: 15,
    autoChargeCycles: 1,
    autoFreebiesEnabled: true,
    freebieCheckIntervalSec: 220,
    freebieRetryIntervalSec: 30,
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
    noticesInboxEnabled: true,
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
    DEVICE_CAL_STORAGE: DEVICE_CAL_STORAGE,
    DENSITY: DENSITY,
    SCREEN_W: SCREEN_W,
    SCREEN_H: SCREEN_H,
    BASE_W: BASE_W,
    BASE_H: BASE_H,
    BASE_COORDS: BASE_COORDS,
    COORDS: COORDS,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    DEFAULT_LIFETIME: DEFAULT_LIFETIME
};