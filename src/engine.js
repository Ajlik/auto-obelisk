// Движок состояния: пауза, кэш активного окна, батарея, переключение режимов и шина событий (Engine)

const C = require("./constants.js");
const state = require("./state.js");
const StorageMod = require("./storage.js");
const Storage = StorageMod.Storage;
const config = StorageMod.config;
const Screen = require("./screen.js");
const Hud = require("./hud.js");

const Engine = (function() {
    let lastFgPkg = "";
    let lastFgCheckAt = 0;
    let fireModeHandler = null;
    let ownerHooks = null;
    let listeners = {};

    function on(eventName, fn) {
        if (!eventName || typeof fn !== "function") return;
        if (!listeners[eventName]) listeners[eventName] = [];
        listeners[eventName].push(fn);
    }

    function emit(eventName, a, b, c) {
        let arr = listeners[eventName];
        if (!arr || !arr.length) return;
        for (let i = 0; i < arr.length; i++) {
            try {
                arr[i](a, b, c);
            } catch (e) {
                console.error("Event listener error [" + eventName + "]:", e);
            }
        }
    }

    return {
        on: on,
        emit: emit,
        setFireModeHandler: function(fn) {
            fireModeHandler = fn;
        },
        setOwnerHooks: function(hooks) {
            ownerHooks = hooks || null;
        },
        resetFgCache: function() {
            lastFgCheckAt = 0;
            lastFgPkg = "";
        },
        isGameForeground: function(autoPause, forceFresh) {
            if (!config.safetyCheckEnabled) return true;
            let now = Date.now();
            if (!forceFresh && (now - lastFgCheckAt < 450) && lastFgPkg === C.GAME_PACKAGE) {
                return true;
            }
            let pkg = currentPackage();
            lastFgCheckAt = now;
            lastFgPkg = pkg;
            if (pkg === C.GAME_PACKAGE) return true;
            if (pkg === context.getPackageName()) {
                sleep(250);
                pkg = currentPackage();
                lastFgCheckAt = Date.now();
                lastFgPkg = pkg;
                if (pkg === C.GAME_PACKAGE) return true;
            }
            if (autoPause && !state.isPaused) {
                Engine.setPaused(true);
                emit("log", "WARN", "Игра не активна — автопауза");
                toast("Игра не активна — автопауза");
            }
            return false;
        },
        isBatteryLow: function() {
            if (!config.batteryGuardEnabled) return false;
            try {
                return !device.isCharging() && device.getBattery() > 0 && device.getBattery() <= config.batteryMinPercent;
            } catch (e) { return false; }
        },
        setPaused: function(paused) {
            let changed = (state.isPaused !== paused);
            state.isPaused = paused;
            if (paused) {
                Storage.saveLifetime();
                Screen.restore();
                Hud.wake();
            } else {
                Engine.resetFgCache();
                state.justResumedAt = Date.now();
                state.lastEventVerifiedMs = 0;
                state.hudBrightUntilMs = Date.now() + 2500;
                Screen.dim();
            }
            Hud.setPausedUI(paused);
            if (config.autoCollapseOnStart) Hud.setDrawerOpen(paused);
            Hud.syncDim();
            Hud.updateTelemetry();
            if (changed) emit("log", "INFO", paused ? "Пауза" : ("Запуск (" + state.currentMode + ")"));
        },
        toggleRun: function() {
            if (state.isCalibrating) return toast("Сначала завершите калибровку");
            Hud.wake();
            if (state.isPaused) {
                if (!Engine.isGameForeground(false, true)) return toast("Откройте Idle Obelisk Miner!");
                if (Engine.isBatteryLow()) return toast("🔋 Заряд ≤ " + config.batteryMinPercent + "%! Подключите зарядку.");
                state.lastFireSyncCheck = 0;
                state.watchdogMissCount = 0;
                Engine.setPaused(false);
                toast(state.debugDryRun ? "Запуск (ТЕСТ БЕЗ КЛИКОВ)" : "Запуск");
            } else {
                Engine.setPaused(true);
                toast("Пауза");
            }
        },
        switchMode: function(newMode, syncFire) {
            Hud.wake();
            state.currentMode = newMode;
            state.autoPhase = "FARM";
            state.autoFarmElapsedMs = 0;
            state.autoChargeDone = 0;
            state.eventHybridPhase = "EVENT";
            state.eventElapsedMs = 0;
            state.eventChargeDone = 0;
            state.lastEventVerifiedMs = 0;
            state.watchdogMissCount = 0;
            state.lastFireSyncCheck = 0;
            Hud.updateModeBtn();
            emit("log", "INFO", "Смена режима → " + newMode);

            if (syncFire && !state.debugDryRun) {
                let gen = ++state.fireSyncGeneration;
                threads.start(function() {
                    try {
                        if (gen !== state.fireSyncGeneration || !Engine.isGameForeground(false, true)) return;
                        if (newMode === "EVENT") return toast("Режим: 🎄 Ивент");
                        if (newMode === "HOLD") return toast("Режим: ✋ Удержание");
                        let wanted = (newMode === "CHARGE") ? "ALL" : (config.farmFireMode || "SLOW");
                        if (fireModeHandler && fireModeHandler(wanted, true)) {
                            toast("Режим: " + newMode + " (Fire " + wanted + ")");
                        }
                    } catch (e) {
                        console.error(e);
                    }
                });
            }
        },
        exitApp: function() {
            emit("log", "INFO", "Выход из скрипта");
            try {
                if (ownerHooks && typeof ownerHooks.onExit === "function") ownerHooks.onExit();
            } catch (e) {}
            Storage.saveLifetime();
            Screen.close();
            Hud.close();
            exit();
        }
    };
})();

module.exports = Engine;