// авто бомбы v 3.1.0 (Idle Obelisk Miner — точка входа)
auto.waitFor();

if (!requestScreenCapture(false)) {
    toast("Нет разрешения на захват экрана! Выход.");
    exit();
}

const C = require("./src/constants.js");
const state = require("./src/state.js");
const StorageMod = require("./src/storage.js");
const Storage = StorageMod.Storage;
const config = StorageMod.config;
const lifetimeStats = StorageMod.lifetimeStats;
const Device = require("./src/device.js");

state.currentMode = Storage.getActiveProfile().mode || "AUTO";
state.hudStyle = Storage.getHudStyle();

const Screen = require("./src/screen.js");
const DebugOverlay = require("./src/debug.js");
const Hud = require("./src/hud.js");
const Vision = require("./src/vision.js");
const Engine = require("./src/engine.js");
const Runners = require("./src/runners.js");
const Calibration = require("./src/calibration.js");
const Menus = require("./src/menus.js");

Engine.setFireModeHandler(Runners.ensureFireMode);

// ============================================================================
// ЗАГРУЗКА ПРИВАТНОГО ПЛАГИНА (auto_bombs/private/owner.js)
// ============================================================================

function tryLoadOwnerPlugin() {
    try {
        let baseDir = "";
        try { baseDir = engines.myEngine().cwd(); } catch (e) {}
        if (!baseDir) baseDir = files.cwd();

        let pluginPath = files.path("./private/owner.js");
        if (!files.exists(pluginPath)) {
            pluginPath = files.join(baseDir, "private", "owner.js");
        }
        if (!files.exists(pluginPath)) {
            console.log("Owner plugin not found:", pluginPath);
            return null;
        }
        let mod = require("./private/owner.js");
        if (!mod) return null;

        let ctx = {
            C: C,
            state: state,
            Storage: Storage,
            config: config,
            lifetimeStats: lifetimeStats,
            Device: Device,
            Screen: Screen,
            DebugOverlay: DebugOverlay,
            Hud: Hud,
            Vision: Vision,
            Engine: Engine,
            Runners: Runners,
            Calibration: Calibration,
            Menus: Menus
        };
        if (typeof mod.init === "function") mod.init(ctx);
        if (typeof mod.onExit === "function") Engine.setOwnerHooks({ onExit: mod.onExit });
        state.hasOwnerPlugin = true;
        return mod;
    } catch (e) {
        console.error("Owner plugin error:", e);
        toast("⚠ Ошибка owner.js: " + e);
        return null;
    }
}

tryLoadOwnerPlugin();

// ============================================================================
// ПРИВЯЗКА КНОПОК HUD И ГОРЯЧЕЙ КЛАВИШИ
// ============================================================================

function quickCurtainToggle() {
    Hud.wake();
    config.oledCurtainEnabled = !config.oledCurtainEnabled;
    Storage.syncActiveConfig();
    Hud.updateCurtainBtn();
    Screen.syncCurtain();
    toast(config.oledCurtainEnabled ? "OLED-шторка ВКЛ" : "OLED-шторка ВЫКЛ");
}

function quickModeCycle() {
    const order = ["FARM", "CHARGE", "AUTO", "EVENT", "HOLD"];
    let next = order[(order.indexOf(state.currentMode) + 1) % order.length];
    Engine.switchMode(next, true);
}

function quickDrawerToggle() {
    Hud.wake();
    Hud.setDrawerOpen(!state.isDrawerOpen);
}

function quickStyleSwitch() {
    Hud.wake();
    let next = (state.hudStyle === "SIDE") ? "TOP" : "SIDE";
    Hud.setHudStyle(next);
    toast(next === "SIDE" ? "Панель: Боковая плитка" : "Панель: Верхняя с вырезом");
}

function cycleStatsTab() {
    Hud.wake();
    state.statsTab = (state.statsTab + 1) % 3;
    Hud.updateTelemetry();
}

Hud.win.sBtnToggle.click(() => Engine.toggleRun());
Hud.win.sBtnMode.click(quickModeCycle);
Hud.win.sBtnCurtain.click(quickCurtainToggle);
Hud.win.sBtnDrawer.click(quickDrawerToggle);
Hud.win.sBtnDrawer.longClick(() => { quickStyleSwitch(); return true; });
Hud.win.sBtnStyle.click(quickStyleSwitch);
Hud.win.sBtnMin.click(() => { Hud.wake(); Hud.setMinimized(true); });
Hud.win.sBtnProfiles.click(Menus.openProfiles);
Hud.win.sBtnSettings.click(Menus.openRoot);
Hud.win.sBtnExit.click(Menus.openExitConfirm);
Hud.win.sTxtStats.click(cycleStatsTab);

Hud.win.mBtnToggle.click(() => Engine.toggleRun());
Hud.win.mBtnExpand.click(() => { Hud.wake(); Hud.setMinimized(false); });

Hud.win.tBtnToggle.click(() => Engine.toggleRun());
Hud.win.tBtnMode.click(quickModeCycle);
Hud.win.tBtnCurtain.click(quickCurtainToggle);
Hud.win.tBtnDrawer.click(quickDrawerToggle);
Hud.win.tBtnDrawer.longClick(() => { quickStyleSwitch(); return true; });
Hud.win.tBtnMin.click(() => { Hud.wake(); Hud.setMinimized(true); });
Hud.win.tBtnMin.longClick(() => { quickStyleSwitch(); return true; });
Hud.win.tBtnProfiles.click(Menus.openProfiles);
Hud.win.tBtnSettings.click(Menus.openRoot);
Hud.win.tBtnExit.click(Menus.openExitConfirm);
Hud.win.tTxtStats.click(cycleStatsTab);

try {
    events.observeKey();
    events.onKeyDown("volume_down", () => Engine.exitApp());
} catch (e) {
    console.warn("observeKey unavailable:", e);
}

Hud.updateCurtainBtn();
Hud.updateModeBtn();
Engine.setPaused(true);
toast("авто бомбы " + C.APP_VERSION + " | " + Device.getWidth() + "×" + Device.getHeight() +
    (state.hasOwnerPlugin ? " [★]" : "") + " (пауза)");

// ============================================================================
// ПОТОК ТЕЛЕМЕТРИИ, ЗАТЕМНЕНИЯ ПАНЕЛИ, СНА, ИГРЫ И БАТАРЕИ (1 раз/сек)
// ============================================================================

threads.start(function() {
    let lastTick = Date.now();
    while (true) {
        try {
            sleep(1000);
            let now = Date.now(), delta = now - lastTick;
            lastTick = now;
            if (state.isPaused || state.isCalibrating) continue;

            Engine.isGameForeground(true, true);
            if (state.isPaused || state.isCalibrating) continue;

            Hud.syncDim();

            state.stats.activeMs += delta;
            lifetimeStats.totalMs += delta;

            if (state.currentMode === "AUTO" && state.autoPhase === "FARM") state.autoFarmElapsedMs += delta;
            if (state.currentMode === "EVENT" && state.eventHybridPhase === "EVENT" && config.eventHybridBombMinutes > 0) {
                state.eventElapsedMs += delta;
            }

            if (config.sleepTimerMinutes > 0 && (state.sleepElapsedMs += delta) >= config.sleepTimerMinutes * 60000) {
                state.sleepElapsedMs = 0;
                try { device.vibrate(400); } catch (e) {}

                if (config.sleepAction === "EXIT") {
                    toast("🌙 Таймер сна: выход из скрипта!");
                    Engine.exitApp();
                    return;
                } else if (config.sleepAction === "PROFILE") {
                    let targetProf = Storage.findProfile(config.sleepTargetProfileId);
                    if (targetProf) {
                        Storage.setActiveProfile(targetProf);
                        Hud.updateCurtainBtn();
                        Screen.dim();
                        Engine.switchMode(targetProf.mode || "AUTO", true);
                        toast("🌙 Таймер сна → профиль «" + targetProf.name + "»");
                        continue;
                    } else {
                        Engine.setPaused(true);
                        toast("🌙 Профиль для перехода не найден — пауза!");
                        continue;
                    }
                } else {
                    Engine.setPaused(true);
                    toast("🌙 Таймер сна: фарм завершён!");
                    continue;
                }
            }

            if (Engine.isBatteryLow()) {
                Engine.setPaused(true);
                try { device.vibrate(400); } catch (e) {}
                toast("🔋 Battery Guard: заряд ≤ " + config.batteryMinPercent + "% — пауза!");
                continue;
            }

            if (now - state.lastLifetimeSaveMs >= 30000) {
                Storage.saveLifetime();
                state.lastLifetimeSaveMs = now;
            }
            Hud.updateTelemetry();
        } catch (e) {
            console.error(e);
        }
    }
});

// ============================================================================
// ГЛАВНЫЙ РАБОЧИЙ ПОТОК
// ============================================================================

threads.start(function() {
    while (true) {
        try {
            if (state.isPaused || state.isCalibrating) { sleep(200); continue; }
            if (!Engine.isGameForeground(true, true)) { sleep(300); continue; }

            if (state.currentMode === "EVENT") {
                if (state.eventHybridPhase === "EVENT") {
                    Runners.runEventStep();
                    if (config.eventHybridBombMinutes > 0 && !state.isPaused && !state.debugDryRun &&
                        state.eventElapsedMs >= config.eventHybridBombMinutes * 60000) {
                        state.eventHybridPhase = "CHARGE";
                        state.eventChargeDone = 0;
                        state.lastFireSyncCheck = 0;
                        toast("💣 Выход из Ивента для сброса бомб");
                        Runners.exitEvent();
                        Runners.runUnifiedCheck(null, config.autoLootbugEnabled, false, false, true);
                        Hud.updateTelemetry();
                    }
                } else {
                    Runners.runChargeCycle();
                    if (!state.isPaused && !state.debugDryRun && ++state.eventChargeDone >= config.autoChargeCycles) {
                        state.eventHybridPhase = "EVENT";
                        state.eventElapsedMs = 0;
                        state.eventChargeDone = 0;
                        Runners.runUnifiedCheck(null, config.autoLootbugEnabled, false, false, false);
                        toast("🎄 Возврат в Ивент");
                    }
                    Hud.updateTelemetry();
                }
                continue;
            }

            if (state.currentMode === "HOLD") {
                Runners.runHoldStep();
            } else if (state.currentMode === "FARM") {
                Runners.runFarmStep();
            } else if (state.currentMode === "CHARGE") {
                Runners.runChargeCycle();
            } else {
                if (state.autoPhase === "FARM") {
                    Runners.runFarmStep();
                    if (!state.isPaused && !state.debugDryRun &&
                        state.autoFarmElapsedMs >= Math.max(1, config.autoFarmMinutes) * 60000) {
                        state.autoPhase = "CHARGE";
                        state.autoChargeDone = 0;
                        state.lastFireSyncCheck = 0;
                        toast("🔄 Авто-сброс бомб");
                        Hud.updateTelemetry();
                    }
                } else {
                    Runners.runChargeCycle();
                    if (!state.isPaused && !state.debugDryRun && ++state.autoChargeDone >= config.autoChargeCycles) {
                        state.autoPhase = "FARM";
                        state.autoFarmElapsedMs = 0;
                        state.autoChargeDone = 0;
                        state.lastFireSyncCheck = 0;
                        Runners.ensureFireMode(config.farmFireMode || "SLOW", false);
                        toast("💣 Возврат к Фарму");
                    }
                    Hud.updateTelemetry();
                }
            }
        } catch (e) {
            console.error(e);
            toast("⚠ Восстановление цикла: " + e);
            sleep(500);
        }
    }
});

setInterval(() => {}, 1000);