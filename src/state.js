// Общее изменяемое состояние выполнения

const state = {
    isPaused: true,
    isDrawerOpen: true,
    isHudMinimized: false,
    isMenuOpen: false,
    isCalibrating: false,
    hudStyle: "SIDE",
    statsTab: 0,
    hudBrightUntilMs: 0,
    isHudCurrentlyDim: false,
    currentMode: "AUTO",
    autoPhase: "FARM",
    autoFarmElapsedMs: 0,
    autoChargeDone: 0,
    eventHybridPhase: "EVENT",
    eventElapsedMs: 0,
    eventChargeDone: 0,
    lastEventVerifiedMs: 0,
    sleepElapsedMs: 0,
    watchdogMissCount: 0,
    lastFreebieCheck: 0,
    lastLootbugCheck: 0,
    lastFireSyncCheck: 0,
    lastSeasonalToggleMs: 0,
    lastLifetimeSaveMs: Date.now(),
    fireSyncGeneration: 0,
    justResumedAt: 0,
    insideItemsTab: false,
    debugOverlayEnabled: false,
    debugDryRun: false,
    hasOwnerPlugin: false,
    stats: {
        activeMs: 0, farmThrows: 0, farmFinished: 0, chargeCycles: 0,
        lootbugs: 0, freebies: 0, eventOres: 0, holdCycles: 0
    }
};

module.exports = state;