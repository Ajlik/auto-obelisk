// Игровая логика и циклы действий v3.1.0 (Runners)

const state = require("./state.js");
const StorageMod = require("./storage.js");
const config = StorageMod.config;
const lifetimeStats = StorageMod.lifetimeStats;
const createHumanizer = require("./utils.js").createHumanizer;
const Screen = require("./screen.js");
const DebugOverlay = require("./debug.js");
const Vision = require("./vision.js");
const Engine = require("./engine.js");
const Device = require("./device.js");

const Runners = (function() {
    const h = createHumanizer(config);
    const MAX_NOTICES = 20;

    function coords() {
        return Device.getCoords();
    }

    function bumpStat(key, delta) {
        let d = (delta === undefined) ? 1 : delta;
        if (state.stats[key] !== undefined) state.stats[key] += d;
        if (lifetimeStats[key] !== undefined) lifetimeStats[key] += d;
        Engine.emit("stat", key, d);
    }

    function getNoticesDir() {
        return files.join(files.cwd(), "notices");
    }

    function pad2(n) {
        return n < 10 ? "0" + n : String(n);
    }

    function saveNoticeScreenshot(img) {
        if (!config.noticesInboxEnabled || !img || state.debugDryRun) return null;
        let now = Date.now();
        if (now - state.lastNoticeSavedAt < 8000) return null;
        try {
            let dir = getNoticesDir();
            files.ensureDir(dir + "/");
            let d = new Date(now);
            let name = "notice_" + d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) +
                "_" + pad2(d.getHours()) + "-" + pad2(d.getMinutes()) + "-" + pad2(d.getSeconds()) + ".png";
            let full = files.join(dir, name);
            images.save(img, full);
            state.lastNoticeSavedAt = now;

            // Ротация: оставляем только MAX_NOTICES свежих скриншотов
            let list = files.listDir(dir, function(fn) { return /\.png$/i.test(fn); });
            list.sort();
            while (list.length > MAX_NOTICES) {
                let oldest = list.shift();
                try { files.remove(files.join(dir, oldest)); } catch (e) {}
            }
            Engine.emit("log", "INFO", "Notice сохранён: " + name);
            return full;
        } catch (e) {
            console.error("saveNoticeScreenshot:", e);
            return null;
        }
    }

    function tapPoint(x, y, holdOverrideMs, label, ignorePause, jitter) {
        if (!ignorePause && (state.isPaused || state.isCalibrating)) return false;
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
        return tapPoint(pt.x, pt.y, holdOverrideMs, label, ignorePause, Device.scaleLen(config.tapJitterPx));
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

    function rawHoldWiggle(x, y, durationMs, radiusPx, label) {
        let rx = h.coord(x, Math.round(radiusPx * 0.3));
        let ry = h.coord(y, Math.round(radiusPx * 0.3));
        if (state.debugDryRun) {
            DebugOverlay.recordClick(rx, ry, label || "Wiggle", true);
            return true;
        }
        DebugOverlay.recordClick(rx, ry, label || "Wiggle", false);
        let dur = h.ms(durationMs, 120);
        let r = Math.max(4, Math.round(radiusPx));
        let steps = Math.max(3, Math.min(10, Math.floor(dur / 350)));
        let args = [dur];
        let minX = 2, maxX = Device.getWidth() - 3;
        let minY = 2, maxY = Device.getHeight() - 3;
        for (let i = 0; i <= steps; i++) {
            let ang = (i * 2.399) + Math.random() * 0.8;
            let dist = (i === 0) ? 0 : Math.round(r * (0.45 + Math.random() * 0.55));
            let px = Math.max(minX, Math.min(maxX, Math.round(rx + Math.cos(ang) * dist)));
            let py = Math.max(minY, Math.min(maxY, Math.round(ry + Math.sin(ang) * dist)));
            args.push([px, py]);
        }
        try {
            gesture.apply(null, args);
        } catch (e) {
            press(rx, ry, dur);
        }
        return true;
    }

    function rawSwipe(x1, y1, x2, y2, ms, label) {
        let jit = Device.scaleLen(5);
        if (state.debugDryRun) {
            DebugOverlay.recordClick(x1, y1, label || "Свайп", true);
            return true;
        }
        DebugOverlay.recordClick(x1, y1, label || "Свайп", false);
        swipe(x1 + random(-jit, jit), y1 + random(-jit, jit), x2 + random(-jit, jit), y2 + random(-jit, jit), h.ms(ms, 120));
        return true;
    }

    function handleLootbugInside(rawCapture, curImg) {
        if (!Vision.isLootbugOpen(curImg)) return curImg;
        if (state.debugDryRun) return curImg;
        let cd = coords();

        let bought = false;
        if (config.lootbugBuyChecked) {
            let tries = Math.max(1, config.lootbugBuyRetries || 3);
            for (let t = 0; t < tries && !state.isPaused; t++) {
                if (!Vision.isLootbugOpen(curImg) || !Vision.isBuyCheckedActive(curImg)) break;
                safeClick(cd.lootbugBuyChecked, false, "BuyChecked");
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
            safeClick(cd.lootbugCloseBotX, false, "Закр.Жука");
            sleep(h.ms(280, 200));
            curImg = rawCapture();
        }

        if (!Vision.isLootbugOpen(curImg)) {
            bumpStat("lootbugs", 1);
            Engine.emit("log", "INFO", bought ? "Жук куплен и закрыт" : "Жук обработан");
            toast(bought ? "🪲 Жук куплен и закрыт!" : "🪲 Жук обработан!");
        } else {
            Engine.emit("log", "WARN", "Жук: окно не закрылось");
            toast("🪲 Жук: окно не закрылось");
        }
        return curImg;
    }

    function setFreebieCooldown(claimed) {
        let sec = claimed
            ? Math.max(5, config.freebieCheckIntervalSec || 220)
            : Math.max(5, config.freebieRetryIntervalSec || 30);
        state.freebieNextDelayMs = sec * 1000;
    }

    function handleFreebiesInside(rawCapture, curImg) {
        if (state.debugDryRun) return curImg;
        if (!Vision.hasFreebieBadge(curImg)) {
            // Двухфазный режим: если ещё не готово, перепроверяем быстрее
            setFreebieCooldown(false);
            return curImg;
        }
        let cd = coords();

        if (!Vision.isShopOpen(curImg)) {
            toast("🎁 Найден Freebie! Открываю магазин...");
            if (!safeClick(cd.shopButton, false, "Магазин")) return curImg;
            sleep(h.ms(500, 350));
            curImg = rawCapture();
        }

        let scrollX = Device.mapX(720);
        let yLow = Device.mapY(2000, "CENTER");
        let yHigh = Device.mapY(850, "CENTER");
        let yHighUp = Device.mapY(900, "CENTER");
        let yLowUp = Device.mapY(2100, "CENTER");

        let claimPos = Vision.findClaimButton(curImg);
        for (let i = 0; i < 4 && !claimPos && !state.isPaused; i++) {
            if (!Engine.isGameForeground(true, true)) return curImg;
            rawSwipe(scrollX, yLow, scrollX, yHigh, 320, "Скролл вниз");
            sleep(h.ms(380, 260));
            claimPos = Vision.findClaimButton(rawCapture());
        }
        for (let i = 0; i < 6 && !claimPos && !state.isPaused; i++) {
            if (!Engine.isGameForeground(true, true)) return curImg;
            rawSwipe(scrollX, yHighUp, scrollX, yLowUp, 320, "Скролл вверх");
            sleep(h.ms(380, 260));
            claimPos = Vision.findClaimButton(rawCapture());
        }

        let claimed = false;
        if (claimPos && !state.isPaused) {
            if (safeClick(claimPos, false, "Claim!")) {
                sleep(h.ms(480, 340));
                bumpStat("freebies", 1);
                state.lastFireSyncCheck = 0;
                claimed = true;
                Engine.emit("log", "INFO", "Freebie Pack забран (следующая проверка через " + config.freebieCheckIntervalSec + "с)");
                toast("🎁 Freebie Pack забран!");
            }
        }
        setFreebieCooldown(claimed);

        curImg = rawCapture();
        for (let c = 0; c < 2 && Vision.isShopOpen(curImg) && !state.isPaused; c++) {
            safeClick(cd.shopCloseX, false, "Закр.Маг");
            sleep(h.ms(380, 260));
            curImg = rawCapture();
        }
        return curImg;
    }

    function runUnifiedCheck(wantedFireMode, doLootbug, doFreebie, ignorePause, allowWatchdog) {
        if (!ignorePause && (state.isPaused || state.isCalibrating)) return true;
        if (!Engine.isGameForeground(!ignorePause, true)) return false;
        let cd = coords();

        if (doLootbug) {
            state.lastLootbugCheck = Date.now();
            tapPoint(cd.lootbugSpot.x, cd.lootbugSpot.y, config.tapHoldMs, "Поиск жука", ignorePause, Device.scaleLen(8));
            if (!state.debugDryRun) sleep(h.ms(300, 220));
        }

        return Screen.withCurtainHidden(function(rawCapture) {
            let img = rawCapture();
            Vision.updateDebugFromImage(img);
            if (!img) {
                state.lastFireSyncCheck = Date.now() - 4000;
                return false;
            }

            Engine.emit("frame", img, state.currentMode);

           // Автозакрытие левых уведомлений (чтобы не перекрывали жуков)
            if (!state.debugDryRun && config.noticesInboxEnabled && Vision.isBombTabOpen(img)) {
                let sideNotes = Vision.findSideNotices(img);
                if (sideNotes && sideNotes.length > 0) {
                    for (let ni = 0; ni < sideNotes.length && !state.isPaused; ni++) {
                        safeClick(sideNotes[ni], ignorePause, "Закр.Увед.");
                        sleep(h.ms(140, 80));
                    }
                    Engine.emit("log", "INFO", "Закрыто боковых уведомлений: " + sideNotes.length);
                    img = rawCapture() || img;
                }
            }

            if (Vision.isLootbugOpen(img)) {
                img = handleLootbugInside(rawCapture, img);
                state.watchdogMissCount = 0;
            }

            if (allowWatchdog !== false && config.watchdogEnabled && !state.debugDryRun) {
                if (!Vision.isBombTabOpen(img)) {
                    if (Vision.isEventOpen(img))      { safeClick(cd.eventCloseX, ignorePause, "Закр.Ивент"); sleep(400); }
                    else if (Vision.isShopOpen(img))  { safeClick(cd.shopCloseX, ignorePause, "Закр.Маг");    sleep(420); }
                    else {
                        let xBtn = Vision.findAnyCloseX(img);
                        if (xBtn) {
                            saveNoticeScreenshot(img);
                            Engine.emit("log", "WARN", "Watchdog: закрыто неизвестное окно (" + xBtn.x + "," + xBtn.y + ")");
                            toast("🛡 Watchdog: закрываю окно");
                            safeClick(xBtn, ignorePause, "Закр.Х");
                            sleep(420);
                        } else {
                            safeClick(cd.tabBombs, ignorePause, "TabBombs");
                            sleep(350);
                        }
                    }
                    img = rawCapture();
                    if (!Vision.isBombTabOpen(img)) {
                        if (++state.watchdogMissCount >= config.watchdogMaxRetries) {
                            Engine.setPaused(true);
                            Engine.emit("log", "ERROR", "Watchdog: экран бомб не найден — автопауза!");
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
                    safeClick(cd.tabBombs, ignorePause, "TabBombs");
                    sleep(250);
                    img = rawCapture();
                }
                let okFire = false;
                for (let i = 0; i < 4; i++) {
                    if (Vision.detectFireMode(img) === wantedFireMode) {
                        okFire = true;
                        break;
                    }
                    if (!safeClick(cd.fireModeToggle, ignorePause, "FireToggle")) break;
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

    function getFreebieWaitMs() {
        return (state.freebieNextDelayMs > 0)
            ? state.freebieNextDelayMs
            : (Math.max(5, config.freebieCheckIntervalSec || 220) * 1000);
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
        let cd = coords();
        if (!safeClick(coord, false, label)) return false;
        sleep(h.ms(config.clickDelay, 20));
        if (config.chargeFireHoldEnabled) {
            if (state.isPaused || !isChargeActive()) return false;
            if (!Engine.isGameForeground(true, false)) return false;
            rawPress(cd.actionButton.x, cd.actionButton.y, config.chargeFireHoldMs, "Заж.Огня", Device.scaleLen(config.tapJitterPx));
            sleep(h.ms(config.clickDelay, 20));
            return true;
        }
        for (let i = 0; i < times; i++) {
            if (state.isPaused || !isChargeActive()) return false;
            if (!safeClick(cd.actionButton, false, "Выстрел")) return false;
            sleep(h.ms(config.clickDelay, 20));
        }
        return true;
    }

    function finishOres() {
        if (!config.farmFinishOresEnabled || state.isPaused) return;
        let cd = coords();
        let mineJit = Device.scaleLen(22);
        if (config.farmFinishMode === "HOLD") {
            if (!Engine.isGameForeground(true, false)) return;
            rawPress(cd.mineCenter.x, cd.mineCenter.y, config.farmFinishHoldMs, "Кирка (удерж.)", mineJit);
            bumpStat("farmFinished", 1);
            return;
        }
        let taps = Math.max(1, config.farmFinishFixedTaps);
        for (let k = 0; k < taps && !state.isPaused; k++) {
            if (!tapPoint(cd.mineCenter.x, cd.mineCenter.y, config.farmTapHoldMs, "Кирка", false, mineJit)) return;
            if (config.farmFinishTapDelayMs > 0) sleep(h.ms(config.farmFinishTapDelayMs, 0));
        }
        bumpStat("farmFinished", 1);
    }

    function runFarmStep() {
        if (state.justResumedAt && (Date.now() - state.justResumedAt < 180)) {
            sleep(180);
        }
        state.justResumedAt = 0;
        if (!Engine.isGameForeground(true, true)) return;

        let now = Date.now();
     let fireMode = config.farmFireMode || "SLOW";
        let needSync = (now - state.lastFireSyncCheck >= 8000);
        let needLootbug = config.autoLootbugEnabled && (now - state.lastLootbugCheck >= config.lootbugCheckIntervalSec * 1000);
        let needFreebie = config.autoFreebiesEnabled && (now - state.lastFreebieCheck >= getFreebieWaitMs());

        if (needSync || needLootbug || needFreebie) {
            if (!runUnifiedCheck(fireMode, needLootbug, needFreebie, false, true)) return;
        }
        if (state.isPaused || state.isCalibrating) return;
        let cd = coords();

        let d = Math.max(0, config.farmSwitchDelayMs);
        let fastHold = config.farmTapHoldMs;

        if (config.farmBombMode === "CUSTOM") {
            let list = (Array.isArray(config.farmCustomBombs) && config.farmCustomBombs.length > 0)
                ? config.farmCustomBombs
                : ["bombOfPlenty"];
            let shots = Math.max(1, config.farmShotsPerBomb || 1);

            if (state.debugDryRun) {
                for (let bi = 0; bi < list.length && !state.isPaused; bi++) {
                    let pt = cd[list[bi]];
                    if (!pt) continue;
                    tapPoint(pt.x, pt.y, fastHold, list[bi]);
                    sleep(140);
                }
                sleep(300);
                return;
            }

            for (let bi = 0; bi < list.length && !state.isPaused; bi++) {
                let key = list[bi];
                let pt = cd[key];
                if (!pt) continue;
                if (!safeClick(pt, false, key, fastHold)) return;
                if (d > 0) sleep(h.ms(d, 0));
                for (let sh = 0; sh < shots && !state.isPaused; sh++) {
                    if (!safeClick(cd.actionButton, false, "FIRE", fastHold)) return;
                    if (d > 0 && (sh < shots - 1 || bi < list.length - 1)) sleep(h.ms(d, 0));
                }
            }
        } else {
            if (state.debugDryRun) {
                tapPoint(cd.transmuterBomb.x, cd.transmuterBomb.y, fastHold, "Transmuter");
                sleep(140);
                tapPoint(cd.bombOfPlenty.x, cd.bombOfPlenty.y, fastHold, "Plenty");
                sleep(400);
                return;
            }

            if (!safeClick(cd.transmuterBomb, false, "Transmuter", fastHold)) return;
            if (d > 0) sleep(h.ms(d, 0));
            if (state.isPaused || !safeClick(cd.actionButton, false, "FIRE", fastHold)) return;
            if (d > 0) sleep(h.ms(d, 0));
            if (state.isPaused || !safeClick(cd.bombOfPlenty, false, "Plenty", fastHold)) return;
            if (d > 0) sleep(h.ms(d, 0));
            if (state.isPaused || !safeClick(cd.actionButton, false, "FIRE", fastHold)) return;
        }

        bumpStat("farmThrows", 1);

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
        let cd = coords();

        if (config.chargeStartGem)      fireBomb(cd.gemBomb, config.shotsPerBomb, "Gem");
        if (config.chargeStartInfinity) fireBomb(cd.infinityBomb, config.shotsPerBomb, "Infinity");

        for (let r = 0; r < config.comboRepeats && !state.isPaused && isChargeActive(); r++) {
            fireBomb(cd.cherryBomb, config.shotsPerBomb, "Cherry");
            if (config.cherryTarget === "GEM") {
                fireBomb(cd.gemBomb, config.shotsPerBomb, "Gem");
                fireBomb(cd.batteryBomb, config.shotsPerBomb, "Battery");
                if (config.chargeUseD20) fireBomb(cd.d20Bomb, config.shotsPerBomb, "D20");
            } else if (config.cherryTarget === "D20") {
                fireBomb(cd.d20Bomb, config.shotsPerBomb, "D20");
                fireBomb(cd.batteryBomb, config.shotsPerBomb, "Battery");
            } else {
                fireBomb(cd.batteryBomb, config.shotsPerBomb, "Battery");
                if (config.chargeUseD20) fireBomb(cd.d20Bomb, config.shotsPerBomb, "D20");
            }
        }
        if (state.isPaused || !isChargeActive()) return;

        if (config.chargeEndGem)      fireBomb(cd.gemBomb, config.shotsPerBomb, "Gem");
        if (config.chargeEndInfinity) fireBomb(cd.infinityBomb, config.shotsPerBomb, "Infinity");
        if (state.isPaused || !isChargeActive()) return;

        if (config.magnetClicks > 0 && safeClick(cd.tabItems, false, "TabItems")) {
            state.insideItemsTab = true;
            try {
                sleep(h.ms(250, 160));
                if (!state.isPaused && isChargeActive() && safeClick(cd.chargeMagnet, false, "Magnet")) {
                    sleep(h.ms(150, 90));
                    for (let i = 0; i < config.magnetClicks && !state.isPaused && isChargeActive(); i++) {
                        safeClick(cd.actionButton, false, "Магнит!");
                        sleep(h.ms(130, 70));
                    }
                }
            } finally {
                if (Engine.isGameForeground(false, true) && !state.debugDryRun) {
                    safeClick(cd.tabBombs, true, "TabBombs");
                    sleep(250);
                }
                state.insideItemsTab = false;
            }
        }

        if (!state.isPaused && !state.debugDryRun) {
            bumpStat("chargeCycles", 1);
            Engine.emit("log", "INFO", "Цикл Зарядки завершён");
        }

        let now = Date.now();
        let needLootbug = config.autoLootbugEnabled && (now - state.lastLootbugCheck >= config.lootbugCheckIntervalSec * 1000);
        let needFreebie = config.autoFreebiesEnabled && (now - state.lastFreebieCheck >= getFreebieWaitMs());
        if (!state.isPaused && (needLootbug || needFreebie)) {
            runUnifiedCheck(null, needLootbug, needFreebie, false, true);
        }

        sleep(h.ms(200, 80));
    }

    function runHoldStep() {
        if (!Engine.isGameForeground(true, true)) return;
        let now = Date.now();
        let needLootbug = config.autoLootbugEnabled && (now - state.lastLootbugCheck >= config.lootbugCheckIntervalSec * 1000);
        let needFreebie = config.autoFreebiesEnabled && (now - state.lastFreebieCheck >= getFreebieWaitMs());

        if (needLootbug || needFreebie) {
            if (!runUnifiedCheck(null, needLootbug, needFreebie, false, false)) return;
        }
        if (state.isPaused || state.isCalibrating) return;
        let cd = coords();

        let pt = cd.mineCenter;
        let lbl = "Удерж.Кирки";
        let jit = Device.scaleLen(22);
        if (config.holdTarget === "FIRE") {
            pt = cd.actionButton;
            lbl = "Удерж.Огня";
            jit = Device.scaleLen(config.tapJitterPx);
        } else if (config.holdTarget === "CUSTOM") {
            pt = { x: config.holdCustomX, y: config.holdCustomY };
            lbl = "Своя точка";
            jit = Device.scaleLen(config.tapJitterPx);
        }

        let ok = false;
        if (config.holdMethod === "HOLD") {
            if (config.holdWiggleEnabled) {
                ok = rawHoldWiggle(pt.x, pt.y, config.holdDurationMs, Device.scaleLen(config.holdWiggleRadiusPx || 14), lbl + " ~");
            } else {
                ok = rawPress(pt.x, pt.y, config.holdDurationMs, lbl, jit);
            }
        } else {
            ok = tapPoint(pt.x, pt.y, config.tapHoldMs, lbl, false, jit);
        }
        if (!ok) return;
        if (!state.debugDryRun) bumpStat("holdCycles", 1);
        if (config.holdGapMs > 0) sleep(h.ms(config.holdGapMs, 10));
    }

    function ensureInsideEventFromImg(rawCapture, img) {
        if (!img) return null;
        let cd = coords();
        if (!Vision.isEventOpen(img)) {
            if (state.debugDryRun) return img;
            if (Vision.isLootbugOpen(img)) img = handleLootbugInside(rawCapture, img);
            else if (Vision.isShopOpen(img)) { safeClick(cd.shopCloseX, false, "Закр.Маг"); sleep(450); img = rawCapture(); }

            if (!Vision.isEventOpen(img)) {
                if (!safeClick(cd.eventButton, false, "Ивент")) return null;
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
                Engine.emit("log", "ERROR", "Watchdog: не удалось открыть Ивент — пауза!");
                try { device.vibrate(350); } catch (e) {}
                toast("🛡 Watchdog: не удалось открыть Ивент — пауза!");
            }
            return null;
        }

        state.watchdogMissCount = 0;
        if (!Vision.isEventFightOpen(img) && !state.debugDryRun) {
            safeClick(cd.eventTabFight, false, "Fight");
            sleep(450);
            img = rawCapture();
        }
        state.lastEventVerifiedMs = Date.now();
        return img;
    }

    function runEventStep() {
        if (!Engine.isGameForeground(true, true)) return;
        let now = Date.now();
        let cd = coords();
        let col1X = Device.mapX(360);
        let col2X = Device.mapX(1080);
        let swTop = Device.mapY(850, "TOP");
        let swBot = Device.mapY(2255, "BOTTOM");

        if (config.oledCurtainEnabled && config.eventOreSwipeMode && config.eventCollectOres && !state.debugDryRun) {
            let needPeriodic = (now - state.lastEventVerifiedMs > 15000) ||
                               (config.autoFreebiesEnabled && (now - state.lastFreebieCheck >= getFreebieWaitMs()));
            if (needPeriodic) {
                let ok = Screen.withCurtainHidden(function(rawCapture) {
                    let img = ensureInsideEventFromImg(rawCapture, rawCapture());
                    if (!img) return false;
                    Engine.emit("frame", img, "EVENT");
                    if (config.eventAutoCollapseSeasonal && (Date.now() - state.lastSeasonalToggleMs > 2500) &&
                        Vision.isEventSeasonalExpanded(img)) {
                        state.lastSeasonalToggleMs = Date.now();
                        safeClick(cd.eventSeasonalToggle, false, "Seasonal");
                        sleep(350);
                        img = rawCapture();
                    }
                    if (config.autoFreebiesEnabled && (Date.now() - state.lastFreebieCheck >= getFreebieWaitMs())) {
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
            let sw1 = rawSwipe(col1X, swTop, col1X, swBot, 500, "Колонка 1");
            sleep(h.ms(60, 30));
            let sw2 = false;
            if (!state.isPaused && Engine.isGameForeground(true, false)) {
                sw2 = rawSwipe(col2X, swBot, col2X, swTop, 500, "Колонка 2");
            }
            let gained = (sw1 ? 1 : 0) + (sw2 ? 1 : 0);
            if (gained > 0) bumpStat("eventOres", gained);
            sleep(h.ms(config.eventLoopDelayMs, 80));
            return;
        }

        let oresToTap = [];
        let ready = Screen.withCurtainHidden(function(rawCapture) {
            let img = ensureInsideEventFromImg(rawCapture, rawCapture());
            Vision.updateDebugFromImage(img);
            if (!img || !Vision.isEventOpen(img) || !Vision.isEventFightOpen(img)) return false;

            Engine.emit("frame", img, "EVENT");

            if (config.eventAutoCollapseSeasonal && !state.debugDryRun &&
                (Date.now() - state.lastSeasonalToggleMs > 2500) &&
                Vision.isEventSeasonalExpanded(img)) {
                state.lastSeasonalToggleMs = Date.now();
                safeClick(cd.eventSeasonalToggle, false, "Seasonal");
                sleep(350);
                img = rawCapture();
            }

            if (config.eventCollectOres && !config.eventOreSwipeMode) {
                oresToTap = Vision.scanEventOres(img);
                DebugOverlay.setDetectedOres(oresToTap);
            }

            if (config.autoFreebiesEnabled && (Date.now() - state.lastFreebieCheck >= getFreebieWaitMs())) {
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
                let sw1 = rawSwipe(col1X, swTop, col1X, swBot, 500, "Колонка 1");
                sleep(h.ms(60, 30));
                let sw2 = false;
                if (!state.isPaused && Engine.isGameForeground(true, false)) {
                    sw2 = rawSwipe(col2X, swBot, col2X, swTop, 500, "Колонка 2");
                }
                if (!state.debugDryRun) {
                    let gained = (sw1 ? 1 : 0) + (sw2 ? 1 : 0);
                    if (gained > 0) bumpStat("eventOres", gained);
                }
            } else {
                let oreJit = Device.scaleLen(5);
                for (let i = 0; i < oresToTap.length && !state.isPaused; i++) {
                    let pt = oresToTap[i];
                    let ok = false;
                    if (config.eventOreHoldMs > 55) {
                        if (!Engine.isGameForeground(true, false)) return;
                        ok = rawPress(pt.x, pt.y, config.eventOreHoldMs, "Руда", oreJit);
                        sleep(h.ms(25, 12));
                    } else {
                        ok = safeClick(pt, false, "Руда");
                        sleep(h.ms(45, 20));
                    }
                    if (!ok) return;
                    if (!state.debugDryRun) bumpStat("eventOres", 1);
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
            Engine.emit("frame", img, state.currentMode);
            let ores = Vision.scanEventOres(img);
            report = "📱 Устройство: " + Device.getDeviceLabel() +
                "\n🗂 Профиль экрана: " + Device.getPresetName() +
                "\n🎯 Калибровок: " + Device.getCalibratedCount() +
                "\n📐 Размер кадра: " + img.getWidth() + "×" + img.getHeight() +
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

    function listNotices() {
        let dir = getNoticesDir();
        if (!files.exists(dir)) return [];
        let arr = files.listDir(dir, function(name) { return /\.png$/i.test(name); });
        arr.sort();
        arr.reverse();
        return arr;
    }

    function clearNotices() {
        let dir = getNoticesDir();
        if (!files.exists(dir)) return 0;
        let arr = listNotices();
        for (let i = 0; i < arr.length; i++) {
            try { files.remove(files.join(dir, arr[i])); } catch (e) {}
        }
        return arr.length;
    }

    return {
        runUnifiedCheck: runUnifiedCheck,
        ensureFireMode: ensureFireMode,
        runFarmStep: runFarmStep,
        runChargeCycle: runChargeCycle,
        runEventStep: runEventStep,
        runHoldStep: runHoldStep,
        runOneShotDiagnostic: runOneShotDiagnostic,
        getNoticesDir: getNoticesDir,
        listNotices: listNotices,
        clearNotices: clearNotices,
        exitEvent: function() {
            state.lastEventVerifiedMs = 0;
            if (!state.debugDryRun && Vision.isEventOpen(Screen.captureClean())) {
                safeClick(coords().eventCloseX, false, "Выход Ивент");
                sleep(500);
            }
        }
    };
})();

module.exports = Runners;