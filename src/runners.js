// Игровая логика и циклы действий (Runners)

const C = require("./constants.js");
const state = require("./state.js");
const StorageMod = require("./storage.js");
const config = StorageMod.config;
const lifetimeStats = StorageMod.lifetimeStats;
const createHumanizer = require("./utils.js").createHumanizer;
const Screen = require("./screen.js");
const DebugOverlay = require("./debug.js");
const Vision = require("./vision.js");
const Engine = require("./engine.js");

const Runners = (function() {
    const COORDS = C.COORDS;
    const h = createHumanizer(config);

    function tapPoint(x, y, holdOverrideMs, label, ignorePause, jitter) {
        if (!ignorePause && state.isPaused) return false;
        if (!Engine.isGameForeground(!ignorePause, false)) return false;
        let rx = h.coord(x, jitter);
        let ry = h.coord(y, jitter);
        if (state.debugDryRun) {
            DebugOverlay.recordClick(rx, ry, label || "", true);
            return true;
        }
        DebugOverlay.recordClick(rx, ry, label || "", false);
        let hold = (holdOverrideMs !== undefined && holdOverrideMs !== null) ? holdOverrideMs : config.tapHoldMs;
        if (hold > 0) {
            press(rx, ry, h.ms(hold, 18));
        } else {
            click(rx, ry);
        }
        return true;
    }

    function safeClick(pt, ignorePause, label, holdOverrideMs) {
        return tapPoint(pt.x, pt.y, holdOverrideMs, label, ignorePause, config.tapJitterPx);
    }

    function rawPress(x, y, ms, label, jitter) {
        let rx = h.coord(x, jitter);
        let ry = h.coord(y, jitter);
        if (state.debugDryRun) {
            DebugOverlay.recordClick(rx, ry, label || "Удерж.", true);
            return true;
        }
        DebugOverlay.recordClick(rx, ry, label || "Удерж.", false);
        press(rx, ry, h.ms(ms, 40));
        return true;
    }

    function rawSwipe(x1, y1, x2, y2, ms, label) {
        if (state.debugDryRun) {
            DebugOverlay.recordClick(x1, y1, label || "Свайп", true);
            return true;
        }
        DebugOverlay.recordClick(x1, y1, label || "Свайп", false);
        swipe(x1 + random(-5, 5), y1 + random(-5, 5), x2 + random(-5, 5), y2 + random(-5, 5), h.ms(ms, 120));
        return true;
    }

    function handleLootbugInside(rawCapture, curImg) {
        if (!Vision.isLootbugOpen(curImg)) return curImg;
        if (state.debugDryRun) return curImg;

        let bought = false;
        if (config.lootbugBuyChecked) {
            let tries = Math.max(1, config.lootbugBuyRetries || 3);
            for (let t = 0; t < tries && !state.isPaused; t++) {
                if (!Vision.isLootbugOpen(curImg) || !Vision.isBuyCheckedActive(curImg)) break;
                safeClick(COORDS.lootbugBuyChecked, false, "BuyChecked");
                sleep(h.ms(360, 260));
                curImg = rawCapture();
                if (!curImg) break;
                if (!Vision.isLootbugOpen(curImg) || !Vision.isBuyCheckedActive(curImg)) {
                    bought = true;
                    break;
                }
            }
        }

        for (let c = 0; c < 2 && Vision.isLootbugOpen(curImg) && !state.isPaused; c++) {
            safeClick(COORDS.lootbugCloseBotX, false, "Закр.Жука");
            sleep(h.ms(280, 200));
            curImg = rawCapture();
        }

        if (!Vision.isLootbugOpen(curImg)) {
            state.stats.lootbugs++;
            lifetimeStats.lootbugs++;
            toast(bought ? "🪲 Жук куплен и закрыт!" : "🪲 Жук обработан!");
        } else {
            toast("🪲 Жук: окно не закрылось");
        }
        return curImg;
    }

    function handleFreebiesInside(rawCapture, curImg) {
        if (!Vision.hasFreebieBadge(curImg) || state.debugDryRun) return curImg;

        if (!Vision.isShopOpen(curImg)) {
            toast("🎁 Найден Freebie! Открываю магазин...");
            if (!safeClick(COORDS.shopButton, false, "Магазин")) return curImg;
            sleep(h.ms(500, 350));
            curImg = rawCapture();
        }

        let claimPos = Vision.findClaimButton(curImg);
        for (let i = 0; i < 4 && !claimPos && !state.isPaused; i++) {
            if (!Engine.isGameForeground(true, true)) return curImg;
            rawSwipe(720, 2000, 720, 850, 320, "Скролл вниз");
            sleep(h.ms(380, 260));
            claimPos = Vision.findClaimButton(rawCapture());
        }
        for (let i = 0; i < 6 && !claimPos && !state.isPaused; i++) {
            if (!Engine.isGameForeground(true, true)) return curImg;
            rawSwipe(720, 900, 720, 2100, 320, "Скролл вверх");
            sleep(h.ms(380, 260));
            claimPos = Vision.findClaimButton(rawCapture());
        }

        if (claimPos && !state.isPaused) {
            if (safeClick(claimPos, false, "Claim!")) {
                sleep(h.ms(480, 340));
                state.stats.freebies++;
                lifetimeStats.freebies++;
                state.lastFireSyncCheck = 0;
                toast("🎁 Freebie Pack забран!");
            }
        }

        curImg = rawCapture();
        for (let c = 0; c < 2 && Vision.isShopOpen(curImg) && !state.isPaused; c++) {
            safeClick(COORDS.shopCloseX, false, "Закр.Маг");
            sleep(h.ms(380, 260));
            curImg = rawCapture();
        }
        return curImg;
    }

    function runUnifiedCheck(wantedFireMode, doLootbug, doFreebie, ignorePause, allowWatchdog) {
        if (!ignorePause && state.isPaused) return true;
        if (!Engine.isGameForeground(!ignorePause, true)) return false;

        if (doLootbug) {
            state.lastLootbugCheck = Date.now();
            tapPoint(COORDS.lootbugSpot.x, COORDS.lootbugSpot.y, config.tapHoldMs, "Поиск жука", ignorePause, 8);
            if (!state.debugDryRun) sleep(h.ms(300, 220));
        }

        return Screen.withCurtainHidden(function(rawCapture) {
            let img = rawCapture();
            Vision.updateDebugFromImage(img);
            if (!img) {
                state.lastFireSyncCheck = Date.now() - 4000;
                return false;
            }

            if (Vision.isLootbugOpen(img)) {
                img = handleLootbugInside(rawCapture, img);
                state.watchdogMissCount = 0;
            }

            if (allowWatchdog !== false && config.watchdogEnabled && !state.debugDryRun) {
                if (!Vision.isBombTabOpen(img)) {
                    if (Vision.isEventOpen(img))      { safeClick(COORDS.eventCloseX, ignorePause, "Закр.Ивент"); sleep(400); }
                    else if (Vision.isShopOpen(img))  { safeClick(COORDS.shopCloseX, ignorePause, "Закр.Маг");    sleep(420); }
                    else {
                        let xBtn = Vision.findAnyCloseX(img);
                        if (xBtn) {
                            toast("🛡 Watchdog: закрываю окно");
                            safeClick(xBtn, ignorePause, "Закр.Х");
                            sleep(420);
                        } else {
                            safeClick(COORDS.tabBombs, ignorePause, "TabBombs");
                            sleep(350);
                        }
                    }
                    img = rawCapture();
                    if (!Vision.isBombTabOpen(img)) {
                        if (++state.watchdogMissCount >= config.watchdogMaxRetries) {
                            Engine.setPaused(true);
                            try { device.vibrate(350); } catch (e) {}
                            toast("🛡 Watchdog: экран бомб не найден — автопауза!");
                        }
                        Vision.updateDebugFromImage(img);
                        return false;
                    }
                }
                state.watchdogMissCount = 0;
            }

            if (wantedFireMode && !state.debugDryRun) {
                if (!Vision.isBombTabOpen(img)) {
                    safeClick(COORDS.tabBombs, ignorePause, "TabBombs");
                    sleep(250);
                    img = rawCapture();
                }
                let okFire = false;
                for (let i = 0; i < 4; i++) {
                    if (Vision.detectFireMode(img) === wantedFireMode) {
                        okFire = true;
                        break;
                    }
                    if (!safeClick(COORDS.fireModeToggle, ignorePause, "FireToggle")) break;
                    sleep(180);
                    img = rawCapture();
                    if (!img) break;
                }
                state.lastFireSyncCheck = okFire ? Date.now() : (Date.now() - 4000);
            } else {
                state.lastFireSyncCheck = Date.now();
            }

            if (doFreebie) {
                state.lastFreebieCheck = Date.now();
                img = handleFreebiesInside(rawCapture, img);
            }

            Vision.updateDebugFromImage(img);
            return true;
        });
    }

    function ensureFireMode(targetMode, ignorePause) {
        return runUnifiedCheck(targetMode, false, false, ignorePause, true);
    }

    function isChargeActive() {
        return state.currentMode === "CHARGE" ||
               (state.currentMode === "AUTO" && state.autoPhase === "CHARGE") ||
               (state.currentMode === "EVENT" && state.eventHybridPhase === "CHARGE");
    }

    function fireBomb(coord, times, label) {
        if (state.isPaused || !isChargeActive()) return false;
        if (!safeClick(coord, false, label)) return false;
        sleep(h.ms(config.clickDelay, 20));
        if (config.chargeFireHoldEnabled) {
            if (state.isPaused || !isChargeActive()) return false;
            if (!Engine.isGameForeground(true, false)) return false;
            rawPress(COORDS.actionButton.x, COORDS.actionButton.y, config.chargeFireHoldMs, "Заж.Огня", config.tapJitterPx);
            sleep(h.ms(config.clickDelay, 20));
            return true;
        }
        for (let i = 0; i < times; i++) {
            if (state.isPaused || !isChargeActive()) return false;
            if (!safeClick(COORDS.actionButton, false, "Выстрел")) return false;
            sleep(h.ms(config.clickDelay, 20));
        }
        return true;
    }

    function finishOres() {
        if (!config.farmFinishOresEnabled || state.isPaused) return;
        if (config.farmFinishMode === "HOLD") {
            if (!Engine.isGameForeground(true, false)) return;
            rawPress(COORDS.mineCenter.x, COORDS.mineCenter.y, config.farmFinishHoldMs, "Кирка (удерж.)", 22);
            state.stats.farmFinished++;
            lifetimeStats.farmFinished++;
            return;
        }
        let taps = Math.max(1, config.farmFinishFixedTaps);
        for (let k = 0; k < taps && !state.isPaused; k++) {
            if (!tapPoint(COORDS.mineCenter.x, COORDS.mineCenter.y, config.farmTapHoldMs, "Кирка", false, 22)) return;
            if (config.farmFinishTapDelayMs > 0) sleep(h.ms(config.farmFinishTapDelayMs, 0));
        }
        state.stats.farmFinished++;
        lifetimeStats.farmFinished++;
    }

    function runFarmStep() {
        if (state.justResumedAt && (Date.now() - state.justResumedAt < 180)) {
            sleep(180);
        }
        state.justResumedAt = 0;
        if (!Engine.isGameForeground(true, true)) return;

        let now = Date.now();
        let needSync = (now - state.lastFireSyncCheck >= 8000);
        let needLootbug = config.autoLootbugEnabled && (now - state.lastLootbugCheck >= config.lootbugCheckIntervalSec * 1000);
        let needFreebie = config.autoFreebiesEnabled && (now - state.lastFreebieCheck >= config.freebieCheckIntervalSec * 1000);

        if (needSync || needLootbug || needFreebie) {
            if (!runUnifiedCheck("SLOW", needLootbug, needFreebie, false, true)) return;
        }
        if (state.isPaused) return;

        if (state.debugDryRun) {
            tapPoint(COORDS.transmuterBomb.x, COORDS.transmuterBomb.y, config.farmTapHoldMs, "Transmuter");
            sleep(140);
            tapPoint(COORDS.bombOfPlenty.x, COORDS.bombOfPlenty.y, config.farmTapHoldMs, "Plenty");
            sleep(400);
            return;
        }

        let d = Math.max(0, config.farmSwitchDelayMs);
        let fastHold = config.farmTapHoldMs;
        if (!safeClick(COORDS.transmuterBomb, false, "Transmuter", fastHold)) return;
        if (d > 0) sleep(h.ms(d, 0));
        if (state.isPaused || !safeClick(COORDS.actionButton, false, "FIRE", fastHold)) return;
        if (d > 0) sleep(h.ms(d, 0));
        if (state.isPaused || !safeClick(COORDS.bombOfPlenty, false, "Plenty", fastHold)) return;
        if (d > 0) sleep(h.ms(d, 0));
        if (state.isPaused || !safeClick(COORDS.actionButton, false, "FIRE", fastHold)) return;

        state.stats.farmThrows++;
        lifetimeStats.farmThrows++;

        if (config.farmFinishOresEnabled) {
            let preTapWait = Math.min(config.floorRespawnDelay, 120);
            if (preTapWait > 0) sleep(h.ms(preTapWait, 0));
            finishOres();
            let restWait = Math.max(0, config.floorRespawnDelay - preTapWait);
            if (restWait > 0) sleep(h.ms(restWait, 0));
        } else if (config.floorRespawnDelay > 0) {
            sleep(h.ms(config.floorRespawnDelay, 0));
        }
    }

    function runChargeCycle() {
        if (!runUnifiedCheck("ALL", false, false, false, true)) return;
        if (state.isPaused || !isChargeActive()) return;

        if (config.chargeStartGem)      fireBomb(COORDS.gemBomb, config.shotsPerBomb, "Gem");
        if (config.chargeStartInfinity) fireBomb(COORDS.infinityBomb, config.shotsPerBomb, "Infinity");

        for (let r = 0; r < config.comboRepeats && !state.isPaused && isChargeActive(); r++) {
            fireBomb(COORDS.cherryBomb, config.shotsPerBomb, "Cherry");
            if (config.cherryTarget === "GEM") {
                fireBomb(COORDS.gemBomb, config.shotsPerBomb, "Gem");
                fireBomb(COORDS.batteryBomb, config.shotsPerBomb, "Battery");
                if (config.chargeUseD20) fireBomb(COORDS.d20Bomb, config.shotsPerBomb, "D20");
            } else if (config.cherryTarget === "D20") {
                fireBomb(COORDS.d20Bomb, config.shotsPerBomb, "D20");
                fireBomb(COORDS.batteryBomb, config.shotsPerBomb, "Battery");
            } else {
                fireBomb(COORDS.batteryBomb, config.shotsPerBomb, "Battery");
                if (config.chargeUseD20) fireBomb(COORDS.d20Bomb, config.shotsPerBomb, "D20");
            }
        }
        if (state.isPaused || !isChargeActive()) return;

        if (config.chargeEndGem)      fireBomb(COORDS.gemBomb, config.shotsPerBomb, "Gem");
        if (config.chargeEndInfinity) fireBomb(COORDS.infinityBomb, config.shotsPerBomb, "Infinity");
        if (state.isPaused || !isChargeActive()) return;

        if (config.magnetClicks > 0 && safeClick(COORDS.tabItems, false, "TabItems")) {
            state.insideItemsTab = true;
            try {
                sleep(h.ms(250, 160));
                if (!state.isPaused && isChargeActive() && safeClick(COORDS.chargeMagnet, false, "Magnet")) {
                    sleep(h.ms(150, 90));
                    for (let i = 0; i < config.magnetClicks && !state.isPaused && isChargeActive(); i++) {
                        safeClick(COORDS.actionButton, false, "Магнит!");
                        sleep(h.ms(130, 70));
                    }
                }
            } finally {
                if (Engine.isGameForeground(false, true) && !state.debugDryRun) {
                    safeClick(COORDS.tabBombs, true, "TabBombs");
                    sleep(250);
                }
                state.insideItemsTab = false;
            }
        }

        if (!state.isPaused && !state.debugDryRun) {
            state.stats.chargeCycles++;
            lifetimeStats.chargeCycles++;
        }

        let now = Date.now();
        let needLootbug = config.autoLootbugEnabled && (now - state.lastLootbugCheck >= config.lootbugCheckIntervalSec * 1000);
        let needFreebie = config.autoFreebiesEnabled && (now - state.lastFreebieCheck >= config.freebieCheckIntervalSec * 1000);
        if (!state.isPaused && (needLootbug || needFreebie)) {
            runUnifiedCheck(null, needLootbug, needFreebie, false, true);
        }

        sleep(h.ms(200, 80));
    }

    function runHoldStep() {
        if (!Engine.isGameForeground(true, true)) return;
        let now = Date.now();
        let needLootbug = config.autoLootbugEnabled && (now - state.lastLootbugCheck >= config.lootbugCheckIntervalSec * 1000);
        let needFreebie = config.autoFreebiesEnabled && (now - state.lastFreebieCheck >= config.freebieCheckIntervalSec * 1000);

        if (needLootbug || needFreebie) {
            if (!runUnifiedCheck(null, needLootbug, needFreebie, false, false)) return;
        }
        if (state.isPaused) return;

        let pt = COORDS.mineCenter;
        let lbl = "Удерж.Кирки";
        let jit = 22;
        if (config.holdTarget === "FIRE") {
            pt = COORDS.actionButton;
            lbl = "Удерж.Огня";
            jit = config.tapJitterPx;
        } else if (config.holdTarget === "CUSTOM") {
            pt = { x: config.holdCustomX, y: config.holdCustomY };
            lbl = "Своя точка";
            jit = config.tapJitterPx;
        }

        if (config.holdMethod === "HOLD") {
            if (!rawPress(pt.x, pt.y, config.holdDurationMs, lbl, jit)) return;
            if (!state.debugDryRun) {
                state.stats.holdCycles++;
                lifetimeStats.holdCycles++;
            }
            if (config.holdGapMs > 0) sleep(h.ms(config.holdGapMs, 10));
        } else {
            if (!tapPoint(pt.x, pt.y, config.tapHoldMs, lbl, false, jit)) return;
            if (!state.debugDryRun) {
                state.stats.holdCycles++;
                lifetimeStats.holdCycles++;
            }
            if (config.holdGapMs > 0) sleep(h.ms(config.holdGapMs, 10));
        }
    }

    function ensureInsideEventFromImg(rawCapture, img) {
        if (!img) return null;
        if (!Vision.isEventOpen(img)) {
            if (state.debugDryRun) return img;
            if (Vision.isLootbugOpen(img)) img = handleLootbugInside(rawCapture, img);
            else if (Vision.isShopOpen(img)) { safeClick(COORDS.shopCloseX, false, "Закр.Маг"); sleep(450); img = rawCapture(); }

            if (!Vision.isEventOpen(img)) {
                if (!safeClick(COORDS.eventButton, false, "Ивент")) return null;
                sleep(900);
                img = rawCapture();
                if (!Vision.isEventOpen(img)) {
                    sleep(400);
                    img = rawCapture();
                }
            }
        }

        if (!Vision.isEventOpen(img)) {
            state.lastEventVerifiedMs = 0;
            if (config.watchdogEnabled && !state.debugDryRun && ++state.watchdogMissCount >= config.watchdogMaxRetries) {
                Engine.setPaused(true);
                try { device.vibrate(350); } catch (e) {}
                toast("🛡 Watchdog: не удалось открыть Ивент — пауза!");
            }
            return null;
        }

        state.watchdogMissCount = 0;
        if (!Vision.isEventFightOpen(img) && !state.debugDryRun) {
            safeClick(COORDS.eventTabFight, false, "Fight");
            sleep(450);
            img = rawCapture();
        }
        state.lastEventVerifiedMs = Date.now();
        return img;
    }

    function runEventStep() {
        if (!Engine.isGameForeground(true, true)) return;
        let now = Date.now();

        if (config.oledCurtainEnabled && config.eventOreSwipeMode && config.eventCollectOres && !state.debugDryRun) {
            let needPeriodic = (now - state.lastEventVerifiedMs > 15000) ||
                               (config.autoFreebiesEnabled && (now - state.lastFreebieCheck >= config.freebieCheckIntervalSec * 1000));
            if (needPeriodic) {
                let ok = Screen.withCurtainHidden(function(rawCapture) {
                    let img = ensureInsideEventFromImg(rawCapture, rawCapture());
                    if (!img) return false;
                    if (config.eventAutoCollapseSeasonal && (Date.now() - state.lastSeasonalToggleMs > 2500) &&
                        Vision.isEventSeasonalExpanded(img)) {
                        state.lastSeasonalToggleMs = Date.now();
                        safeClick(COORDS.eventSeasonalToggle, false, "Seasonal");
                        sleep(350);
                        img = rawCapture();
                    }
                    if (config.autoFreebiesEnabled && (Date.now() - state.lastFreebieCheck >= config.freebieCheckIntervalSec * 1000)) {
                        state.lastFreebieCheck = Date.now();
                        img = handleFreebiesInside(rawCapture, img);
                        if (!Vision.isEventOpen(img)) ensureInsideEventFromImg(rawCapture, img);
                    }
                    Vision.updateDebugFromImage(img);
                    return true;
                });
                if (!ok) return;
            }
            if (state.isPaused || !Engine.isGameForeground(true, false)) return;
            let sw1 = rawSwipe(360, 850, 360, 2255, 500, "Колонка 1");
            sleep(h.ms(60, 30));
            let sw2 = false;
            if (!state.isPaused && Engine.isGameForeground(true, false)) {
                sw2 = rawSwipe(1080, 2255, 1080, 850, 500, "Колонка 2");
            }
            let gained = (sw1 ? 1 : 0) + (sw2 ? 1 : 0);
            state.stats.eventOres += gained;
            lifetimeStats.eventOres += gained;
            sleep(h.ms(config.eventLoopDelayMs, 80));
            return;
        }

        let oresToTap = [];
        let ready = Screen.withCurtainHidden(function(rawCapture) {
            let img = ensureInsideEventFromImg(rawCapture, rawCapture());
            Vision.updateDebugFromImage(img);
            if (!img || !Vision.isEventOpen(img) || !Vision.isEventFightOpen(img)) return false;

            if (config.eventAutoCollapseSeasonal && !state.debugDryRun &&
                (Date.now() - state.lastSeasonalToggleMs > 2500) &&
                Vision.isEventSeasonalExpanded(img)) {
                state.lastSeasonalToggleMs = Date.now();
                safeClick(COORDS.eventSeasonalToggle, false, "Seasonal");
                sleep(350);
                img = rawCapture();
            }

            if (config.eventCollectOres && !config.eventOreSwipeMode) {
                oresToTap = Vision.scanEventOres(img);
                DebugOverlay.setDetectedOres(oresToTap);
            }

            if (config.autoFreebiesEnabled && (Date.now() - state.lastFreebieCheck >= config.freebieCheckIntervalSec * 1000)) {
                state.lastFreebieCheck = Date.now();
                img = handleFreebiesInside(rawCapture, img);
                if (!Vision.isEventOpen(img)) ensureInsideEventFromImg(rawCapture, img);
            }
            Vision.updateDebugFromImage(img);
            return true;
        });

        if (!ready || state.isPaused) return;

        if (config.eventCollectOres) {
            if (config.eventOreSwipeMode) {
                if (!Engine.isGameForeground(true, false)) return;
                let sw1 = rawSwipe(360, 850, 360, 2255, 500, "Колонка 1");
                sleep(h.ms(60, 30));
                let sw2 = false;
                if (!state.isPaused && Engine.isGameForeground(true, false)) {
                    sw2 = rawSwipe(1080, 2255, 1080, 850, 500, "Колонка 2");
                }
                if (!state.debugDryRun) {
                    let gained = (sw1 ? 1 : 0) + (sw2 ? 1 : 0);
                    state.stats.eventOres += gained;
                    lifetimeStats.eventOres += gained;
                }
            } else {
                for (let i = 0; i < oresToTap.length && !state.isPaused; i++) {
                    let pt = oresToTap[i];
                    let ok = false;
                    if (config.eventOreHoldMs > 55) {
                        if (!Engine.isGameForeground(true, false)) return;
                        ok = rawPress(pt.x, pt.y, config.eventOreHoldMs, "Руда", 5);
                        sleep(h.ms(25, 12));
                    } else {
                        ok = safeClick(pt, false, "Руда");
                        sleep(h.ms(45, 20));
                    }
                    if (!ok) return;
                    if (!state.debugDryRun) {
                        state.stats.eventOres++;
                        lifetimeStats.eventOres++;
                    }
                }
            }
        }

        let delay = config.oledCurtainEnabled ? Math.max(1500, config.eventLoopDelayMs) : config.eventLoopDelayMs;
        if (state.debugDryRun) delay = Math.max(550, config.eventLoopDelayMs);
        sleep(h.ms(delay, 80));
    }

    function runOneShotDiagnostic() {
        let report = "";
        Screen.withCurtainHidden(function(rawCapture) {
            let img = rawCapture();
            Vision.updateDebugFromImage(img);
            if (!img) {
                report = "❌ Не удалось получить снимок экрана (проверьте разрешение и ориентацию).";
                return;
            }
            let ores = Vision.scanEventOres(img);
            report = "📐 Размер кадра: " + img.getWidth() + "×" + img.getHeight() +
                "\n💣 Вкладка бомб: " + (Vision.isBombTabOpen(img) ? "ДА" : "НЕТ") +
                "\n🔥 Режим огня: " + Vision.detectFireMode(img) +
                "\n🎁 Полоска Freebie: " + (Vision.hasFreebieBadge(img) ? "ЕСТЬ" : "нет") +
                "\n🛒 Магазин открыт: " + (Vision.isShopOpen(img) ? "ДА" : "нет") +
                "\n🪲 Окно жука: " + (Vision.isLootbugOpen(img) ? "ДА" : "нет") +
                "\n🎄 Окно Ивента: " + (Vision.isEventOpen(img) ? "ДА" : "нет") +
                (Vision.isEventOpen(img) ? ("\n   ├ Fight: " + (Vision.isEventFightOpen(img) ? "ДА" : "НЕТ") +
                "\n   ├ Seasonal: " + (Vision.isEventSeasonalExpanded(img) ? "РАСКРЫТ" : "свёрнут") +
                "\n   └ Руд на поле: " + ores.length + " шт.") : "");
        });
        return report;
    }

    return {
        runUnifiedCheck: runUnifiedCheck,
        ensureFireMode: ensureFireMode,
        runFarmStep: runFarmStep,
        runChargeCycle: runChargeCycle,
        runEventStep: runEventStep,
        runHoldStep: runHoldStep,
        runOneShotDiagnostic: runOneShotDiagnostic,
        exitEvent: function() {
            state.lastEventVerifiedMs = 0;
            if (!state.debugDryRun && Vision.isEventOpen(Screen.captureClean())) {
                safeClick(COORDS.eventCloseX, false, "Выход Ивент");
                sleep(500);
            }
        }
    };
})();

module.exports = Runners;
