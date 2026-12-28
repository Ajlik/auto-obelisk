// авто бомбы v 2.8 (Idle Obelisk Miner — Google Pixel 7 Pro 1440x3120)
auto.waitFor();

if (!requestScreenCapture(false)) {
    toast("Нет разрешения на захват экрана! Выход.");
    exit();
}

// ============================================================================
// 1. КОНСТАНТЫ, КООРДИНАТЫ И СОСТОЯНИЕ
// ============================================================================

const APP_VERSION = "v 2.8";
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

const state = {
    isPaused: true,
    isDrawerOpen: true,
    isHudMinimized: false,
    isMenuOpen: false,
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
    stats: {
        activeMs: 0, farmThrows: 0, farmFinished: 0, chargeCycles: 0,
        lootbugs: 0, freebies: 0, eventOres: 0, holdCycles: 0
    }
};

function randTri(minVal, maxVal, modeVal) {
    if (maxVal <= minVal) return minVal;
    let u = Math.random();
    let c = (modeVal - minVal) / (maxVal - minVal);
    if (c <= 0) c = 0.0001;
    if (c >= 1) c = 0.9999;
    if (u < c) return minVal + Math.sqrt(u * (maxVal - minVal) * (modeVal - minVal));
    return maxVal - Math.sqrt((1 - u) * (maxVal - minVal) * (maxVal - modeVal));
}

function humanMs(baseMs, minFloor) {
    let floor = (minFloor !== undefined) ? minFloor : 0;
    if (baseMs <= floor) return floor;
    if (!config.humanizeEnabled || config.humanizeVariancePct <= 0) return Math.round(baseMs);
    let v = Math.min(80, Math.max(0, config.humanizeVariancePct)) / 100;
    let lo = Math.max(floor, baseMs * (1 - v));
    let hi = baseMs * (1 + v);
    return Math.round(randTri(lo, hi, baseMs));
}

function humanCoord(val, radius) {
    let r = Math.max(0, (radius !== undefined) ? radius : config.tapJitterPx);
    if (r === 0) return Math.round(val);
    if (!config.humanizeEnabled) return Math.round(val + random(-r, r));
    return Math.round(randTri(val - r, val + r, val));
}

// ============================================================================
// 2. ХРАНИЛИЩЕ, ПРОФИЛИ И СТАТИСТИКА (Storage)
// ============================================================================

const Storage = (function() {
    const db = storages.create(STORAGE_NAME);

    function cloneSettings(src) {
        let out = {};
        for (let k in DEFAULT_SETTINGS) {
            out[k] = (src && src[k] !== undefined) ? src[k] : DEFAULT_SETTINGS[k];
        }
        return out;
    }

    function applyInPlace(target, src) {
        for (let k in DEFAULT_SETTINGS) {
            target[k] = (src && src[k] !== undefined) ? src[k] : DEFAULT_SETTINGS[k];
        }
    }

    function starterProfiles() {
        return [
            {
                id: "prof_cap", name: "🔋 Разгон капа", mode: "AUTO",
                settings: cloneSettings({ cherryTarget: "BATTERY", autoFarmMinutes: 15, oledCurtainOpacity: 92 })
            },
            {
                id: "prof_gems", name: "💎 Фарм гемов", mode: "AUTO",
                settings: cloneSettings({ cherryTarget: "GEM", autoFarmMinutes: 10, oledCurtainEnabled: false })
            },
            {
                id: "prof_event", name: "🎄 Фарм Ивента", mode: "EVENT",
                settings: cloneSettings({ eventHybridBombMinutes: 15, oledCurtainOpacity: 92 })
            },
            {
                id: "prof_night", name: "🌙 Ночной OLED", mode: "AUTO",
                settings: cloneSettings({ oledCurtainOpacity: 100, hudDimOpacity: 20, sleepTimerMinutes: 240 })
            }
        ];
    }

    let profiles = db.get("profiles", null);
    let needSave = false;
    if (!profiles || !profiles.length) {
        profiles = starterProfiles();
        needSave = true;
    }
    for (let i = 0; i < profiles.length; i++) {
        profiles[i].settings = cloneSettings(profiles[i].settings);
        if (!profiles[i].mode) { profiles[i].mode = "AUTO"; needSave = true; }
    }
    if (needSave) db.put("profiles", profiles);

    let activeId = db.get("activeProfileId", profiles[0].id);

    function findProfile(id) {
        for (let i = 0; i < profiles.length; i++) {
            if (profiles[i].id === id) return profiles[i];
        }
        return null;
    }

    let activeProfile = findProfile(activeId) || profiles[0];
    activeId = activeProfile.id;
    const config = cloneSettings(activeProfile.settings);

    let savedLife = db.get("lifetimeStats", {});
    const lifetime = {};
    for (let k in DEFAULT_LIFETIME) {
        lifetime[k] = (savedLife && typeof savedLife[k] === "number") ? savedLife[k] : 0;
    }

    const defaultPos = {
        SIDE: { x: Math.round(10 * DENSITY), y: Math.round(230 * DENSITY) },
        TOP:  { x: Math.max(0, Math.round((SCREEN_W - 365 * DENSITY) / 2)), y: 0 },
        MINI: { x: Math.round(10 * DENSITY), y: Math.round(230 * DENSITY) }
    };

    return {
        getProfiles: () => profiles,
        findProfile: findProfile,
        getActiveProfile: () => activeProfile,
        getActiveId: () => activeId,
        getConfig: () => config,
        getLifetime: () => lifetime,
        cloneSettings: cloneSettings,
        createStarters: starterProfiles,
        saveProfiles: function() {
            db.put("profiles", profiles);
            db.put("activeProfileId", activeId);
        },
        syncActiveConfig: function() {
            activeProfile.settings = cloneSettings(config);
            this.saveProfiles();
        },
        resetActiveConfig: function() {
            applyInPlace(config, DEFAULT_SETTINGS);
            this.syncActiveConfig();
        },
        setActiveProfile: function(prof) {
            activeProfile = prof;
            activeId = prof.id;
            applyInPlace(config, prof.settings);
            this.saveProfiles();
        },
        saveLifetime: function() {
            db.put("lifetimeStats", lifetime);
        },
        resetLifetime: function() {
            for (let k in DEFAULT_LIFETIME) lifetime[k] = 0;
            this.saveLifetime();
        },
        getHudStyle: function() {
            let s = db.get("hudStyle_v27", "SIDE");
            return (s === "TOP" || s === "SIDE") ? s : "SIDE";
        },
        saveHudStyle: function(style) {
            db.put("hudStyle_v27", style);
        },
        getHudPos: function(kind) {
            let def = defaultPos[kind] || defaultPos.SIDE;
            if (kind === "TOP") return db.get("hudPos_TOP_v27", db.get("hudPos_v261", def));
            return db.get("hudPos_" + kind + "_v27", def);
        },
        saveHudPos: function(kind, x, y) {
            db.put("hudPos_" + kind + "_v27", { x: Math.round(x), y: Math.round(y) });
        },
        resetAllHudPos: function() {
            for (let k in defaultPos) db.put("hudPos_" + k + "_v27", defaultPos[k]);
        }
    };
})();

const config = Storage.getConfig();
const lifetimeStats = Storage.getLifetime();
state.currentMode = Storage.getActiveProfile().mode || "AUTO";
state.hudStyle = Storage.getHudStyle();

// ============================================================================
// 3. ЭКРАН, ПОЛНОЭКРАННАЯ ШТОРКА И ВИЗУАЛЬНАЯ ОТЛАДКА (Screen & DebugOverlay)
// ============================================================================

function applyFullscreenWindowFlags(view) {
    try {
        view.post(function() {
            try {
                let WM = android.view.WindowManager.LayoutParams;
                let root = view.getRootView();
                let lp = root.getLayoutParams();
                if (lp) {
                    lp.flags = lp.flags | WM.FLAG_LAYOUT_IN_SCREEN | WM.FLAG_LAYOUT_NO_LIMITS;
                    if (android.os.Build.VERSION.SDK_INT >= 28) {
                        lp.layoutInDisplayCutoutMode = (android.os.Build.VERSION.SDK_INT >= 30) ? 3 : 1;
                    }
                    lp.x = 0;
                    lp.y = 0;
                    lp.width = SCREEN_W;
                    lp.height = SCREEN_H;
                    context.getSystemService(android.content.Context.WINDOW_SERVICE).updateViewLayout(root, lp);
                }
            } catch (e) {}
        });
    } catch (e) {}
}

const DebugOverlay = (function() {
    let win = null;
    let tempHidden = false;
    let lastClick = null;
    let detectedOres = [];
    let statusLine = "Ожидание проверки экрана...";

    let pCircle = new android.graphics.Paint();
    pCircle.setAntiAlias(true);
    pCircle.setStyle(android.graphics.Paint.Style.STROKE);
    pCircle.setStrokeWidth(3);

    let pFill = new android.graphics.Paint();
    pFill.setAntiAlias(true);
    pFill.setStyle(android.graphics.Paint.Style.FILL);

    let pText = new android.graphics.Paint();
    pText.setAntiAlias(true);
    pText.setTextSize(26);
    pText.setFakeBoldText(true);

    let pBadge = new android.graphics.Paint();
    pBadge.setAntiAlias(true);
    pBadge.setStyle(android.graphics.Paint.Style.FILL);
    pBadge.setColor(colors.parseColor("#CC0F172A"));

    let pBadgeStroke = new android.graphics.Paint();
    pBadgeStroke.setAntiAlias(true);
    pBadgeStroke.setStyle(android.graphics.Paint.Style.STROKE);
    pBadgeStroke.setStrokeWidth(2);
    pBadgeStroke.setColor(colors.parseColor("#38BDF8"));

    let locArr = java.lang.reflect.Array.newInstance(java.lang.Integer.TYPE, 2);

    function drawPoint(canvas, ox, oy, pt, label, colorHex) {
        let x = pt.x - ox, y = pt.y - oy;
        pCircle.setColor(colors.parseColor(colorHex));
        canvas.drawCircle(x, y, 16, pCircle);
        pFill.setColor(colors.parseColor(colorHex));
        canvas.drawCircle(x, y, 5, pFill);
        pText.setColor(colors.parseColor(colorHex));
        pText.setTextSize(22);
        canvas.drawText(label, x + 20, y + 8, pText);
    }

    function drawBox(canvas, ox, oy, x1, y1, x2, y2, label, colorHex) {
        pCircle.setColor(colors.parseColor(colorHex));
        canvas.drawRect(x1 - ox, y1 - oy, x2 - ox, y2 - oy, pCircle);
        if (label) {
            pText.setColor(colors.parseColor(colorHex));
            pText.setTextSize(22);
            canvas.drawText(label, x1 - ox + 6, y1 - oy - 8, pText);
        }
    }

    function createWin() {
        if (win) return;
        win = floaty.rawWindow(<frame id="dbgWrap" w="*" h="*"><canvas id="dbgCanvas" w="*" h="*"/></frame>);
        win.setSize(SCREEN_W, SCREEN_H);
        win.setPosition(0, 0);
        win.setTouchable(false);
        applyFullscreenWindowFlags(win.dbgWrap);

        ui.run(() => {
            try {
                win.dbgCanvas.setMaxFps(10);
                win.dbgCanvas.on("draw", function(canvas) {
                    try {
                        canvas.drawColor(0, android.graphics.PorterDuff.Mode.CLEAR);
                        if (!state.debugOverlayEnabled || tempHidden) return;

                        win.dbgCanvas.getLocationOnScreen(locArr);
                        let ox = locArr[0] || 0;
                        let oy = locArr[1] || 0;

                        let bx1 = 40 - ox, by1 = 155 - oy, bx2 = 1400 - ox, by2 = 235 - oy;
                        canvas.drawRoundRect(new android.graphics.RectF(bx1, by1, bx2, by2), 14, 14, pBadge);
                        canvas.drawRoundRect(new android.graphics.RectF(bx1, by1, bx2, by2), 14, 14, pBadgeStroke);
                        pText.setColor(colors.parseColor(state.debugDryRun ? "#FBBF24" : "#38BDF8"));
                        pText.setTextSize(26);
                        let prefix = state.debugDryRun ? "[ТЕСТ БЕЗ КЛИКОВ] " : "[ОТЛАДКА] ";
                        canvas.drawText(prefix + statusLine, bx1 + 18, by1 + 50, pText);

                        if (state.currentMode === "EVENT") {
                            drawPoint(canvas, ox, oy, COORDS.eventButton, "Event", "#EC4899");
                            drawPoint(canvas, ox, oy, COORDS.eventCloseX, "CloseX", "#F87171");
                            drawPoint(canvas, ox, oy, COORDS.eventTabFight, "Fight", "#F472B6");
                            drawPoint(canvas, ox, oy, COORDS.eventSeasonalToggle, "Seasonal", "#FB923C");
                            drawBox(canvas, ox, oy, 115, 2740, 175, 2795, "FightZone", "#A855F7");
                            drawBox(canvas, ox, oy, 480, 740, 920, 1120, "SeasonalBody", "#FB923C");

                            const cols = [360, 1080];
                            for (let ci = 0; ci < cols.length; ci++) {
                                for (let r = 0; r < 11; r++) {
                                    let cx = cols[ci], cy = 862 + r * 138;
                                    let isOre = false;
                                    for (let k = 0; k < detectedOres.length; k++) {
                                        if (detectedOres[k].x === cx && detectedOres[k].y === cy) { isOre = true; break; }
                                    }
                                    drawBox(canvas, ox, oy, cx - 30, cy - 30, cx + 30, cy + 30,
                                        isOre ? "РУДА" : "", isOre ? "#22C55E" : "#64748B");
                                }
                            }
                        } else if (state.currentMode === "HOLD") {
                            drawPoint(canvas, ox, oy, COORDS.mineCenter, "Кирка", "#38BDF8");
                            drawPoint(canvas, ox, oy, COORDS.actionButton, "FIRE!", "#F87171");
                            if (config.holdTarget === "CUSTOM") {
                                drawPoint(canvas, ox, oy, { x: config.holdCustomX, y: config.holdCustomY }, "HoldTarget", "#FB923C");
                            }
                            drawPoint(canvas, ox, oy, COORDS.lootbugSpot, "Жук", "#A3E635");
                            drawPoint(canvas, ox, oy, COORDS.shopButton, "Магазин", "#2DD4BF");
                        } else {
                            drawPoint(canvas, ox, oy, COORDS.mineCenter, "Кирка", "#38BDF8");
                            drawPoint(canvas, ox, oy, COORDS.transmuterBomb, "Transmuter", "#60A5FA");
                            drawPoint(canvas, ox, oy, COORDS.bombOfPlenty, "Plenty", "#60A5FA");
                            drawPoint(canvas, ox, oy, COORDS.gemBomb, "Gem", "#C084FC");
                            drawPoint(canvas, ox, oy, COORDS.cherryBomb, "Cherry", "#F472B6");
                            drawPoint(canvas, ox, oy, COORDS.batteryBomb, "Battery", "#4ADE80");
                            drawPoint(canvas, ox, oy, COORDS.d20Bomb, "D20", "#FBBF24");
                            drawPoint(canvas, ox, oy, COORDS.infinityBomb, "Infinity", "#E879F9");
                            drawPoint(canvas, ox, oy, COORDS.chargeMagnet, "Magnet", "#2DD4BF");
                            drawPoint(canvas, ox, oy, COORDS.tabBombs, "TabBombs", "#94A3B8");
                            drawPoint(canvas, ox, oy, COORDS.tabItems, "TabItems", "#94A3B8");
                            drawPoint(canvas, ox, oy, COORDS.fireModeToggle, "FireToggle", "#FACC15");
                            drawPoint(canvas, ox, oy, COORDS.actionButton, "FIRE!", "#F87171");
                            drawPoint(canvas, ox, oy, COORDS.lootbugSpot, "Жук", "#A3E635");
                            drawPoint(canvas, ox, oy, COORDS.shopButton, "Магазин", "#2DD4BF");

                            drawBox(canvas, ox, oy, 1050, 2635, 1105, 2675, "FireIcon", "#FACC15");
                            drawBox(canvas, ox, oy, 1018, 2648, 1128, 2664, "BombTab", "#F87171");
                            drawBox(canvas, ox, oy, 1170, 3015, 1250, 3035, "Freebie", "#2DD4BF");
                            drawBox(canvas, ox, oy, 1135, 420, 1315, 2730, "ClaimScan", "#22C55E");
                        }

                        if (lastClick && (Date.now() - lastClick.at < 750)) {
                            let age = (Date.now() - lastClick.at) / 750;
                            let r = 18 + Math.round(age * 34);
                            let clr = lastClick.dry ? "#FBBF24" : "#EF4444";
                            pCircle.setColor(colors.parseColor(clr));
                            canvas.drawCircle(lastClick.x - ox, lastClick.y - oy, r, pCircle);
                            pText.setColor(colors.parseColor(clr));
                            pText.setTextSize(26);
                            canvas.drawText((lastClick.dry ? "◎ " : "⚡ ") + (lastClick.label || "Клик"),
                                lastClick.x - ox + 26, lastClick.y - oy - 14, pText);
                        }
                    } catch (e) {}
                });
            } catch (e) {}
        });
    }

    function destroyWin() {
        if (!win) return;
        try { win.close(); } catch (e) {}
        win = null;
    }

    return {
        sync: function() {
            if (state.debugOverlayEnabled) createWin();
            else destroyWin();
        },
        isVisibleNow: function() {
            return !!win && state.debugOverlayEnabled && !tempHidden;
        },
        setTempHidden: function(hide) {
            tempHidden = hide;
            if (!win) return;
            ui.run(() => {
                try { win.dbgCanvas.setVisibility(hide ? 8 : 0); } catch (e) {}
            });
        },
        recordClick: function(x, y, label, dry) {
            if (!state.debugOverlayEnabled) return;
            lastClick = { x: x, y: y, label: label, at: Date.now(), dry: !!dry };
        },
        setStatus: function(txt) {
            statusLine = txt;
        },
        setDetectedOres: function(list) {
            detectedOres = list || [];
        },
        close: destroyWin
    };
})();

const Screen = (function() {
    let curtain = floaty.rawWindow(<frame id="oledCurtain" w="*" h="*" bg="#F2000000" visibility="gone"/>);
    curtain.setSize(SCREEN_W, SCREEN_H);
    curtain.setPosition(0, 0);
    curtain.setTouchable(false);
    applyFullscreenWindowFlags(curtain.oledCurtain);

    let isDimmed = false;
    let savedBrightness = device.getBrightness();
    let savedBrightnessMode = device.getBrightnessMode();
    let tempHideDepth = 0;

    function opacityToHex(pct) {
        let a = Math.round(Math.max(50, Math.min(100, pct)) * 2.55).toString(16).toUpperCase();
        return "#" + (a.length < 2 ? "0" + a : a) + "000000";
    }

    function setCurtainVisible(show) {
        ui.run(() => {
            if (show) {
                curtain.oledCurtain.setBackgroundColor(colors.parseColor(opacityToHex(config.oledCurtainOpacity)));
                curtain.oledCurtain.setVisibility(0);
                applyFullscreenWindowFlags(curtain.oledCurtain);
            } else {
                curtain.oledCurtain.setVisibility(8);
            }
        });
    }

    function syncCurtain() {
        setCurtainVisible(!state.isPaused && config.oledCurtainEnabled && tempHideDepth === 0);
    }

    function rawCapture() {
        try {
            let img = captureScreen();
            if (!img || img.getWidth() < 1400 || img.getHeight() < 3060) return null;
            return img;
        } catch (e) {
            return null;
        }
    }

    return {
        syncCurtain: syncCurtain,
        dim: function() {
            if (!isDimmed) {
                savedBrightness = device.getBrightness();
                savedBrightnessMode = device.getBrightnessMode();
            }
            device.keepScreenOn();
            if (config.dimScreenEnabled) {
                device.setBrightnessMode(0);
                device.setBrightness(1);
                isDimmed = true;
            }
            syncCurtain();
        },
        restore: function() {
            setCurtainVisible(false);
            device.cancelKeepingAwake();
            if (isDimmed) {
                device.setBrightness(savedBrightness);
                device.setBrightnessMode(savedBrightnessMode);
                isDimmed = false;
            }
        },
        close: function() {
            this.restore();
            DebugOverlay.close();
            try { curtain.close(); } catch (e) {}
        },
        withCurtainHidden: function(fn) {
            let curtainWasOn = (!state.isPaused && config.oledCurtainEnabled);
            let dbgWasOn = DebugOverlay.isVisibleNow();
            tempHideDepth++;
            if (tempHideDepth === 1 && (curtainWasOn || dbgWasOn)) {
                if (curtainWasOn) setCurtainVisible(false);
                if (dbgWasOn) DebugOverlay.setTempHidden(true);
                sleep(160);
            }
            try {
                return fn(rawCapture);
            } finally {
                tempHideDepth--;
                if (tempHideDepth === 0) {
                    if (dbgWasOn) DebugOverlay.setTempHidden(false);
                    syncCurtain();
                }
            }
        },
        captureClean: function() {
            return this.withCurtainHidden(function(raw) {
                return raw();
            });
        }
    };
})();

// ============================================================================
// 4. ПЛАВАЮЩАЯ ПАНЕЛЬ HUD: БОКОВАЯ ПЛИТКА / ВЕРХНЯЯ С ВЫРЕЗОМ / МИНИ (Hud)
// ============================================================================

function formatDuration(secFloat) {
    let s = Math.max(0, Math.floor(secFloat));
    let h = Math.floor(s / 3600);
    let m = Math.floor((s % 3600) / 60);
    let sec = s % 60;
    return (h < 10 ? "0" + h : h) + ":" + (m < 10 ? "0" + m : m) + ":" + (sec < 10 ? "0" + sec : sec);
}

function formatMMSS(secFloat) {
    let s = Math.max(0, Math.floor(secFloat));
    let m = Math.floor(s / 60);
    let sec = s % 60;
    return (m < 10 ? "0" + m : m) + ":" + (sec < 10 ? "0" + sec : sec);
}

const Hud = (function() {
    function setRoundedBg(view, colorHex, radiusDp, strokeHex) {
        let gd = new android.graphics.drawable.GradientDrawable();
        gd.setColor(colors.parseColor(colorHex));
        gd.setCornerRadius((radiusDp || 10) * DENSITY);
        if (strokeHex) gd.setStroke(Math.round(DENSITY), colors.parseColor(strokeHex));
        view.setBackground(gd);
    }

    const WIDTH_SIDE_PX = Math.round(172 * DENSITY);
    const WIDTH_TOP_PX  = Math.round(365 * DENSITY);
    const WIDTH_MINI_PX = Math.round(102 * DENSITY);
    let activeWinWidthPx = WIDTH_SIDE_PX;

    let win = floaty.rawWindow(
        <frame id="rootBox">
            <vertical id="sideBox" w="172dp">
                <vertical id="sideMainCard" w="172dp" padding="5dp">
                    <horizontal w="*" h="24dp" gravity="center_vertical" marginBottom="3dp">
                        <text id="sDragHandle" text="⠿" textSize="13sp" textColor="#94A3B8" gravity="center" w="20dp" h="22dp"/>
                        <text id="sStatusDot" text="● ПАУЗА" textSize="9sp" textColor="#F59E0B" layout_weight="1" maxLines="1"/>
                        <button id="sBtnStyle" text="◧" textSize="10sp" textColor="#CBD5E1" gravity="center" w="24dp" h="20dp" padding="0dp" marginRight="2dp"/>
                        <button id="sBtnMin" text="—" textSize="10sp" textColor="#CBD5E1" gravity="center" w="24dp" h="20dp" padding="0dp"/>
                    </horizontal>
                    <horizontal w="*" h="26dp" gravity="center_vertical" marginBottom="3dp">
                        <button id="sBtnToggle" text="▶" textSize="11sp" textColor="#FFFFFF" gravity="center" w="36dp" h="24dp" padding="0dp" marginRight="3dp"/>
                        <button id="sBtnMode" text="🔄 Авто" textSize="9sp" textColor="#FFFFFF" gravity="center" layout_weight="1" h="24dp" padding="0dp" marginRight="3dp"/>
                        <button id="sBtnCurtain" text="🌑" textSize="10sp" textColor="#FFFFFF" gravity="center" w="32dp" h="24dp" padding="0dp"/>
                    </horizontal>
                    <horizontal w="*" h="26dp" gravity="center_vertical">
                        <button id="sBtnDrawer" text="📊" textSize="10sp" textColor="#FFFFFF" gravity="center" layout_weight="1" h="24dp" padding="0dp" marginRight="3dp"/>
                        <button id="sBtnProfiles" text="🎛" textSize="10sp" textColor="#FFFFFF" gravity="center" layout_weight="1" h="24dp" padding="0dp" marginRight="3dp"/>
                        <button id="sBtnSettings" text="⚙" textSize="10sp" textColor="#FFFFFF" gravity="center" layout_weight="1" h="24dp" padding="0dp" marginRight="3dp"/>
                        <button id="sBtnExit" text="✖" textSize="10sp" textColor="#FECACA" gravity="center" layout_weight="1" h="24dp" padding="0dp"/>
                    </horizontal>
                    <vertical id="sDrawerCard" w="*" marginTop="4dp" paddingTop="4dp">
                        <horizontal gravity="center_vertical" marginBottom="2dp">
                            <text id="sTxtProfile" text="📌 Профиль" textSize="9sp" textColor="#93C5FD" layout_weight="1" maxLines="1" ellipsize="end"/>
                            <text id="sTxtTimer" text="00:00:00" textSize="9sp" textColor="#E2E8F0"/>
                        </horizontal>
                        <text id="sTxtStats" text="Сессия: 💣0" textSize="9sp" textColor="#CBD5E1" maxLines="1" ellipsize="end" marginBottom="2dp"/>
                        <horizontal gravity="center_vertical">
                            <text id="sTxtAutoInfo" text="Режим" textSize="8sp" textColor="#5EEAD4" layout_weight="1" maxLines="1"/>
                            <text id="sTxtSleepInfo" text="" textSize="8sp" textColor="#FBBF24" visibility="gone"/>
                        </horizontal>
                        <frame id="sProgressBg" w="162dp" h="4dp" marginTop="3dp">
                            <view id="sProgressFill" w="0dp" h="4dp"/>
                        </frame>
                    </vertical>
                </vertical>
            </vertical>

            <horizontal id="miniBox" w="102dp" h="30dp" padding="3dp" gravity="center_vertical" visibility="gone">
                <text id="mDragHandle" text="⠿" textSize="13sp" textColor="#94A3B8" gravity="center" w="20dp" h="24dp"/>
                <button id="mBtnToggle" text="▶" textSize="11sp" textColor="#FFFFFF" gravity="center" w="36dp" h="24dp" padding="0dp" marginRight="3dp"/>
                <button id="mBtnExpand" text="⬜" textSize="10sp" textColor="#E2E8F0" gravity="center" w="34dp" h="24dp" padding="0dp"/>
            </horizontal>

            <vertical id="topBox" w="365dp" visibility="gone">
                <horizontal id="topBar" w="365dp" gravity="center_vertical">
                    <horizontal id="leftWing" w="152dp" h="28dp" padding="3dp" gravity="center_vertical">
                        <text id="tDragHandle" text="⠿" textSize="12sp" textColor="#94A3B8" gravity="center" w="18dp" h="22dp"/>
                        <button id="tBtnToggle" text="▶" textSize="10sp" textColor="#FFFFFF" gravity="center" w="30dp" h="22dp" padding="0dp" marginRight="2dp"/>
                        <button id="tBtnMode" text="💣 Фарм" textSize="9sp" textColor="#FFFFFF" gravity="center" layout_weight="1" h="22dp" padding="0dp" marginRight="2dp"/>
                        <button id="tBtnMin" text="—" textSize="9sp" textColor="#CBD5E1" gravity="center" w="20dp" h="22dp" padding="0dp"/>
                    </horizontal>
                    <view id="camGap" w="64dp" h="28dp"/>
                    <horizontal id="rightWing" w="149dp" h="28dp" padding="3dp" gravity="center_vertical">
                        <button id="tBtnCurtain" text="🌑" textSize="10sp" textColor="#FFFFFF" gravity="center" w="27dp" h="22dp" padding="0dp" marginRight="2dp"/>
                        <button id="tBtnDrawer" text="📊" textSize="10sp" textColor="#FFFFFF" gravity="center" w="27dp" h="22dp" padding="0dp" marginRight="2dp"/>
                        <button id="tBtnProfiles" text="🎛" textSize="10sp" textColor="#FFFFFF" gravity="center" w="27dp" h="22dp" padding="0dp" marginRight="2dp"/>
                        <button id="tBtnSettings" text="⚙" textSize="10sp" textColor="#FFFFFF" gravity="center" w="27dp" h="22dp" padding="0dp" marginRight="2dp"/>
                        <button id="tBtnExit" text="✖" textSize="10sp" textColor="#FECACA" gravity="center" w="27dp" h="22dp" padding="0dp"/>
                    </horizontal>
                </horizontal>
                <vertical id="tDrawerCard" w="365dp" padding="5dp" marginTop="2dp">
                    <horizontal gravity="center_vertical" marginBottom="2dp">
                        <text id="tStatusDot" text="● ПАУЗА" textSize="9sp" textColor="#F59E0B" marginRight="6dp"/>
                        <text id="tTxtProfile" text="📌 Профиль" textSize="9sp" textColor="#93C5FD" layout_weight="1" maxLines="1" ellipsize="end"/>
                        <text id="tTxtSleepInfo" text="" textSize="9sp" textColor="#FBBF24" visibility="gone" marginRight="8dp"/>
                        <text id="tTxtTimer" text="00:00:00" textSize="9sp" textColor="#E2E8F0"/>
                    </horizontal>
                    <horizontal gravity="center_vertical">
                        <text id="tTxtStats" text="Сессия: 💣0" textSize="9sp" textColor="#CBD5E1" layout_weight="1"/>
                        <text id="tTxtAutoInfo" text="Режим" textSize="9sp" textColor="#5EEAD4"/>
                    </horizontal>
                    <frame id="tProgressBg" w="355dp" h="4dp" marginTop="3dp">
                        <view id="tProgressFill" w="0dp" h="4dp"/>
                    </frame>
                </vertical>
            </vertical>
        </frame>
    );

    win.setTouchable(true);

    ui.run(() => {
        setRoundedBg(win.sideMainCard, "#E60F172A", 11, "#334155");
        setRoundedBg(win.sBtnStyle, "#1E293B", 6, "#475569");
        setRoundedBg(win.sBtnMin, "#1E293B", 6, "#475569");
        setRoundedBg(win.sBtnProfiles, "#475569", 7);
        setRoundedBg(win.sBtnSettings, "#334155", 7);
        setRoundedBg(win.sBtnExit, "#7F1D1D", 7, "#991B1B");
        setRoundedBg(win.sProgressBg, "#334155", 2);
        setRoundedBg(win.sProgressFill, "#14B8A6", 2);

        setRoundedBg(win.miniBox, "#E60F172A", 10, "#334155");
        setRoundedBg(win.mBtnExpand, "#334155", 7);

        setRoundedBg(win.leftWing, "#E60F172A", 10, "#334155");
        setRoundedBg(win.rightWing, "#E60F172A", 10, "#334155");
        setRoundedBg(win.tDrawerCard, "#E60F172A", 10, "#334155");
        setRoundedBg(win.tBtnMin, "#1E293B", 6, "#475569");
        setRoundedBg(win.tBtnProfiles, "#475569", 7);
        setRoundedBg(win.tBtnSettings, "#334155", 7);
        setRoundedBg(win.tBtnExit, "#7F1D1D", 7, "#991B1B");
        setRoundedBg(win.tProgressBg, "#334155", 2);
        setRoundedBg(win.tProgressFill, "#14B8A6", 2);
    });

    function getActivePosKind() {
        return state.isHudMinimized ? "MINI" : state.hudStyle;
    }

    function clampPos(x, y, wPx) {
        let maxX = Math.max(0, SCREEN_W - wPx);
        let maxY = Math.max(0, SCREEN_H - Math.round(60 * DENSITY));
        return {
            x: Math.max(0, Math.min(maxX, Math.round(x))),
            y: Math.max(0, Math.min(maxY, Math.round(y)))
        };
    }

    function wakeHud() {
        state.hudBrightUntilMs = Date.now() + 3000;
        if (state.isHudCurrentlyDim) {
            state.isHudCurrentlyDim = false;
            ui.run(() => { try { win.rootBox.setAlpha(1.0); } catch (e) {} });
        }
    }

    function attachDrag(handleView) {
        let sx = 0, sy = 0, wx = 0, wy = 0;
        handleView.setOnTouchListener((v, ev) => {
            let act = ev.getAction();
            if (act === ev.ACTION_DOWN) {
                wakeHud();
                sx = ev.getRawX(); sy = ev.getRawY();
                wx = win.getX(); wy = win.getY();
            } else if (act === ev.ACTION_MOVE) {
                let p = clampPos(wx + (ev.getRawX() - sx), wy + (ev.getRawY() - sy), activeWinWidthPx);
                win.setPosition(p.x, p.y);
            } else if (act === ev.ACTION_UP) {
                let p = clampPos(win.getX(), win.getY(), activeWinWidthPx);
                win.setPosition(p.x, p.y);
                Storage.saveHudPos(getActivePosKind(), p.x, p.y);
            }
            return true;
        });
    }

    attachDrag(win.sDragHandle);
    attachDrag(win.mDragHandle);
    attachDrag(win.tDragHandle);

    let lastFillColor = "";
    let lastSideFillW = -1;
    let lastTopFillW = -1;

    function applyLayoutState() {
        let kind = getActivePosKind();
        activeWinWidthPx = (kind === "MINI") ? WIDTH_MINI_PX : (kind === "TOP" ? WIDTH_TOP_PX : WIDTH_SIDE_PX);
        let saved = Storage.getHudPos(kind);
        let pos = clampPos(saved.x, saved.y, activeWinWidthPx);

        ui.run(() => {
            win.sideBox.setVisibility((kind === "SIDE") ? 0 : 8);
            win.miniBox.setVisibility((kind === "MINI") ? 0 : 8);
            win.topBox.setVisibility((kind === "TOP") ? 0 : 8);
            win.setSize(activeWinWidthPx, -2);
            win.setPosition(pos.x, pos.y);
        });
    }

    function buildStatsLine() {
        let s = state.stats, l = lifetimeStats;
        let isEventPhase = (state.currentMode === "EVENT" && state.eventHybridPhase === "EVENT");
        let isHold = (state.currentMode === "HOLD");
        if (state.statsTab === 1) {
            if (s.activeMs < 5000) return "Темп/ч: расчёт...";
            let h = s.activeMs / 3600000;
            let r = (n) => Math.round(n / h);
            if (isHold) return "Темп/ч: ✋" + r(s.holdCycles) + "  🪲" + r(s.lootbugs) + "  🎁" + r(s.freebies);
            return isEventPhase
                ? ("Темп/ч: 🎄" + r(s.eventOres) + "  🪲" + r(s.lootbugs) + "  🎁" + r(s.freebies))
                : ("Темп/ч: 💣" + r(s.farmThrows) + " (⛏" + r(s.farmFinished) + ")  ⚡" + r(s.chargeCycles));
        }
        if (state.statsTab === 2) {
            if (isHold) return "Всего: ✋" + l.holdCycles + "  🪲" + l.lootbugs + "  🎁" + l.freebies;
            return isEventPhase
                ? ("Всего: 🎄" + l.eventOres + "  🪲" + l.lootbugs + "  🎁" + l.freebies)
                : ("Всего: 💣" + l.farmThrows + " (⛏" + l.farmFinished + ")  ⚡" + l.chargeCycles);
        }
        if (isHold) return "Сессия: ✋" + s.holdCycles + "  🪲" + s.lootbugs + "  🎁" + s.freebies;
        return isEventPhase
            ? ("Сессия: 🎄" + s.eventOres + "  🪲" + s.lootbugs + "  🎁" + s.freebies)
            : ("Сессия: 💣" + s.farmThrows + " (⛏" + s.farmFinished + ")  ⚡" + s.chargeCycles + "  🪲" + s.lootbugs);
    }

    applyLayoutState();

    return {
        win: win,
        wake: wakeHud,
        applyLayout: applyLayoutState,
        syncDim: function() {
            let wantDim = !state.isPaused && config.hudDimEnabled && (Date.now() >= state.hudBrightUntilMs);
            if (wantDim !== state.isHudCurrentlyDim) {
                state.isHudCurrentlyDim = wantDim;
                let alpha = wantDim ? Math.max(0.15, Math.min(1, config.hudDimOpacity / 100)) : 1.0;
                ui.run(() => { try { win.rootBox.setAlpha(alpha); } catch (e) {} });
            }
        },
        setHudStyle: function(style) {
            state.hudStyle = style;
            state.isHudMinimized = false;
            Storage.saveHudStyle(style);
            applyLayoutState();
            this.updateTelemetry();
        },
        setMinimized: function(min) {
            state.isHudMinimized = min;
            applyLayoutState();
        },
        setDrawerOpen: function(open) {
            state.isDrawerOpen = open;
            ui.run(() => {
                win.sDrawerCard.setVisibility(open ? 0 : 8);
                win.tDrawerCard.setVisibility(open ? 0 : 8);
                setRoundedBg(win.sBtnDrawer, open ? "#0284C7" : "#334155", 7);
                setRoundedBg(win.tBtnDrawer, open ? "#0284C7" : "#334155", 7);
            });
        },
        updateCurtainBtn: function() {
            ui.run(() => {
                let txt = config.oledCurtainEnabled ? "🌑" : "☀";
                let bg = config.oledCurtainEnabled ? "#312E81" : "#334155";
                let stroke = config.oledCurtainEnabled ? "#6366F1" : null;
                win.sBtnCurtain.setText(txt);
                win.tBtnCurtain.setText(txt);
                setRoundedBg(win.sBtnCurtain, bg, 7, stroke);
                setRoundedBg(win.tBtnCurtain, bg, 7, stroke);
            });
        },
        updateModeBtn: function() {
            ui.run(() => {
                const map = {
                    FARM:   { text: "💣 Фарм",   bg: "#2563EB" },
                    CHARGE: { text: "⚡ Заряд",  bg: "#7C3AED" },
                    AUTO:   { text: "🔄 Авто",   bg: "#0D9488" },
                    EVENT:  { text: "🎄 Ивент",  bg: "#BE185D" },
                    HOLD:   { text: "✋ Удерж.", bg: "#EA580C" }
                };
                let m = map[state.currentMode] || map.AUTO;
                win.sBtnMode.setText(m.text);
                win.tBtnMode.setText(m.text);
                setRoundedBg(win.sBtnMode, m.bg, 7);
                setRoundedBg(win.tBtnMode, m.bg, 7);
            });
            this.updateTelemetry();
        },
        setPausedUI: function(paused) {
            ui.run(() => {
                let dotTxt = paused ? "● ПАУЗА" : "● РАБОТА";
                let dotClr = colors.parseColor(paused ? "#F59E0B" : "#10B981");
                let btnTxt = paused ? "▶" : "⏸";
                let btnBg  = paused ? "#D97706" : "#059669";

                win.sStatusDot.setText(dotTxt);
                win.sStatusDot.setTextColor(dotClr);
                win.tStatusDot.setText(dotTxt);
                win.tStatusDot.setTextColor(dotClr);

                win.sBtnToggle.setText(btnTxt);
                win.mBtnToggle.setText(btnTxt);
                win.tBtnToggle.setText(btnTxt);
                setRoundedBg(win.sBtnToggle, btnBg, 7);
                setRoundedBg(win.mBtnToggle, btnBg, 7);
                setRoundedBg(win.tBtnToggle, btnBg, 7);
            });
        },
        updateTelemetry: function() {
            ui.run(() => {
                let profName = "📌 " + Storage.getActiveProfile().name;
                let timerTxt = formatDuration(state.stats.activeMs / 1000);
                let statsTxt = buildStatsLine();

                win.sTxtProfile.setText(profName);
                win.tTxtProfile.setText(profName);
                win.sTxtTimer.setText(timerTxt);
                win.tTxtTimer.setText(timerTxt);
                win.sTxtStats.setText(statsTxt);
                win.tTxtStats.setText(statsTxt);

                if (config.sleepTimerMinutes > 0) {
                    let rem = Math.max(0, (config.sleepTimerMinutes * 60000 - state.sleepElapsedMs) / 1000);
                    let icon = (config.sleepAction === "EXIT") ? "🌙✖ " : (config.sleepAction === "PROFILE" ? "🌙➡ " : "🌙 ");
                    let sleepStr = icon + formatDuration(rem);
                    win.sTxtSleepInfo.setText(sleepStr);
                    win.tTxtSleepInfo.setText(sleepStr);
                    win.sTxtSleepInfo.setVisibility(0);
                    win.tTxtSleepInfo.setVisibility(0);
                } else {
                    win.sTxtSleepInfo.setVisibility(8);
                    win.tTxtSleepInfo.setVisibility(8);
                }

                let pct = 0, fillColor = "#3B82F6", infoText = "";
                if (state.currentMode === "AUTO") {
                    let targetMs = Math.max(1, config.autoFarmMinutes) * 60000;
                    if (state.autoPhase === "FARM") {
                        pct = Math.min(1, state.autoFarmElapsedMs / targetMs);
                        fillColor = "#14B8A6";
                        infoText = "⏳ Сброс: " + formatMMSS(Math.max(0, (targetMs - state.autoFarmElapsedMs) / 1000));
                    } else {
                        pct = 1;
                        fillColor = "#A855F7";
                        infoText = "⚡ Сброс (" + (state.autoChargeDone + 1) + "/" + config.autoChargeCycles + ")";
                    }
                } else if (state.currentMode === "EVENT") {
                    pct = 1;
                    fillColor = "#EC4899";
                    if (config.eventHybridBombMinutes > 0) {
                        let targetMs = config.eventHybridBombMinutes * 60000;
                        if (state.eventHybridPhase === "EVENT") {
                            pct = Math.min(1, state.eventElapsedMs / targetMs);
                            infoText = "⏳ Бомбы: " + formatMMSS(Math.max(0, (targetMs - state.eventElapsedMs) / 1000));
                        } else {
                            fillColor = "#A855F7";
                            infoText = "⚡ Сброс (" + (state.eventChargeDone + 1) + "/" + config.autoChargeCycles + ")";
                        }
                    } else {
                        infoText = "🎄 Ивент 24/7";
                    }
                } else if (state.currentMode === "HOLD") {
                    pct = 1;
                    fillColor = "#EA580C";
                    let tName = (config.holdTarget === "FIRE") ? "Огонь" : (config.holdTarget === "CUSTOM" ? "Точка" : "Кирка");
                    infoText = "✋ " + tName + (config.holdMethod === "HOLD" ? " (заж.)" : " (клики)");
                } else {
                    infoText = (state.currentMode === "FARM") ? "Фарм (Slow)" : "Зарядка (All)";
                }

                if (state.debugDryRun) infoText = "🚫 ТЕСТ | " + infoText;
                win.sTxtAutoInfo.setText(infoText);
                win.tTxtAutoInfo.setText(infoText);

                if (lastFillColor !== fillColor) {
                    setRoundedBg(win.sProgressFill, fillColor, 2);
                    setRoundedBg(win.tProgressFill, fillColor, 2);
                    lastFillColor = fillColor;
                }

                let sMaxW = win.sProgressBg.getWidth() || Math.round(162 * DENSITY);
                let sTargetW = Math.round(sMaxW * pct);
                if (lastSideFillW !== sTargetW) {
                    let lpS = win.sProgressFill.getLayoutParams();
                    lpS.width = sTargetW;
                    win.sProgressFill.setLayoutParams(lpS);
                    lastSideFillW = sTargetW;
                }

                let tMaxW = win.tProgressBg.getWidth() || Math.round(355 * DENSITY);
                let tTargetW = Math.round(tMaxW * pct);
                if (lastTopFillW !== tTargetW) {
                    let lpT = win.tProgressFill.getLayoutParams();
                    lpT.width = tTargetW;
                    win.tProgressFill.setLayoutParams(lpT);
                    lastTopFillW = tTargetW;
                }
            });
        },
        close: function() {
            try { win.close(); } catch (e) {}
        }
    };
})();

// ============================================================================
// 5. КОМПЬЮТЕРНОЕ ЗРЕНИЕ (Vision)
// ============================================================================

const Vision = (function() {
    function isRed(c) {
        return colors.red(c) > 130 && colors.green(c) < 55 && colors.blue(c) < 65;
    }
    function isWhite(c) {
        return colors.red(c) > 195 && colors.green(c) > 205 && colors.blue(c) > 215;
    }
    function isDark(c) {
        return colors.red(c) < 35 && colors.green(c) < 35 && colors.blue(c) < 35;
    }
    function isCharcoal(c) {
        let r = colors.red(c), g = colors.green(c), b = colors.blue(c);
        return r >= 15 && r <= 45 && g >= 15 && g <= 45 && b >= 20 && b <= 55;
    }

    function isBombTabOpen(img) {
        if (!img) return false;
        return isRed(images.pixel(img, 1025, 2655)) || isRed(images.pixel(img, 1120, 2655));
    }

    function detectFireMode(img) {
        if (!isBombTabOpen(img)) return "UNKNOWN";
        let white = 0, yGreen = 0, dGreen = 0;
        for (let y = 2635; y <= 2675; y += 2) {
            for (let x = 1050; x <= 1105; x += 2) {
                let c = images.pixel(img, x, y);
                let r = colors.red(c), g = colors.green(c), b = colors.blue(c);
                if (r > 230 && g > 230 && b > 230) white++;
                else if (g > 160 && r > 140 && b < 210) yGreen++;
                else if ((g - r) > 12 && g < 165 && g > 25) dGreen++;
            }
        }
        if (white > 25) return "NORMAL";
        if (yGreen > 55) return "ALL";
        if (dGreen >= 12) return "SLOW";
        return "UNKNOWN";
    }

    function isEventOpen(img) {
        if (!img) return false;
        if (!isWhite(images.pixel(img, COORDS.eventCloseX.x, COORDS.eventCloseX.y)) ||
            !isRed(images.pixel(img, 845, COORDS.eventCloseX.y))) {
            return false;
        }
        if (!isRed(images.pixel(img, 720, 2770))) return false;

        const tabLabelXs = [80, 368, 656, 944, 1232];
        let darkTabs = 0;
        for (let i = 0; i < tabLabelXs.length; i++) {
            if (isDark(images.pixel(img, tabLabelXs[i], 2830))) darkTabs++;
        }
        return darkTabs >= 4;
    }

    function isEventFightOpen(img) {
        if (!img) return false;
        let maxVal = 0;
        for (let y = 2740; y <= 2795; y += 11) {
            for (let x = 115; x <= 175; x += 12) {
                let c = images.pixel(img, x, y);
                let m = Math.max(colors.red(c), colors.green(c), colors.blue(c));
                if (m > maxVal) maxVal = m;
            }
        }
        return maxVal <= 165;
    }

    function isEventSeasonalExpanded(img) {
        if (!isEventOpen(img) || !isEventFightOpen(img)) return false;
        if (!isRed(images.pixel(img, 1220, 628))) return false;
        const pts = [[600, 755], [800, 755], [500, 1100], [720, 1100], [900, 1100]];
        for (let i = 0; i < pts.length; i++) {
            if (!isCharcoal(images.pixel(img, pts[i][0], pts[i][1]))) return false;
        }
        return true;
    }

    function isLootbugOpen(img) {
        return !!img &&
               isWhite(images.pixel(img, COORDS.lootbugCloseBotX.x, COORDS.lootbugCloseBotX.y)) &&
               isRed(images.pixel(img, 660, COORDS.lootbugCloseBotX.y)) &&
               isWhite(images.pixel(img, COORDS.lootbugCloseTopX.x, COORDS.lootbugCloseTopX.y)) &&
               isRed(images.pixel(img, 1200, COORDS.lootbugCloseTopX.y));
    }

    function isShopOpen(img) {
        if (!img || isEventOpen(img)) return false;
        if (isRed(images.pixel(img, 720, 2770))) return false;
        return isWhite(images.pixel(img, COORDS.shopCloseX.x, COORDS.shopCloseX.y)) &&
               isRed(images.pixel(img, 845, COORDS.shopCloseX.y));
    }

    function isCloseXAt(img, cx, cy) {
        if (!isWhite(images.pixel(img, cx, cy))) return false;
        if (isWhite(images.pixel(img, cx, cy - 18)) ||
            isWhite(images.pixel(img, cx - 18, cy)) ||
            isWhite(images.pixel(img, cx + 18, cy))) return false;
        return isWhite(images.pixel(img, cx - 15, cy - 15)) &&
               isWhite(images.pixel(img, cx + 15, cy - 15)) &&
               isWhite(images.pixel(img, cx - 15, cy + 15)) &&
               isWhite(images.pixel(img, cx + 15, cy + 15)) &&
               isRed(images.pixel(img, cx, cy - 28)) &&
               isRed(images.pixel(img, cx, cy + 28)) &&
               isRed(images.pixel(img, cx - 32, cy)) &&
               isRed(images.pixel(img, cx + 32, cy));
    }

    function findAnyCloseX(img) {
        if (!img) return null;
        const quick = [
            COORDS.shopCloseX, COORDS.lootbugCloseBotX, COORDS.lootbugCloseTopX,
            { x: 720, y: 2944 }, { x: 720, y: 2964 }, { x: 1237, y: 693 }
        ];
        for (let i = 0; i < quick.length; i++) {
            if (isCloseXAt(img, quick[i].x, quick[i].y)) return quick[i];
        }
        for (let y = 360; y <= 3030; y += 8) {
            for (let x = 60; x <= 1380; x += 8) {
                if (x >= 950 && y >= 2580) continue;
                if (isCloseXAt(img, x, y)) return { x: x, y: y };
            }
        }
        return null;
    }

    function hasFreebieBadge(img) {
        if (!img) return false;
        let hits = 0;
        const xs = [1180, 1210, 1240];
        for (let i = 0; i < xs.length; i++) {
            let c = images.pixel(img, xs[i], 3025);
            let r = colors.red(c), g = colors.green(c), b = colors.blue(c);
            if (r < 55 && (g - r) > 20 && (b - r) > 20) hits++;
        }
        return hits >= 2;
    }

    function isClaimGreen(c) {
        let r = colors.red(c), g = colors.green(c), b = colors.blue(c);
        return r < 75 && g > 145 && b < 115 && (g - r) > 85;
    }

    function findClaimButton(img) {
        if (!img) return null;
        for (let y = 420; y <= 2730; y += 12) {
            for (let x = 1135; x <= 1315; x += 12) {
                if (isClaimGreen(images.pixel(img, x, y)) &&
                    isClaimGreen(images.pixel(img, x + 15, y + 15)) &&
                    isClaimGreen(images.pixel(img, x + 15, y + 40))) {
                    return { x: Math.min(1300, x + 70), y: Math.min(2740, y + 40) };
                }
            }
        }
        return null;
    }

    function hasEventOreAt(img, cx, cy) {
        let blk = 0;
        for (let dy = -30; dy <= 30; dy += 10) {
            for (let dx = -30; dx <= 30; dx += 10) {
                if (isDark(images.pixel(img, cx + dx, cy + dy)) && ++blk >= 3) return true;
            }
        }
        return false;
    }

    function scanEventOres(img) {
        let ores = [];
        if (!img) return ores;
        const cols = [360, 1080];
        for (let ci = 0; ci < cols.length; ci++) {
            for (let r = 0; r < 11; r++) {
                let cy = 862 + r * 138;
                if (hasEventOreAt(img, cols[ci], cy)) ores.push({ x: cols[ci], y: cy });
            }
        }
        return ores;
    }

    function updateDebugFromImage(img) {
        if (!state.debugOverlayEnabled) return;
        if (!img) {
            DebugOverlay.setStatus("Нет кадра экрана");
            return;
        }
        if (state.currentMode === "EVENT") {
            let ev = isEventOpen(img);
            let fg = ev && isEventFightOpen(img);
            let ss = fg && isEventSeasonalExpanded(img);
            let ores = fg ? scanEventOres(img) : [];
            DebugOverlay.setDetectedOres(ores);
            DebugOverlay.setStatus("Ивент:" + (ev ? "ДА" : "НЕТ") +
                " | Fight:" + (fg ? "ДА" : "НЕТ") +
                " | Seas:" + (ss ? "ОТКР" : "СВРН") +
                " | Руд:" + ores.length);
        } else {
            let bt = isBombTabOpen(img);
            let fm = detectFireMode(img);
            let fb = hasFreebieBadge(img);
            let lb = isLootbugOpen(img);
            let sh = isShopOpen(img);
            DebugOverlay.setDetectedOres([]);
            DebugOverlay.setStatus("Бомбы:" + (bt ? "ДА" : "НЕТ") +
                " | Огонь:" + fm +
                " | Freebie:" + (fb ? "ДА" : "НЕТ") +
                " | Жук:" + (lb ? "ДА" : "НЕТ") +
                " | Маг:" + (sh ? "ДА" : "НЕТ"));
        }
    }

    return {
        isBombTabOpen: isBombTabOpen,
        detectFireMode: detectFireMode,
        isEventOpen: isEventOpen,
        isEventFightOpen: isEventFightOpen,
        isEventSeasonalExpanded: isEventSeasonalExpanded,
        isLootbugOpen: isLootbugOpen,
        isBuyCheckedActive: (img) => !!img && isRed(images.pixel(img, 530, 1435)),
        isShopOpen: isShopOpen,
        findAnyCloseX: findAnyCloseX,
        hasFreebieBadge: hasFreebieBadge,
        findClaimButton: findClaimButton,
        hasEventOreAt: hasEventOreAt,
        scanEventOres: scanEventOres,
        updateDebugFromImage: updateDebugFromImage
    };
})();

// ============================================================================
// 6. ИГРОВАЯ ЛОГИКА И ДЕЙСТВИЯ (Runners)
// ============================================================================

const Runners = (function() {
    function tapPoint(x, y, holdOverrideMs, label, ignorePause, jitter) {
        if (!ignorePause && state.isPaused) return false;
        if (!Engine.isGameForeground(!ignorePause, false)) return false;
        let rx = humanCoord(x, jitter);
        let ry = humanCoord(y, jitter);
        if (state.debugDryRun) {
            DebugOverlay.recordClick(rx, ry, label || "", true);
            return true;
        }
        DebugOverlay.recordClick(rx, ry, label || "", false);
        let hold = (holdOverrideMs !== undefined && holdOverrideMs !== null) ? holdOverrideMs : config.tapHoldMs;
        if (hold > 0) {
            press(rx, ry, humanMs(hold, 18));
        } else {
            click(rx, ry);
        }
        return true;
    }

    function safeClick(pt, ignorePause, label, holdOverrideMs) {
        return tapPoint(pt.x, pt.y, holdOverrideMs, label, ignorePause, config.tapJitterPx);
    }

    function rawPress(x, y, ms, label, jitter) {
        let rx = humanCoord(x, jitter);
        let ry = humanCoord(y, jitter);
        if (state.debugDryRun) {
            DebugOverlay.recordClick(rx, ry, label || "Удерж.", true);
            return true;
        }
        DebugOverlay.recordClick(rx, ry, label || "Удерж.", false);
        press(rx, ry, humanMs(ms, 40));
        return true;
    }

    function rawSwipe(x1, y1, x2, y2, ms, label) {
        if (state.debugDryRun) {
            DebugOverlay.recordClick(x1, y1, label || "Свайп", true);
            return true;
        }
        DebugOverlay.recordClick(x1, y1, label || "Свайп", false);
        swipe(x1 + random(-5, 5), y1 + random(-5, 5), x2 + random(-5, 5), y2 + random(-5, 5), humanMs(ms, 120));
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
                sleep(humanMs(360, 260));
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
            sleep(humanMs(280, 200));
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
            sleep(humanMs(500, 350));
            curImg = rawCapture();
        }

        let claimPos = Vision.findClaimButton(curImg);
        for (let i = 0; i < 4 && !claimPos && !state.isPaused; i++) {
            if (!Engine.isGameForeground(true, true)) return curImg;
            rawSwipe(720, 2000, 720, 850, 320, "Скролл вниз");
            sleep(humanMs(380, 260));
            claimPos = Vision.findClaimButton(rawCapture());
        }
        for (let i = 0; i < 6 && !claimPos && !state.isPaused; i++) {
            if (!Engine.isGameForeground(true, true)) return curImg;
            rawSwipe(720, 900, 720, 2100, 320, "Скролл вверх");
            sleep(humanMs(380, 260));
            claimPos = Vision.findClaimButton(rawCapture());
        }

        if (claimPos && !state.isPaused) {
            if (safeClick(claimPos, false, "Claim!")) {
                sleep(humanMs(480, 340));
                state.stats.freebies++;
                lifetimeStats.freebies++;
                state.lastFireSyncCheck = 0;
                toast("🎁 Freebie Pack забран!");
            }
        }

        curImg = rawCapture();
        for (let c = 0; c < 2 && Vision.isShopOpen(curImg) && !state.isPaused; c++) {
            safeClick(COORDS.shopCloseX, false, "Закр.Маг");
            sleep(humanMs(380, 260));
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
            if (!state.debugDryRun) sleep(humanMs(300, 220));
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
        sleep(humanMs(config.clickDelay, 20));
        if (config.chargeFireHoldEnabled) {
            if (state.isPaused || !isChargeActive()) return false;
            if (!Engine.isGameForeground(true, false)) return false;
            rawPress(COORDS.actionButton.x, COORDS.actionButton.y, config.chargeFireHoldMs, "Заж.Огня", config.tapJitterPx);
            sleep(humanMs(config.clickDelay, 20));
            return true;
        }
        for (let i = 0; i < times; i++) {
            if (state.isPaused || !isChargeActive()) return false;
            if (!safeClick(COORDS.actionButton, false, "Выстрел")) return false;
            sleep(humanMs(config.clickDelay, 20));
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
            if (config.farmFinishTapDelayMs > 0) sleep(humanMs(config.farmFinishTapDelayMs, 0));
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
        if (d > 0) sleep(humanMs(d, 0));
        if (state.isPaused || !safeClick(COORDS.actionButton, false, "FIRE", fastHold)) return;
        if (d > 0) sleep(humanMs(d, 0));
        if (state.isPaused || !safeClick(COORDS.bombOfPlenty, false, "Plenty", fastHold)) return;
        if (d > 0) sleep(humanMs(d, 0));
        if (state.isPaused || !safeClick(COORDS.actionButton, false, "FIRE", fastHold)) return;

        state.stats.farmThrows++;
        lifetimeStats.farmThrows++;

        if (config.farmFinishOresEnabled) {
            let preTapWait = Math.min(config.floorRespawnDelay, 120);
            if (preTapWait > 0) sleep(humanMs(preTapWait, 0));
            finishOres();
            let restWait = Math.max(0, config.floorRespawnDelay - preTapWait);
            if (restWait > 0) sleep(humanMs(restWait, 0));
        } else if (config.floorRespawnDelay > 0) {
            sleep(humanMs(config.floorRespawnDelay, 0));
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
                sleep(humanMs(250, 160));
                if (!state.isPaused && isChargeActive() && safeClick(COORDS.chargeMagnet, false, "Magnet")) {
                    sleep(humanMs(150, 90));
                    for (let i = 0; i < config.magnetClicks && !state.isPaused && isChargeActive(); i++) {
                        safeClick(COORDS.actionButton, false, "Магнит!");
                        sleep(humanMs(130, 70));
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

        sleep(humanMs(200, 80));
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
            if (config.holdGapMs > 0) sleep(humanMs(config.holdGapMs, 10));
        } else {
            if (!tapPoint(pt.x, pt.y, config.tapHoldMs, lbl, false, jit)) return;
            if (!state.debugDryRun) {
                state.stats.holdCycles++;
                lifetimeStats.holdCycles++;
            }
            if (config.holdGapMs > 0) sleep(humanMs(config.holdGapMs, 10));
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
            sleep(humanMs(60, 30));
            let sw2 = false;
            if (!state.isPaused && Engine.isGameForeground(true, false)) {
                sw2 = rawSwipe(1080, 2255, 1080, 850, 500, "Колонка 2");
            }
            let gained = (sw1 ? 1 : 0) + (sw2 ? 1 : 0);
            state.stats.eventOres += gained;
            lifetimeStats.eventOres += gained;
            sleep(humanMs(config.eventLoopDelayMs, 80));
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
                sleep(humanMs(60, 30));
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
                        sleep(humanMs(25, 12));
                    } else {
                        ok = safeClick(pt, false, "Руда");
                        sleep(humanMs(45, 20));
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
        sleep(humanMs(delay, 80));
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

// ============================================================================
// 7. ДВИЖОК И НАСТРОЙКИ С ХЛЕБНЫМИ КРОШКАМИ (Engine & Menus)
// ============================================================================

const Engine = (function() {
    let lastFgPkg = "";
    let lastFgCheckAt = 0;

    return {
        resetFgCache: function() {
            lastFgCheckAt = 0;
            lastFgPkg = "";
        },
        isGameForeground: function(autoPause, forceFresh) {
            if (!config.safetyCheckEnabled) return true;
            let now = Date.now();
            if (!forceFresh && (now - lastFgCheckAt < 450) && lastFgPkg === GAME_PACKAGE) {
                return true;
            }
            let pkg = currentPackage();
            lastFgCheckAt = now;
            lastFgPkg = pkg;
            if (pkg === GAME_PACKAGE) return true;
            if (pkg === context.getPackageName()) {
                sleep(250);
                pkg = currentPackage();
                lastFgCheckAt = Date.now();
                lastFgPkg = pkg;
                if (pkg === GAME_PACKAGE) return true;
            }
            if (autoPause && !state.isPaused) {
                Engine.setPaused(true);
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
        },
        toggleRun: function() {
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

            if (syncFire && !state.debugDryRun) {
                let gen = ++state.fireSyncGeneration;
                threads.start(function() {
                    try {
                        if (gen !== state.fireSyncGeneration || !Engine.isGameForeground(false, true)) return;
                        if (newMode === "EVENT") return toast("Режим: 🎄 Ивент");
                        if (newMode === "HOLD") return toast("Режим: ✋ Удержание");
                        let wanted = (newMode === "CHARGE") ? "ALL" : "SLOW";
                        if (Runners.ensureFireMode(wanted, true)) {
                            toast("Режим: " + newMode + " (Fire " + wanted + ")");
                        }
                    } catch (e) {
                        console.error(e);
                    }
                });
            }
        },
        exitApp: function() {
            Storage.saveLifetime();
            Screen.close();
            Hud.close();
            exit();
        }
    };
})();

const Menus = (function() {
    const modeLabel = (m) => ({ FARM: "💣 Фарм", CHARGE: "⚡ Зарядка", AUTO: "🔄 Авто-цикл", EVENT: "🎄 Ивент", HOLD: "✋ Удержание" }[m] || m);
    const cherryLabel = (t) => ({ GEM: "💎 Gem", D20: "🎲 D20", BATTERY: "🔋 Battery" }[t || config.cherryTarget]);
    const holdTargetLabel = () => ({ MINE: "⛏ Центр шахты", FIRE: "🔥 Кнопка огня", CUSTOM: "📍 " + config.holdCustomX + ", " + config.holdCustomY }[config.holdTarget] || "⛏ Центр шахты");
    const sleepActionLabel = () => {
        if (config.sleepAction === "EXIT") return "✖ Закрыть скрипт";
        if (config.sleepAction === "PROFILE") {
            let p = Storage.findProfile(config.sleepTargetProfileId);
            return "🔄 Профиль: " + (p ? p.name : "не выбран!");
        }
        return "⏸ Поставить на паузу";
    };

    function promptInt(breadcrumb, label, key, minVal, maxVal) {
        let val = dialogs.rawInput(breadcrumb + " › " + label, String(config[key]));
        if (val === null) return false;
        let num = parseInt(val, 10);
        if (isNaN(num) || num < minVal || (maxVal !== undefined && num > maxVal)) {
            toast("Введите число от " + minVal + (maxVal !== undefined ? (" до " + maxVal) : ""));
            return false;
        }
        config[key] = num;
        Storage.syncActiveConfig();
        Hud.updateTelemetry();
        return true;
    }

    function toggleKey(key) {
        config[key] = !config[key];
        Storage.syncActiveConfig();
    }

    function openChargeConstructor(bc) {
        while (true) {
            let c = dialogs.select(bc + " › Конструктор бомб", [
                "💎 Gem в начале цикла: " + (config.chargeStartGem ? "ВКЛ" : "ВЫКЛ"),
                "♾ Infinity в начале цикла: " + (config.chargeStartInfinity ? "ВКЛ" : "ВЫКЛ"),
                "🎲 D20 внутри комбо: " + (config.chargeUseD20 ? "ВКЛ" : "ВЫКЛ"),
                "💎 Gem в конце цикла: " + (config.chargeEndGem ? "ВКЛ" : "ВЫКЛ"),
                "♾ Infinity в конце цикла: " + (config.chargeEndInfinity ? "ВКЛ" : "ВЫКЛ"),
                "🧲 Кликов по магниту: " + config.magnetClicks + (config.magnetClicks === 0 ? " (пропуск)" : " шт."),
                "🔥 Зажимать Огонь при сбросе: " + (config.chargeFireHoldEnabled ? ("ВКЛ (" + config.chargeFireHoldMs + "мс)") : "ВЫКЛ (тапы)"),
                "⬅ Назад"
            ]);
            if (c === -1 || c === 7) break;
            if (c === 0) toggleKey("chargeStartGem");
            else if (c === 1) toggleKey("chargeStartInfinity");
            else if (c === 2) toggleKey("chargeUseD20");
            else if (c === 3) toggleKey("chargeEndGem");
            else if (c === 4) toggleKey("chargeEndInfinity");
            else if (c === 5) promptInt(bc, "Кликов по Charge Magnet (0 = пропускать)", "magnetClicks", 0);
            else if (c === 6) {
                toggleKey("chargeFireHoldEnabled");
                if (config.chargeFireHoldEnabled) promptInt(bc, "Длительность зажатия Огня (мс, 100–5000)", "chargeFireHoldMs", 100, 5000);
            }
        }
    }

    const ALL_SETTINGS = [
        { cat: "FARM", kw: "нажатие тап press скорость фарм ускорить", label: () => "⚡ Нажатие в Фарме: " + (config.farmTapHoldMs > 0 ? config.farmTapHoldMs + " мс (press)" : "Обычный click()"),
          action: (bc) => promptInt(bc, "Длительность нажатия в Фарме (мс, 20–40 = быстро, 0 = click)", "farmTapHoldMs", 0, 150) },
        { cat: "FARM", kw: "задержка переключение трансмут изобилие бомб", label: () => "⚡ Пауза между бомбами: " + config.farmSwitchDelayMs + " мс",
          action: (bc) => promptInt(bc, "Задержка между Transmuter и Plenty (мс, 0–200)", "farmSwitchDelayMs", 0, 200) },
        { cat: "FARM", kw: "пауза этажа возрождение", label: () => "⏱ Пауза этажа: " + config.floorRespawnDelay + " мс",
          action: (bc) => promptInt(bc, "Пауза этажа (мс, от 0)", "floorRespawnDelay", 0) },
        { cat: "FARM", kw: "кирка добивать руду", label: () => "⛏ Добивать руду киркой: " + (config.farmFinishOresEnabled ? "ВКЛ" : "ВЫКЛ"),
          action: () => toggleKey("farmFinishOresEnabled") },
        { cat: "FARM", kw: "способ добивания удержание удары кирка", label: () => "✋ Способ добивания: " + (config.farmFinishMode === "HOLD" ? "Удержание (" + config.farmFinishHoldMs + " мс)" : "Удары (" + config.farmFinishFixedTaps + "×" + config.farmFinishTapDelayMs + " мс)"),
          action: (bc) => {
              let sub = dialogs.select(bc + " › Добивание киркой", [
                  "✋ Способ: " + (config.farmFinishMode === "HOLD" ? "Удержание (быстро)" : "Серия ударов"),
                  "⏳ Длительность удержания кирки: " + config.farmFinishHoldMs + " мс",
                  "🔨 Число ударов (если серия): " + config.farmFinishFixedTaps + " шт.",
                  "⚡ Пауза между ударами (если серия): " + config.farmFinishTapDelayMs + " мс",
                  "⬅ Назад"
              ]);
              if (sub === 0) { config.farmFinishMode = (config.farmFinishMode === "HOLD") ? "TAPS" : "HOLD"; Storage.syncActiveConfig(); }
              else if (sub === 1) promptInt(bc, "Удержание кирки (мс, 50–1500)", "farmFinishHoldMs", 50, 1500);
              else if (sub === 2) promptInt(bc, "Сколько ударов делать (1–30)", "farmFinishFixedTaps", 1, 30);
              else if (sub === 3) promptInt(bc, "Пауза между ударами (мс, 0–300)", "farmFinishTapDelayMs", 0, 300);
          } },

        { cat: "CHARGE", kw: "черри цель battery gem d20", label: () => "🍒 Цель Cherry Bomb: " + cherryLabel(),
          action: (bc) => {
              let t = ["BATTERY", "GEM", "D20"], tc = dialogs.select(bc + " › Цель Cherry", ["🔋 Battery (кап бомб)", "💎 Gem (гемы)", "🎲 D20"]);
              if (tc >= 0) { config.cherryTarget = t[tc]; Storage.syncActiveConfig(); }
          } },
        { cat: "CHARGE", kw: "комбо повторов связка", label: () => "🔁 Повторов комбо: " + config.comboRepeats + " раз",
          action: (bc) => promptInt(bc, "Повторов Cherry → Цель → D20", "comboRepeats", 1) },
        { cat: "CHARGE", kw: "конструктор состав бомб gem infinity d20 магнит зажатие огонь", label: () => "🧩 Конструктор бомб и магнита (Magnet: " + config.magnetClicks + ")",
          action: (bc) => openChargeConstructor(bc) },
        { cat: "CHARGE", kw: "выстрелов задержка кликов темп", label: () => "🎯 Выстрелов: " + config.shotsPerBomb + " | Задержка: " + config.clickDelay + " мс",
          action: (bc) => {
              let sub = dialogs.select(bc + " › Темп Зарядки", [
                  "🎯 Выстрелов на бомбу: " + config.shotsPerBomb + " шт.",
                  "⚡ Задержка между кликами: " + config.clickDelay + " мс",
                  "⬅ Назад"
              ]);
              if (sub === 0) promptInt(bc, "Выстрелов на бомбу", "shotsPerBomb", 1);
              else if (sub === 1) promptInt(bc, "Задержка кликов (мс)", "clickDelay", 20);
          } },
        { cat: "CHARGE", kw: "авто цикл минут фарма сброс", label: () => "⏳ Авто-цикл: " + config.autoFarmMinutes + " мин Фарма → " + config.autoChargeCycles + " Зарядк.",
          action: (bc) => {
              if (promptInt(bc, "Минут Фарма до сброса", "autoFarmMinutes", 1)) {
                  promptInt(bc, "Циклов Зарядки за сброс", "autoChargeCycles", 1);
              }
          } },

        { cat: "HOLD", kw: "удержание цель шахта кирка огонь своя точка престиж dwarf", label: () => "🎯 Цель удержания: " + holdTargetLabel(),
          action: (bc) => {
              let targets = ["MINE", "FIRE", "CUSTOM"];
              let tc = dialogs.select(bc + " › Цель удержания", ["⛏ Центр шахты (копание / Auto-Prestige)", "🔥 Кнопка огня", "📍 Своя точка (X, Y)"]);
              if (tc >= 0) {
                  config.holdTarget = targets[tc];
                  Storage.syncActiveConfig();
                  if (config.holdTarget === "CUSTOM") {
                      if (promptInt(bc, "Координата X (0–" + SCREEN_W + ")", "holdCustomX", 0, SCREEN_W)) {
                          promptInt(bc, "Координата Y (0–" + SCREEN_H + ")", "holdCustomY", 0, SCREEN_H);
                      }
                  }
                  Hud.updateTelemetry();
              }
          } },
        { cat: "HOLD", kw: "удержание способ зажатие серия клики", label: () => "👆 Способ: " + (config.holdMethod === "HOLD" ? "Зажатие (press)" : "Серия нажатий"),
          action: () => { config.holdMethod = (config.holdMethod === "HOLD") ? "TAPS" : "HOLD"; Storage.syncActiveConfig(); Hud.updateTelemetry(); } },
        { cat: "HOLD", kw: "удержание длительность мс", label: () => "⏳ Длительность зажатия: " + config.holdDurationMs + " мс",
          action: (bc) => promptInt(bc, "Сколько держать палец (мс, 100–10000)", "holdDurationMs", 100, 10000) },
        { cat: "HOLD", kw: "удержание пауза интервал между", label: () => "⏱ Пауза между зажатиями/кликами: " + config.holdGapMs + " мс",
          action: (bc) => promptInt(bc, "Пауза между повторами (мс, 0–3000)", "holdGapMs", 0, 3000) },

        { cat: "EVENT", kw: "ивент руды собирать", label: () => "⛏ Собирать руды на поле: " + (config.eventCollectOres ? "ВКЛ" : "ВЫКЛ"),
          action: () => toggleKey("eventCollectOres") },
        { cat: "EVENT", kw: "ивент способ свайп тап", label: () => "👆 Способ добычи: " + (config.eventOreSwipeMode ? "Свайп" : "Умный тап (CV)"),
          action: () => toggleKey("eventOreSwipeMode") },
        { cat: "EVENT", kw: "ивент удержание зажатие руда", label: () => "✋ Удержание на руде: " + config.eventOreHoldMs + " мс",
          action: (bc) => promptInt(bc, "Длительность нажатия на руду Ивента (мс, 40–300)", "eventOreHoldMs", 40, 300) },
        { cat: "EVENT", kw: "ивент seasonal сворачивать", label: () => "📌 Сворачивать Seasonal: " + (config.eventAutoCollapseSeasonal ? "ВКЛ" : "ВЫКЛ"),
          action: () => toggleKey("eventAutoCollapseSeasonal") },
        { cat: "EVENT", kw: "ивент гибрид бомбы минут", label: () => "💣 Гибрид с бомбами: " + (config.eventHybridBombMinutes > 0 ? config.eventHybridBombMinutes + " мин" : "ВЫКЛ (24/7)"),
          action: (bc) => { if (promptInt(bc, "Выходить на бомбы раз в (мин, 0 = выкл)", "eventHybridBombMinutes", 0)) state.eventElapsedMs = 0; } },
        { cat: "EVENT", kw: "ивент задержка пауза поля", label: () => "⏱ Пауза скана поля: " + config.eventLoopDelayMs + " мс",
          action: (bc) => promptInt(bc, "Пауза цикла Ивента (мс, от 100)", "eventLoopDelayMs", 100) },

        { cat: "SMART", kw: "фриби подарки магазин freebies", label: () => "🎁 Авто-сбор Freebies: " + (config.autoFreebiesEnabled ? "ВКЛ (" + config.freebieCheckIntervalSec + "с)" : "ВЫКЛ"),
          action: (bc) => {
              toggleKey("autoFreebiesEnabled");
              if (config.autoFreebiesEnabled) promptInt(bc, "Интервал проверки магазина (сек)", "freebieCheckIntervalSec", 5);
          } },
        { cat: "SMART", kw: "жуки lootbug охота", label: () => "🪲 Охота на жуков: " + (config.autoLootbugEnabled ? "ВКЛ (" + config.lootbugCheckIntervalSec + "с)" : "ВЫКЛ"),
          action: (bc) => {
              toggleKey("autoLootbugEnabled");
              if (config.autoLootbugEnabled) promptInt(bc, "Интервал проверки жука (сек)", "lootbugCheckIntervalSec", 5);
          } },
        { cat: "SMART", kw: "жуки buy checked гемы покупка попытки", label: () => "💎 Buy Checked: " + (config.lootbugBuyChecked ? "ВКЛ (" + config.lootbugBuyRetries + " поп.)" : "ВЫКЛ"),
          action: (bc) => {
              let sub = dialogs.select(bc + " › Покупка у жука", [
                  "Нажимать Buy Checked: " + (config.lootbugBuyChecked ? "ВКЛ" : "ВЫКЛ"),
                  "Попыток при перекрытии: " + config.lootbugBuyRetries,
                  "⬅ Назад"
              ]);
              if (sub === 0) toggleKey("lootbugBuyChecked");
              else if (sub === 1) promptInt(bc, "Попыток нажатия Buy Checked (1–5)", "lootbugBuyRetries", 1, 5);
          } },

        { cat: "SCREEN", kw: "вид интерфейс панель боковая верхняя вырез", label: () => "🪟 Вид панели: " + (state.hudStyle === "SIDE" ? "Боковая плитка" : "Верхняя с вырезом"),
          action: () => Hud.setHudStyle(state.hudStyle === "SIDE" ? "TOP" : "SIDE") },
        { cat: "SCREEN", kw: "треугольный разброс антидетект живой клик нажатие", label: () => "🎲 Живой разброс: " + (config.humanizeEnabled ? "ВКЛ (±" + config.humanizeVariancePct + "%, " + config.tapHoldMs + "мс)" : "ВЫКЛ"),
          action: (bc) => {
              let sub = dialogs.select(bc + " › Живой разброс кликов", [
                  "Треугольный разброс: " + (config.humanizeEnabled ? "ВКЛ" : "ВЫКЛ"),
                  "Разброс времени (±%): " + config.humanizeVariancePct + "%",
                  "Базовое удержание (обычн. клики, 0=click): " + config.tapHoldMs + " мс",
                  "Разброс координат (±px): " + config.tapJitterPx + " px",
                  "⬅ Назад"
              ]);
              if (sub === 0) toggleKey("humanizeEnabled");
              else if (sub === 1) promptInt(bc, "Разброс времени (%, 0–60)", "humanizeVariancePct", 0, 60);
              else if (sub === 2) promptInt(bc, "Длительность обычного нажатия (мс, 0 = click)", "tapHoldMs", 0, 200);
              else if (sub === 3) promptInt(bc, "Разброс координат (px, 0–12)", "tapJitterPx", 0, 12);
          } },
        { cat: "SCREEN", kw: "шторка олед затемнение oled", label: () => "🌑 OLED-шторка: " + (config.oledCurtainEnabled ? "ВКЛ (" + config.oledCurtainOpacity + "%)" : "ВЫКЛ"),
          action: () => { toggleKey("oledCurtainEnabled"); Hud.updateCurtainBtn(); } },
        { cat: "SCREEN", kw: "плотность прозрачность шторки", label: () => "🌗 Плотность шторки: " + config.oledCurtainOpacity + "%",
          action: (bc) => {
              let ops = [85, 92, 95, 98, 100], oc = dialogs.select(bc + " › Плотность шторки", ["85%", "92%", "95%", "98%", "100% (полностью чёрный)"]);
              if (oc >= 0) { config.oledCurtainOpacity = ops[oc]; Storage.syncActiveConfig(); }
          } },
        { cat: "SCREEN", kw: "приглушать панель прозрачность старт выгорание", label: () => "🌫 Приглушать панель при работе: " + (config.hudDimEnabled ? "ВКЛ (" + config.hudDimOpacity + "%)" : "ВЫКЛ"),
          action: (bc) => {
              let sub = dialogs.select(bc + " › Затемнение панели", [
                  "Приглушать при старте: " + (config.hudDimEnabled ? "ВКЛ" : "ВЫКЛ"),
                  "Видимость в работе: " + config.hudDimOpacity + "%",
                  "⬅ Назад"
              ]);
              if (sub === 0) toggleKey("hudDimEnabled");
              else if (sub === 1) {
                  let vals = [15, 25, 30, 40, 60];
                  let vc = dialogs.select(bc + " › Видимость панели", ["15% (едва заметна)", "25%", "30%", "40%", "60%"]);
                  if (vc >= 0) { config.hudDimOpacity = vals[vc]; Storage.syncActiveConfig(); }
              }
          } },
        { cat: "SCREEN", kw: "яркость подсветка экран 1/255", label: () => "🔅 Яркость 1/255: " + (config.dimScreenEnabled ? "ВКЛ" : "ВЫКЛ"),
          action: () => toggleKey("dimScreenEnabled") },
        { cat: "SCREEN", kw: "сворачивать панель статистика старт", label: () => "📊 Скрывать статистику при Старте: " + (config.autoCollapseOnStart ? "ВКЛ" : "ВЫКЛ"),
          action: () => toggleKey("autoCollapseOnStart") },
        { cat: "SCREEN", kw: "батарея заряд battery guard", label: () => "🔋 Battery Guard: " + (config.batteryGuardEnabled ? "ВКЛ (≤ " + config.batteryMinPercent + "%)" : "ВЫКЛ"),
          action: (bc) => {
              toggleKey("batteryGuardEnabled");
              if (config.batteryGuardEnabled) promptInt(bc, "Порог заряда батареи (%)", "batteryMinPercent", 5, 95);
          } },
        { cat: "SCREEN", kw: "сон таймер sleep выключение профиль действие", label: () => "🌙 Таймер сна: " + (config.sleepTimerMinutes > 0 ? config.sleepTimerMinutes + " мин → " + sleepActionLabel() : "ВЫКЛ"),
          action: (bc) => {
              let sub = dialogs.select(bc + " › Таймер сна", [
                  "⏱ Время (мин, 0 = выкл): " + config.sleepTimerMinutes,
                  "🎯 Действие: " + sleepActionLabel(),
                  "⬅ Назад"
              ]);
              if (sub === 0) {
                  if (promptInt(bc, "Минут до срабатывания (0 = выкл)", "sleepTimerMinutes", 0)) state.sleepElapsedMs = 0;
              } else if (sub === 1) {
                  let ac = dialogs.select(bc + " › Действие по таймеру", [
                      "⏸ Поставить на паузу",
                      "✖ Закрыть скрипт",
                      "🔄 Переключить профиль..."
                  ]);
                  if (ac === 0) { config.sleepAction = "PAUSE"; Storage.syncActiveConfig(); }
                  else if (ac === 1) { config.sleepAction = "EXIT"; Storage.syncActiveConfig(); }
                  else if (ac === 2) {
                      let list = Storage.getProfiles(), names = [];
                      for (let i = 0; i < list.length; i++) names.push(list[i].name);
                      let pc = dialogs.select(bc + " › Профиль после таймера", names);
                      if (pc >= 0) {
                          config.sleepAction = "PROFILE";
                          config.sleepTargetProfileId = list[pc].id;
                          Storage.syncActiveConfig();
                      }
                  }
                  Hud.updateTelemetry();
              }
          } },
        { cat: "SCREEN", kw: "watchdog сторож вне игры защита", label: () => "🛡 Watchdog (" + (config.watchdogEnabled ? "ВКЛ" : "ВЫКЛ") + ") и Вне игры (" + (config.safetyCheckEnabled ? "ВКЛ" : "ВЫКЛ") + ")",
          action: (bc) => {
              let sub = dialogs.select(bc + " › Безопасность", [
                  "🛡 Watchdog (закрытие лишних окон): " + (config.watchdogEnabled ? "ВКЛ" : "ВЫКЛ"),
                  "🔁 Попыток Watchdog до паузы: " + config.watchdogMaxRetries,
                  "📱 Автопауза при сворачивании игры: " + (config.safetyCheckEnabled ? "ВКЛ" : "ВЫКЛ"),
                  "⬅ Назад"
              ]);
              if (sub === 0) toggleKey("watchdogEnabled");
              else if (sub === 1) promptInt(bc, "Попыток Watchdog до паузы", "watchdogMaxRetries", 1);
              else if (sub === 2) toggleKey("safetyCheckEnabled");
          } }
    ];

    function openCategory(catId, breadcrumb, backTitle) {
        let list = [];
        for (let i = 0; i < ALL_SETTINGS.length; i++) {
            if (ALL_SETTINGS[i].cat === catId) list.push(ALL_SETTINGS[i]);
        }
        while (true) {
            let items = [];
            for (let i = 0; i < list.length; i++) items.push(list[i].label());
            items.push("⬅ Назад в «" + backTitle + "»");
            let c = dialogs.select(breadcrumb, items);
            if (c === -1 || c === items.length - 1) break;
            list[c].action(breadcrumb);
        }
    }

    function openSearch() {
        let q = dialogs.rawInput("⚙ Настройки › 🔍 Поиск", "");
        if (!q || !q.trim()) return;
        let query = q.trim().toLowerCase();
        let found = [];
        for (let i = 0; i < ALL_SETTINGS.length; i++) {
            let item = ALL_SETTINGS[i];
            if (item.label().toLowerCase().indexOf(query) >= 0 || item.kw.indexOf(query) >= 0) {
                found.push(item);
            }
        }
        if (!found.length) return toast("Ничего не найдено по: " + q);
        while (true) {
            let items = [];
            for (let i = 0; i < found.length; i++) items.push(found[i].label());
            items.push("⬅ Назад в Настройки");
            let c = dialogs.select("⚙ Настройки › 🔍 «" + q + "» (" + found.length + ")", items);
            if (c === -1 || c === items.length - 1) break;
            found[c].action("⚙ Настройки › 🔍");
        }
    }

    function openDebugMenu() {
        let bc = "⚙ Настройки › 🧪 Отладка и тест зон";
        while (true) {
            let c = dialogs.select(bc, [
                "👁 Визуальный слой зон и кликов: " + (state.debugOverlayEnabled ? "ВКЛ" : "ВЫКЛ"),
                "🚫 Тест без реальных кликов (Dry Run): " + (state.debugDryRun ? "ВКЛ" : "ВЫКЛ"),
                "📷 Разовая проверка экрана (снимок + отчёт)",
                "⬅ Назад в «Настройки»"
            ]);
            if (c === -1 || c === 3) break;
            if (c === 0) {
                state.debugOverlayEnabled = !state.debugOverlayEnabled;
                if (!state.debugOverlayEnabled) state.debugDryRun = false;
                DebugOverlay.sync();
                Hud.updateTelemetry();
            } else if (c === 1) {
                state.debugDryRun = !state.debugDryRun;
                if (state.debugDryRun && !state.debugOverlayEnabled) {
                    state.debugOverlayEnabled = true;
                    DebugOverlay.sync();
                }
                Hud.updateTelemetry();
            } else if (c === 2) {
                let rep = Runners.runOneShotDiagnostic();
                dialogs.alert(bc + " › Результат снимка", rep);
            }
        }
    }

    function statsReport() {
        let s = state.stats, l = lifetimeStats;
        let rateBlock = "";
        if (s.activeMs >= 5000) {
            let h = s.activeMs / 3600000;
            let r = (n) => Math.round(n / h);
            rateBlock = "\n\n--- Скорость (в час) ---\n💣" + r(s.farmThrows) + "/ч (⛏" + r(s.farmFinished) + "/ч) ⚡" + r(s.chargeCycles) + "/ч" +
                "\n🎄" + r(s.eventOres) + "/ч | ✋" + r(s.holdCycles) + "/ч | 🪲" + r(s.lootbugs) + "/ч 🎁" + r(s.freebies) + "/ч";
        }
        return "📌 Профиль: " + Storage.getActiveProfile().name +
            "\n\n--- Текущая сессия ---\n⏱ " + formatDuration(s.activeMs / 1000) +
            " | 💣" + s.farmThrows + " (⛏" + s.farmFinished + ") ⚡" + s.chargeCycles +
            "\n🎄" + s.eventOres + " | ✋" + s.holdCycles + " | 🪲" + s.lootbugs + " 🎁" + s.freebies +
            rateBlock +
            "\n\n--- За всё время ---\n⏱ " + formatDuration(l.totalMs / 1000) +
            " | 💣" + l.farmThrows + " (⛏" + l.farmFinished + ") ⚡" + l.chargeCycles +
            "\n🎄" + l.eventOres + " | ✋" + l.holdCycles + " | 🪲" + l.lootbugs + " 🎁" + l.freebies;
    }

    function activateProfile(prof) {
        Storage.setActiveProfile(prof);
        state.sleepElapsedMs = 0;
        Hud.updateCurtainBtn();
        Engine.switchMode(prof.mode || "AUTO", true);
        toast("Профиль: " + prof.name);
    }

    function editProfile(prof, parentBc) {
        let bc = parentBc + " › " + prof.name;
        while (true) {
            let c = dialogs.select(bc, [
                "▶ Активировать профиль",
                "🎮 Стартовый режим: " + modeLabel(prof.mode),
                "⚙ Открыть настройки профиля",
                "💾 Сохранить текущие настройки сюда",
                "🏷 Переименовать",
                "📋 Дублировать",
                "🗑 Удалить",
                "⬅ Назад в «Профили»"
            ]);
            if (c === -1 || c === 7) break;
            if (c === 0) { activateProfile(prof); break; }
            else if (c === 1) {
                let modes = ["FARM", "CHARGE", "AUTO", "EVENT", "HOLD"];
                let mc = dialogs.select(bc + " › Стартовый режим", ["💣 Фарм", "⚡ Зарядка", "🔄 Авто-цикл", "🎄 Ивент", "✋ Удержание"]);
                if (mc >= 0) {
                    prof.mode = modes[mc];
                    Storage.saveProfiles();
                    if (prof.id === Storage.getActiveId()) Engine.switchMode(prof.mode, true);
                }
            } else if (c === 2) {
                if (prof.id !== Storage.getActiveId()) activateProfile(prof);
                openRootBody();
                break;
            } else if (c === 3 && dialogs.confirm(bc, "Перезаписать профиль текущими настройками?")) {
                prof.settings = Storage.cloneSettings(config);
                prof.mode = state.currentMode;
                Storage.saveProfiles();
                toast("Обновлено");
            } else if (c === 4) {
                let n = dialogs.rawInput(bc + " › Новое название", prof.name);
                if (n && n.trim()) { prof.name = n.trim(); Storage.saveProfiles(); Hud.updateTelemetry(); bc = parentBc + " › " + prof.name; }
            } else if (c === 5) {
                let cn = dialogs.rawInput(bc + " › Копия", prof.name + " (копия)");
                if (cn && cn.trim()) {
                    Storage.getProfiles().push({
                        id: "prof_" + Date.now(), name: cn.trim(), mode: prof.mode,
                        settings: Storage.cloneSettings(prof.settings)
                    });
                    Storage.saveProfiles();
                }
            } else if (c === 6) {
                let list = Storage.getProfiles();
                if (list.length <= 1) toast("Нельзя удалить последний профиль!");
                else if (dialogs.confirm(bc, "Удалить профиль «" + prof.name + "»?")) {
                    list.splice(list.indexOf(prof), 1);
                    if (prof.id === Storage.getActiveId()) activateProfile(list[0]);
                    else Storage.saveProfiles();
                    break;
                }
            }
        }
    }

    function openProfilesBody(fromSettings) {
        let bc = fromSettings ? "⚙ Настройки › 🎛 Профили" : "🎛 Профили";
        while (true) {
            let list = Storage.getProfiles(), items = [];
            for (let i = 0; i < list.length; i++) {
                let p = list[i], mark = (p.id === Storage.getActiveId()) ? "✅ " : "▫ ";
                items.push(mark + p.name + " [" + modeLabel(p.mode) + "]");
            }
            let iCreate = items.length; items.push("➕ Создать профиль");
            let iReset  = items.length; items.push("♻ Добавить базовые шаблоны");
            items.push(fromSettings ? "⬅ Назад в «Настройки»" : "✅ Закрыть");

            let c = dialogs.select(bc, items);
            if (c === -1 || c === items.length - 1) break;
            if (c < list.length) editProfile(list[c], bc);
            else if (c === iCreate) {
                let n = dialogs.rawInput(bc + " › Новый профиль", "⭐ Мой профиль");
                if (n && n.trim()) {
                    let np = { id: "prof_" + Date.now(), name: n.trim(), mode: state.currentMode, settings: Storage.cloneSettings(config) };
                    list.push(np);
                    activateProfile(np);
                }
            } else if (c === iReset && dialogs.confirm(bc, "Добавить 4 стартовых шаблона?")) {
                let st = Storage.createStarters();
                for (let i = 0; i < st.length; i++) { st[i].id = "prof_" + Date.now() + "_" + i; list.push(st[i]); }
                Storage.saveProfiles();
            }
        }
    }

    function openStats() {
        let bc = "⚙ Настройки › 📊 Статистика и Сброс";
        while (true) {
            let s = dialogs.select(bc, [
                "📈 Показать сводку (Сессия + Темп + Всего)",
                "🔄 Сбросить статистику сессии",
                "🗑 Сбросить общую статистику",
                "📍 Вернуть все позиции панелей по умолчанию",
                "♻ Сбросить настройки профиля «" + Storage.getActiveProfile().name + "»",
                "⬅ Назад в «Настройки»"
            ]);
            if (s === -1 || s === 5) break;
            if (s === 0) dialogs.alert(bc + " › Сводка", statsReport());
            else if (s === 1) {
                for (let k in state.stats) state.stats[k] = 0;
                state.autoFarmElapsedMs = state.eventElapsedMs = state.sleepElapsedMs = 0;
                Hud.updateTelemetry();
                toast("Сессия обнулена");
            } else if (s === 2 && dialogs.confirm(bc, "Очистить общую статистику за всё время?")) {
                Storage.resetLifetime();
                Hud.updateTelemetry();
                toast("Очищено");
            } else if (s === 3) {
                Storage.resetAllHudPos();
                Hud.applyLayout();
                toast("Позиции панелей сброшены");
            } else if (s === 4 && dialogs.confirm(bc, "Сбросить настройки профиля по умолчанию?")) {
                Storage.resetActiveConfig();
                Hud.updateCurtainBtn();
                Hud.updateTelemetry();
                toast("Сброшено");
            }
        }
    }

    function openRootBody() {
        const rootBc = "⚙ Настройки (" + APP_VERSION + ")";
        while (true) {
            let c = dialogs.select(rootBc, [
                "🔍 Быстрый поиск настройки...",
                "🎛 Профили (сейчас: " + Storage.getActiveProfile().name + ")",
                "💣 Фарм (скорость и кирка)",
                "⚡ Зарядка и Авто-цикл",
                "✋ Режим удержания (" + holdTargetLabel() + ")",
                "🎄 Ивент (руды)",
                "🎁 Freebies и Жуки",
                "🛡 Экран, OLED, Разброс и Сон",
                "🧪 Отладка и тест зон" + (state.debugOverlayEnabled ? " [ВКЛ]" : ""),
                "📊 Статистика и Сброс",
                "✅ Закрыть"
            ]);
            if (c === -1 || c === 10) break;
            if (c === 0) openSearch();
            else if (c === 1) openProfilesBody(true);
            else if (c === 2) openCategory("FARM", "⚙ Настройки › 💣 Фарм", "Настройки");
            else if (c === 3) openCategory("CHARGE", "⚙ Настройки › ⚡ Зарядка и Авто", "Настройки");
            else if (c === 4) openCategory("HOLD", "⚙ Настройки › ✋ Режим удержания", "Настройки");
            else if (c === 5) openCategory("EVENT", "⚙ Настройки › 🎄 Ивент", "Настройки");
            else if (c === 6) openCategory("SMART", "⚙ Настройки › 🎁 Freebies и Жуки", "Настройки");
            else if (c === 7) openCategory("SCREEN", "⚙ Настройки › 🛡 Экран, OLED и Разброс", "Настройки");
            else if (c === 8) openDebugMenu();
            else if (c === 9) openStats();
        }
    }

    function withMenuLock(fn) {
        if (state.isMenuOpen) return;
        state.isMenuOpen = true;
        Engine.setPaused(true);
        threads.start(function() {
            try { fn(); }
            catch (e) { console.error(e); }
            finally { state.isMenuOpen = false; }
        });
    }

    return {
        openRoot: () => withMenuLock(openRootBody),
        openProfiles: () => withMenuLock(() => openProfilesBody(false)),
        openExitConfirm: () => withMenuLock(() => {
            if (state.stats.activeMs <= 5000 || dialogs.confirm("Итоги сессии — Выйти?", statsReport() + "\n\nЗакрыть?")) {
                Engine.exitApp();
            }
        }),
        statsReport: statsReport
    };
})();

// ============================================================================
// 8. ПРИВЯЗКА КНОПОК И ЗАПУСК ПОТОКОВ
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

events.observeKey();
events.onKeyDown("volume_down", () => Engine.exitApp());

Hud.updateCurtainBtn();
Hud.updateModeBtn();
Engine.setPaused(true);
toast("авто бомбы " + APP_VERSION + " готовы (на паузе).");

// Поток телеметрии, затемнения панели, сна, игры и батареи (1 раз/сек)
threads.start(function() {
    let lastTick = Date.now();
    while (true) {
        try {
            sleep(1000);
            let now = Date.now(), delta = now - lastTick;
            lastTick = now;
            if (state.isPaused) continue;

            Engine.isGameForeground(true, true);
            if (state.isPaused) continue;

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

// Главный рабочий поток
threads.start(function() {
    while (true) {
        try {
            if (state.isPaused) { sleep(200); continue; }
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
                        Runners.ensureFireMode("SLOW", false);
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