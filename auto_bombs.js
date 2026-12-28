// авто бомбы v 2.6.6 (Idle Obelisk Miner — Google Pixel 7 Pro 1440x3120)
auto.waitFor();

if (!requestScreenCapture(false)) {
    toast("Нет разрешения на захват экрана! Выход.");
    exit();
}

// ============================================================================
// 1. КОНСТАНТЫ, КООРДИНАТЫ И СОСТОЯНИЕ
// ============================================================================

const APP_VERSION = "v 2.6.6";
const GAME_PACKAGE = "com.checkbox.minershminer";
const STORAGE_NAME = "iom_autoclicker_profiles_v21";
const DENSITY = context.getResources().getDisplayMetrics().density;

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
    cherryTarget: "BATTERY",          // "BATTERY" | "GEM" | "D20"
    comboRepeats: 5,
    magnetClicks: 3,
    shotsPerBomb: 1,
    floorRespawnDelay: 400,
    farmSwitchDelayMs: 40,
    clickDelay: 110,
    farmFinishOresEnabled: true,
    farmFinishMode: "PORTAL",         // "PORTAL" | "FIXED"
    farmFinishFixedTaps: 6,
    farmFinishMaxSec: 3,
    farmFinishMaxTaps: 5,             // v 2.6.6: жёсткий потолок ударов на 1 этаж
    farmFinishTapDelayMs: 45,
    farmFinishBurstTaps: 1,
    farmBombExplodeMs: 160,           // v 2.6.6: пауза до проверки взрыва (до спавна нового этажа)
    useRootClicks: true,              // v 2.6.6: быстрые клики через RootAutomator
    autoFarmMinutes: 15,
    autoChargeCycles: 1,
    autoFreebiesEnabled: true,
    freebieCheckIntervalSec: 15,
    autoLootbugEnabled: true,
    lootbugCheckIntervalSec: 20,
    lootbugBuyChecked: true,
    oledCurtainEnabled: true,
    oledCurtainOpacity: 95,
    dimScreenEnabled: true,
    autoCollapseOnStart: true,
    safetyCheckEnabled: true,
    watchdogEnabled: true,
    watchdogMaxRetries: 4,
    batteryGuardEnabled: true,
    batteryMinPercent: 15,
    sleepTimerMinutes: 0,
    eventCollectOres: true,
    eventOreSwipeMode: false,
    eventOreHoldMs: 100,
    eventCatchSnowflakes: true,
    eventAutoCollapseSeasonal: true,
    eventLoopDelayMs: 250,
    eventHybridBombMinutes: 0
};

const DEFAULT_LIFETIME = {
    totalMs: 0, farmThrows: 0, farmFinished: 0, chargeCycles: 0,
    lootbugs: 0, freebies: 0, eventOres: 0, eventFlakes: 0
};

const state = {
    isPaused: true,
    isDrawerOpen: true,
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
    stats: {
        activeMs: 0, farmThrows: 0, farmFinished: 0, chargeCycles: 0,
        lootbugs: 0, freebies: 0, eventOres: 0, eventFlakes: 0
    }
};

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
                id: "prof_cap", name: "🔋 Разгон капа", mode: "AUTO", migrated265: true, migrated266: true,
                settings: cloneSettings({ cherryTarget: "BATTERY", autoFarmMinutes: 15, oledCurtainOpacity: 92 })
            },
            {
                id: "prof_gems", name: "💎 Фарм гемов", mode: "AUTO", migrated265: true, migrated266: true,
                settings: cloneSettings({ cherryTarget: "GEM", autoFarmMinutes: 10, oledCurtainEnabled: false })
            },
            {
                id: "prof_event", name: "🎄 Фарм Ивента", mode: "EVENT", migrated265: true, migrated266: true,
                settings: cloneSettings({ eventHybridBombMinutes: 15, oledCurtainOpacity: 92 })
            },
            {
                id: "prof_night", name: "🌙 Ночной OLED", mode: "AUTO", migrated265: true, migrated266: true,
                settings: cloneSettings({ oledCurtainOpacity: 100, sleepTimerMinutes: 240 })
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
        if (!profiles[i].migrated266) {
            profiles[i].settings.farmFinishBurstTaps = 1;
            profiles[i].settings.farmFinishMaxSec = 3;
            profiles[i].settings.farmFinishMaxTaps = 5;
            profiles[i].settings.farmBombExplodeMs = 160;
            profiles[i].migrated265 = true;
            profiles[i].migrated266 = true;
            needSave = true;
        }
    }
    if (needSave) db.put("profiles", profiles);

    let activeId = db.get("activeProfileId", profiles[0].id);

    function findProfile(id) {
        for (let i = 0; i < profiles.length; i++) {
            if (profiles[i].id === id) return profiles[i];
        }
        return profiles[0];
    }

    let activeProfile = findProfile(activeId);
    activeId = activeProfile.id;
    const config = cloneSettings(activeProfile.settings);

    let savedLife = db.get("lifetimeStats", {});
    const lifetime = {};
    for (let k in DEFAULT_LIFETIME) {
        lifetime[k] = (savedLife && typeof savedLife[k] === "number") ? savedLife[k] : 0;
    }

    const screenW = device.width || 1440;
    const defaultHudX = Math.max(0, Math.round((screenW - 365 * DENSITY) / 2));

    return {
        getProfiles: () => profiles,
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
        getHudPos: function() {
            return db.get("hudPos_v261", { x: defaultHudX, y: 0 });
        },
        saveHudPos: function(x, y) {
            db.put("hudPos_v261", { x: Math.round(x), y: Math.round(y) });
        },
        resetHudPos: function() {
            let p = { x: defaultHudX, y: 0 };
            db.put("hudPos_v261", p);
            return p;
        }
    };
})();

const config = Storage.getConfig();
const lifetimeStats = Storage.getLifetime();
state.currentMode = Storage.getActiveProfile().mode || "AUTO";

// ============================================================================
// 2.5. МОДУЛЬ ВВОДА: БЫСТРЫЙ ROOTAUTOMATOR + ЗАПАСНОЙ CLICK (Input)
// ============================================================================

const Input = (function() {
    let ra = null;
    let rootTried = false;

    function initRoot() {
        if (ra) return true;
        if (rootTried) return false;
        rootTried = true;
        try {
            ra = new RootAutomator();
            return true;
        } catch (e) {
            ra = null;
            return false;
        }
    }

    return {
        ensureRoot: function() {
            if (!config.useRootClicks) return false;
            return initRoot();
        },
        isRootActive: function() {
            return !!(config.useRootClicks && ra);
        },
        tap: function(x, y) {
            let rx = Math.round(x), ry = Math.round(y);
            if (config.useRootClicks && (ra || initRoot())) {
                try {
                    ra.tap(rx, ry);
                    return;
                } catch (e) {
                    ra = null;
                }
            }
            click(rx, ry);
        },
        resetTry: function() {
            rootTried = false;
        },
        release: function() {
            if (ra) {
                try { ra.exit(); } catch (e) {}
                ra = null;
            }
        }
    };
})();

// ============================================================================
// 3. ЭКРАН, ЯРКОСТЬ И OLED-ШТОРКА (Screen)
// ============================================================================

const Screen = (function() {
    let curtain = floaty.rawWindow(<frame id="oledCurtain" w="*" h="*" bg="#F2000000" visibility="gone"/>);
    curtain.setSize(-1, -1);
    curtain.setTouchable(false);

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
            try { curtain.close(); } catch (e) {}
        },
        captureClean: function() {
            let unhide = (!state.isPaused && config.oledCurtainEnabled && tempHideDepth === 0);
            if (unhide) {
                tempHideDepth++;
                setCurtainVisible(false);
                sleep(160);
            }
            let img = rawCapture();
            if (unhide) {
                tempHideDepth--;
                syncCurtain();
            }
            return img;
        },
        withCurtainHidden: function(fn) {
            let shown = (!state.isPaused && config.oledCurtainEnabled);
            tempHideDepth++;
            if (shown && tempHideDepth === 1) {
                setCurtainVisible(false);
                sleep(160);
            }
            try {
                return fn(rawCapture);
            } finally {
                tempHideDepth--;
                syncCurtain();
            }
        }
    };
})();

// ============================================================================
// 4. ВЕРХНЯЯ ПАНЕЛЬ HUD С ВЫРЕЗОМ ПОД КАМЕРУ (Hud)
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

    const hudWidthPx = Math.round(365 * DENSITY);

    let win = floaty.rawWindow(
        <vertical id="rootBox" w="365dp">
            <horizontal id="topBar" w="365dp" gravity="center_vertical">
                <horizontal id="leftWing" w="152dp" h="28dp" padding="3dp" gravity="center_vertical">
                    <text id="dragHandle" text="⠿" textSize="12sp" textColor="#94A3B8" gravity="center" w="18dp" h="22dp"/>
                    <button id="btnToggle" text="▶" textSize="10sp" textColor="#FFFFFF" gravity="center" w="32dp" h="22dp" padding="0dp" marginRight="2dp"/>
                    <button id="btnMode" text="💣 Фарм" textSize="9sp" textColor="#FFFFFF" gravity="center" layout_weight="1" h="22dp" padding="0dp"/>
                </horizontal>

                <view id="camGap" w="64dp" h="28dp"/>

                <horizontal id="rightWing" w="149dp" h="28dp" padding="3dp" gravity="center_vertical">
                    <button id="btnCurtain" text="🌑" textSize="10sp" textColor="#FFFFFF" gravity="center" w="27dp" h="22dp" padding="0dp" marginRight="2dp"/>
                    <button id="btnDrawer" text="📊" textSize="10sp" textColor="#FFFFFF" gravity="center" w="27dp" h="22dp" padding="0dp" marginRight="2dp"/>
                    <button id="btnProfiles" text="🎛" textSize="10sp" textColor="#FFFFFF" gravity="center" w="27dp" h="22dp" padding="0dp" marginRight="2dp"/>
                    <button id="btnSettings" text="⚙" textSize="10sp" textColor="#FFFFFF" gravity="center" w="27dp" h="22dp" padding="0dp" marginRight="2dp"/>
                    <button id="btnExit" text="✖" textSize="10sp" textColor="#FECACA" gravity="center" w="27dp" h="22dp" padding="0dp"/>
                </horizontal>
            </horizontal>

            <vertical id="drawerCard" w="365dp" padding="5dp" marginTop="2dp">
                <horizontal gravity="center_vertical" marginBottom="2dp">
                    <text id="txtStatusDot" text="● ПАУЗА" textSize="9sp" textColor="#F59E0B" marginRight="6dp"/>
                    <text id="txtProfile" text="📌 Профиль" textSize="9sp" textColor="#93C5FD" layout_weight="1" maxLines="1" ellipsize="end"/>
                    <text id="txtSleepInfo" text="" textSize="9sp" textColor="#FBBF24" visibility="gone" marginRight="8dp"/>
                    <text id="txtTimer" text="00:00:00" textSize="9sp" textColor="#E2E8F0"/>
                </horizontal>
                <horizontal gravity="center_vertical">
                    <text id="txtStats" text="💣0  ⚡0  🪲0  🎁0" textSize="9sp" textColor="#CBD5E1" layout_weight="1"/>
                    <text id="txtAutoInfo" text="Режим" textSize="9sp" textColor="#5EEAD4"/>
                </horizontal>
                <frame id="progressBg" w="355dp" h="4dp" marginTop="3dp">
                    <view id="progressFill" w="0dp" h="4dp"/>
                </frame>
            </vertical>
        </vertical>
    );

    win.setTouchable(true);
    win.setSize(hudWidthPx, -2);
    let pos = Storage.getHudPos();
    win.setPosition(pos.x, pos.y);

    ui.run(() => {
        setRoundedBg(win.leftWing, "#E60F172A", 10, "#334155");
        setRoundedBg(win.rightWing, "#E60F172A", 10, "#334155");
        setRoundedBg(win.drawerCard, "#E60F172A", 10, "#334155");
        setRoundedBg(win.progressBg, "#334155", 2);
        setRoundedBg(win.progressFill, "#14B8A6", 2);
        setRoundedBg(win.btnProfiles, "#475569", 7);
        setRoundedBg(win.btnSettings, "#334155", 7);
        setRoundedBg(win.btnExit, "#7F1D1D", 7, "#991B1B");
    });

    (function() {
        let sx = 0, sy = 0, wx = 0, wy = 0;
        win.dragHandle.setOnTouchListener((v, ev) => {
            let act = ev.getAction();
            if (act === ev.ACTION_DOWN) {
                sx = ev.getRawX(); sy = ev.getRawY();
                wx = win.getX(); wy = win.getY();
            } else if (act === ev.ACTION_MOVE) {
                win.setPosition(wx + (ev.getRawX() - sx), wy + (ev.getRawY() - sy));
            } else if (act === ev.ACTION_UP) {
                Storage.saveHudPos(win.getX(), win.getY());
            }
            return true;
        });
    })();

    let lastFillColor = "";
    let lastFillWidth = -1;

    return {
        win: win,
        setPosition: function(x, y) {
            win.setPosition(x, y);
        },
        setDrawerOpen: function(open) {
            state.isDrawerOpen = open;
            ui.run(() => {
                win.drawerCard.setVisibility(open ? 0 : 8);
                setRoundedBg(win.btnDrawer, open ? "#0284C7" : "#334155", 7);
            });
        },
        updateCurtainBtn: function() {
            ui.run(() => {
                if (config.oledCurtainEnabled) {
                    win.btnCurtain.setText("🌑");
                    setRoundedBg(win.btnCurtain, "#312E81", 7, "#6366F1");
                } else {
                    win.btnCurtain.setText("☀");
                    setRoundedBg(win.btnCurtain, "#334155", 7);
                }
            });
        },
        updateModeBtn: function() {
            ui.run(() => {
                const map = {
                    FARM:   { text: "💣 Фарм",   bg: "#2563EB" },
                    CHARGE: { text: "⚡ Заряд",  bg: "#7C3AED" },
                    AUTO:   { text: "🔄 Авто",   bg: "#0D9488" },
                    EVENT:  { text: "🎄 Ивент",  bg: "#BE185D" }
                };
                let m = map[state.currentMode] || map.AUTO;
                win.btnMode.setText(m.text);
                setRoundedBg(win.btnMode, m.bg, 7);
            });
            this.updateTelemetry();
        },
        setPausedUI: function(paused) {
            ui.run(() => {
                if (paused) {
                    win.txtStatusDot.setText("● ПАУЗА");
                    win.txtStatusDot.setTextColor(colors.parseColor("#F59E0B"));
                    win.btnToggle.setText("▶");
                    setRoundedBg(win.btnToggle, "#D97706", 7);
                } else {
                    win.txtStatusDot.setText("● РАБОТА");
                    win.txtStatusDot.setTextColor(colors.parseColor("#10B981"));
                    win.btnToggle.setText("⏸");
                    setRoundedBg(win.btnToggle, "#059669", 7);
                }
            });
        },
        updateTelemetry: function() {
            ui.run(() => {
                let s = state.stats;
                win.txtProfile.setText("📌 " + Storage.getActiveProfile().name);
                win.txtTimer.setText(formatDuration(s.activeMs / 1000));
                win.txtStats.setText(state.currentMode === "EVENT"
                    ? ("🎄" + s.eventOres + "  ❄" + s.eventFlakes + "  🪲" + s.lootbugs + "  🎁" + s.freebies)
                    : ("💣" + s.farmThrows + " (⛏" + s.farmFinished + ")  ⚡" + s.chargeCycles + "  🪲" + s.lootbugs + "  🎁" + s.freebies));

                if (config.sleepTimerMinutes > 0) {
                    let rem = Math.max(0, (config.sleepTimerMinutes * 60000 - state.sleepElapsedMs) / 1000);
                    win.txtSleepInfo.setText("🌙 " + formatDuration(rem));
                    win.txtSleepInfo.setVisibility(0);
                } else {
                    win.txtSleepInfo.setVisibility(8);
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
                } else {
                    infoText = (state.currentMode === "FARM") ? "Фарм (Slow)" : "Зарядка (All)";
                }

                win.txtAutoInfo.setText(infoText);

                if (lastFillColor !== fillColor) {
                    setRoundedBg(win.progressFill, fillColor, 2);
                    lastFillColor = fillColor;
                }
                let maxW = win.progressBg.getWidth() || Math.round(355 * DENSITY);
                let targetW = Math.round(maxW * pct);
                if (lastFillWidth !== targetW) {
                    let lp = win.progressFill.getLayoutParams();
                    lp.width = targetW;
                    win.progressFill.setLayoutParams(lp);
                    lastFillWidth = targetW;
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

    function isPurplePortalPixel(c) {
        let r = colors.red(c), g = colors.green(c), b = colors.blue(c);
        return b >= 235 && g <= 105 && (b - r) >= 25;
    }

    // v 2.6.6: точный поиск целей (160 px группировка)
    function analyzePortals(img) {
        if (!img) return { targets: [], totalPts: 0 };
        let targets = [];
        let totalPts = 0;
        for (let y = 620; y <= 2040; y += 16) {
            for (let x = 240; x <= 1200; x += 16) {
                if (isPurplePortalPixel(images.pixel(img, x, y))) {
                    totalPts++;
                    let merged = false;
                    for (let i = 0; i < targets.length; i++) {
                        let dx = x - targets[i].x, dy = y - targets[i].y;
                        if (dx * dx + dy * dy <= 25600) { // 160px
                            targets[i].hits++;
                            merged = true;
                            break;
                        }
                    }
                    if (!merged) targets.push({ x: x, y: y, hits: 1 });
                }
            }
        }
        let valid = [];
        for (let i = 0; i < targets.length; i++) {
            if (targets[i].hits >= 2) valid.push(targets[i]);
        }
        return { targets: valid, totalPts: totalPts };
    }

    // Считает новые точки ВНЕ радиуса radiusPx от известных целей + общее число точек
    function scanPortalChanges(img, refTargets, radiusPx) {
        if (!img) return { totalPts: 0, outsidePts: 0 };
        let maxR2 = radiusPx * radiusPx;
        let totalPts = 0, outsidePts = 0;
        for (let y = 620; y <= 2040; y += 16) {
            for (let x = 240; x <= 1200; x += 16) {
                if (isPurplePortalPixel(images.pixel(img, x, y))) {
                    totalPts++;
                    let near = false;
                    for (let i = 0; i < refTargets.length; i++) {
                        let dx = x - refTargets[i].x, dy = y - refTargets[i].y;
                        if (dx * dx + dy * dy <= maxR2) {
                            near = true;
                            break;
                        }
                    }
                    if (!near) outsidePts++;
                }
            }
        }
        return { totalPts: totalPts, outsidePts: outsidePts };
    }

    // Узкий квадрат (±40 px) строго на одной руде
    function isOreTargetAlive(img, cx, cy) {
        if (!img) return false;
        let x1 = Math.max(200, cx - 40), x2 = Math.min(1240, cx + 40);
        let y1 = Math.max(580, cy - 40), y2 = Math.min(2080, cy + 40);
        let hits = 0;
        for (let y = y1; y <= y2; y += 16) {
            for (let x = x1; x <= x2; x += 16) {
                if (isPurplePortalPixel(images.pixel(img, x, y)) && ++hits >= 2) return true;
            }
        }
        return false;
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

    function isFlakePixel(c) {
        let r = colors.red(c), g = colors.green(c), b = colors.blue(c);
        return (r > 242 && g > 242 && b > 242) ||
               (r > 235 && g > 195 && b < 90) ||
               (r < 120 && g > 220 && b > 240);
    }

    function findSnowflakes(img) {
        let hits = [];
        for (let y = 820; y <= 2280; y += 16) {
            for (let x = 420; x <= 1020; x += 16) {
                if (isFlakePixel(images.pixel(img, x, y)) &&
                    isFlakePixel(images.pixel(img, x + 8, y)) &&
                    isFlakePixel(images.pixel(img, x, y + 8))) {
                    let close = false;
                    for (let k = 0; k < hits.length; k++) {
                        let dx = x - hits[k].x, dy = y - hits[k].y;
                        if (dx * dx + dy * dy <= 8100) { close = true; break; }
                    }
                    if (!close) {
                        hits.push({ x: x, y: y });
                        if (hits.length >= 5) return hits;
                    }
                }
            }
        }
        return hits;
    }

    return {
        isBombTabOpen: isBombTabOpen,
        detectFireMode: detectFireMode,
        analyzePortals: analyzePortals,
        scanPortalChanges: scanPortalChanges,
        isOreTargetAlive: isOreTargetAlive,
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
        findSnowflakes: findSnowflakes
    };
})();

// ============================================================================
// 6. ИГРОВАЯ ЛОГИКА И ДЕЙСТВИЯ (Runners)
// ============================================================================

const Runners = (function() {
    function safeClick(pt, ignorePause) {
        if (!ignorePause && state.isPaused) return false;
        if (!Engine.isGameForeground(!ignorePause)) return false;
        Input.tap(pt.x + random(-4, 4), pt.y + random(-4, 4));
        return true;
    }

    function ensureFireMode(targetMode, ignorePause) {
        if (!ignorePause && state.isPaused) return false;
        return Screen.withCurtainHidden(function(rawCapture) {
            let img = rawCapture();
            if (!img) {
                state.lastFireSyncCheck = Date.now() - 4000;
                return false;
            }
            if (!Vision.isBombTabOpen(img)) {
                if (!safeClick(COORDS.tabBombs, ignorePause)) return false;
                sleep(250);
                img = rawCapture();
            }
            for (let i = 0; i < 4; i++) {
                if (Vision.detectFireMode(img) === targetMode) {
                    state.lastFireSyncCheck = Date.now();
                    return true;
                }
                if (!safeClick(COORDS.fireModeToggle, ignorePause)) return false;
                sleep(180);
                img = rawCapture();
                if (!img) break;
            }
            state.lastFireSyncCheck = Date.now() - 4000;
            return false;
        });
    }

    function handleLootbugPopup(existingImg) {
        let img = existingImg || Screen.captureClean();
        if (!Vision.isLootbugOpen(img)) return false;

        return Screen.withCurtainHidden(function(rawCapture) {
            let cur = rawCapture();
            if (!Vision.isLootbugOpen(cur)) return false;

            if (config.lootbugBuyChecked && Vision.isBuyCheckedActive(cur)) {
                safeClick(COORDS.lootbugBuyChecked);
                sleep(350);
                cur = rawCapture();
            }
            if (Vision.isLootbugOpen(cur)) {
                safeClick(COORDS.lootbugCloseBotX);
                sleep(280);
            }
            state.stats.lootbugs++;
            lifetimeStats.lootbugs++;
            Hud.updateTelemetry();
            toast("🪲 Жук обработан!");
            return true;
        });
    }

    function checkWatchdog(existingImg) {
        if (!config.watchdogEnabled || state.isPaused) return true;
        let img = existingImg || Screen.captureClean();
        if (!img || Vision.isBombTabOpen(img)) {
            state.watchdogMissCount = 0;
            return true;
        }

        return Screen.withCurtainHidden(function(rawCapture) {
            let cur = rawCapture();
            if (!cur || Vision.isBombTabOpen(cur)) { state.watchdogMissCount = 0; return true; }

            if (Vision.isLootbugOpen(cur)) { handleLootbugPopup(cur); state.watchdogMissCount = 0; return true; }
            if (Vision.isEventOpen(cur))   { safeClick(COORDS.eventCloseX); sleep(400); state.watchdogMissCount = 0; return true; }
            if (Vision.isShopOpen(cur))    { safeClick(COORDS.shopCloseX);  sleep(420); state.watchdogMissCount = 0; return true; }

            let xBtn = Vision.findAnyCloseX(cur);
            if (xBtn) {
                toast("🛡 Watchdog: закрываю окно");
                safeClick(xBtn);
                sleep(420);
            } else {
                safeClick(COORDS.tabBombs);
                sleep(350);
            }

            if (Vision.isBombTabOpen(rawCapture())) {
                state.watchdogMissCount = 0;
                return true;
            }
            if (++state.watchdogMissCount >= config.watchdogMaxRetries) {
                Engine.setPaused(true);
                try { device.vibrate(350); } catch (e) {}
                toast("🛡 Watchdog: экран бомб не найден — автопауза!");
            }
            return false;
        });
    }

    function checkLootbug() {
        if (!config.autoLootbugEnabled || state.isPaused) return;
        if (Date.now() - state.lastLootbugCheck < config.lootbugCheckIntervalSec * 1000) return;

        state.lastLootbugCheck = Date.now();
        if (!Engine.isGameForeground(true)) return;
        Input.tap(COORDS.lootbugSpot.x + random(-8, 8), COORDS.lootbugSpot.y + random(-8, 8));
        sleep(320);
        handleLootbugPopup();
    }

    function checkFreebies(existingImg) {
        if (!config.autoFreebiesEnabled || state.isPaused) return;
        if (Date.now() - state.lastFreebieCheck < config.freebieCheckIntervalSec * 1000) return;

        state.lastFreebieCheck = Date.now();
        let img = existingImg || Screen.captureClean();
        if (!Vision.hasFreebieBadge(img)) return;

        Screen.withCurtainHidden(function(rawCapture) {
            let cur = rawCapture();
            if (!Vision.isShopOpen(cur)) {
                toast("🎁 Найден Freebie! Открываю магазин...");
                if (!safeClick(COORDS.shopButton)) return;
                sleep(500);
                cur = rawCapture();
            }

            let claimPos = Vision.findClaimButton(cur);
            for (let i = 0; i < 4 && !claimPos && !state.isPaused; i++) {
                if (!Engine.isGameForeground(true)) return;
                swipe(720, 2000, 720, 850, 320);
                sleep(380);
                claimPos = Vision.findClaimButton(rawCapture());
            }
            for (let i = 0; i < 6 && !claimPos && !state.isPaused; i++) {
                if (!Engine.isGameForeground(true)) return;
                swipe(720, 900, 720, 2100, 320);
                sleep(380);
                claimPos = Vision.findClaimButton(rawCapture());
            }

            if (claimPos && !state.isPaused) {
                safeClick(claimPos);
                sleep(480);
                state.stats.freebies++;
                lifetimeStats.freebies++;
                state.lastFireSyncCheck = 0;
                Hud.updateTelemetry();
                toast("🎁 Freebie Pack забран!");
            }

            if (Vision.isShopOpen(rawCapture())) {
                safeClick(COORDS.shopCloseX);
                sleep(400);
                if (Vision.isShopOpen(rawCapture())) {
                    safeClick(COORDS.shopCloseX);
                    sleep(320);
                }
            }
        });
    }

    function isChargeActive() {
        return state.currentMode === "CHARGE" ||
               (state.currentMode === "AUTO" && state.autoPhase === "CHARGE") ||
               (state.currentMode === "EVENT" && state.eventHybridPhase === "CHARGE");
    }

    function fireBomb(coord, times) {
        if (state.isPaused || !isChargeActive()) return false;
        if (!safeClick(coord)) return false;
        sleep(config.clickDelay + random(0, 20));
        for (let i = 0; i < times; i++) {
            if (state.isPaused || !isChargeActive()) return false;
            if (!safeClick(COORDS.actionButton)) return false;
            sleep(config.clickDelay + random(0, 20));
        }
        return true;
    }

    // v 2.6.6: быстрая проверка сразу после взрыва (до спавна нового этажа), узкий радиус и жёсткий лимит ударов
    function finishSurvivingOres() {
        if (!config.farmFinishOresEnabled || state.isPaused) return false;

        if (config.farmFinishMode === "FIXED") {
            let taps = Math.max(1, config.farmFinishFixedTaps);
            for (let k = 0; k < taps && !state.isPaused; k++) {
                if (!Engine.isGameForeground(true)) return false;
                Input.tap(COORDS.mineCenter.x + random(-25, 25), COORDS.mineCenter.y + random(-25, 25));
                sleep(config.farmFinishTapDelayMs + random(0, 12));
            }
            state.stats.farmFinished++;
            lifetimeStats.farmFinished++;
            return true;
        }

        let didFinish = false;
        Screen.withCurtainHidden(function(rawCapture) {
            let img0 = rawCapture();
            if (!img0) return;

            if (!Vision.isBombTabOpen(img0)) {
                if (Vision.isLootbugOpen(img0)) handleLootbugPopup(img0);
                return;
            }

            let info = Vision.analyzePortals(img0);
            let targets = info.targets;
            if (!targets.length) return; // Бомбы уже всё снесли — 0 ударов киркой!

            let prevTotalPts = info.totalPts;
            state.stats.farmFinished++;
            lifetimeStats.farmFinished++;
            didFinish = true;

            let startMs = Date.now();
            let maxMs = Math.max(1, config.farmFinishMaxSec) * 1000;
            let burst = Math.max(1, config.farmFinishBurstTaps);
            let maxTaps = Math.max(1, config.farmFinishMaxTaps);
            let tapsDone = 0;

            while (!state.isPaused && targets.length > 0 && tapsDone < maxTaps && (Date.now() - startMs < maxMs)) {
                for (let k = 0; k < burst && tapsDone < maxTaps && !state.isPaused; k++) {
                    if (!Engine.isGameForeground(true)) return;
                    Input.tap(COORDS.mineCenter.x + random(-25, 25), COORDS.mineCenter.y + random(-25, 25));
                    tapsDone++;
                    sleep(config.farmFinishTapDelayMs + random(0, 10));
                }

                sleep(85);
                let img = rawCapture();
                if (!img) break;

                if (!Vision.isBombTabOpen(img)) {
                    if (Vision.isLootbugOpen(img)) handleLootbugPopup(img);
                    break;
                }

                // Строгий контроль смены этажа (радиус 65px + скачок общего числа точек)
                let scan = Vision.scanPortalChanges(img, targets, 65);
                if (scan.outsidePts >= 4 || scan.totalPts > prevTotalPts + 6) {
                    break;
                }
                prevTotalPts = scan.totalPts;

                let remaining = [];
                for (let i = 0; i < targets.length; i++) {
                    if (Vision.isOreTargetAlive(img, targets[i].x, targets[i].y)) {
                        remaining.push(targets[i]);
                    }
                }
                targets = remaining;
            }
        });
        return didFinish;
    }

    function runFarmStep() {
        if (state.justResumedAt && (Date.now() - state.justResumedAt < 180)) {
            sleep(180);
        }
        state.justResumedAt = 0;

        if (Date.now() - state.lastFireSyncCheck > 8000) {
            let img = Screen.captureClean();
            let wasBombOpen = Vision.isBombTabOpen(img);
            if (!checkWatchdog(img)) return;

            let freshImg = wasBombOpen ? img : Screen.captureClean();
            if (Vision.detectFireMode(freshImg) === "SLOW") {
                state.lastFireSyncCheck = Date.now();
            } else {
                ensureFireMode("SLOW", false);
            }
            checkFreebies(freshImg);
        }
        if (state.isPaused) return;

        let d = Math.max(15, config.farmSwitchDelayMs);
        if (!safeClick(COORDS.transmuterBomb)) return;
        sleep(d + random(0, 8));
        if (state.isPaused || !safeClick(COORDS.actionButton)) return;
        sleep(d + random(0, 8));
        if (state.isPaused || !safeClick(COORDS.bombOfPlenty)) return;
        sleep(d + random(0, 8));
        if (state.isPaused || !safeClick(COORDS.actionButton)) return;

        state.stats.farmThrows++;
        lifetimeStats.farmThrows++;

        if (config.farmFinishOresEnabled && config.farmFinishMode === "PORTAL") {
            // Ждём только момент взрыва, проверяем этаж ДО появления следующего, потом дожидаемся остаток паузы
            let expWait = Math.max(80, Math.min(config.floorRespawnDelay, config.farmBombExplodeMs));
            sleep(expWait);
            let didHit = finishSurvivingOres();
            let restWait = didHit ? 140 : Math.max(0, config.floorRespawnDelay - expWait);
            if (restWait > 0) sleep(restWait + random(0, 30));
        } else {
            sleep(config.floorRespawnDelay + random(0, 40));
            finishSurvivingOres();
        }
    }

    function runChargeCycle() {
        if (!checkWatchdog()) return;
        ensureFireMode("ALL", false);
        if (state.isPaused || !isChargeActive()) return;

        fireBomb(COORDS.gemBomb, config.shotsPerBomb);
        fireBomb(COORDS.infinityBomb, config.shotsPerBomb);

        for (let r = 0; r < config.comboRepeats && !state.isPaused && isChargeActive(); r++) {
            fireBomb(COORDS.cherryBomb, config.shotsPerBomb);
            if (config.cherryTarget === "GEM") {
                fireBomb(COORDS.gemBomb, config.shotsPerBomb);
                fireBomb(COORDS.batteryBomb, config.shotsPerBomb);
                fireBomb(COORDS.d20Bomb, config.shotsPerBomb);
            } else if (config.cherryTarget === "D20") {
                fireBomb(COORDS.d20Bomb, config.shotsPerBomb);
                fireBomb(COORDS.batteryBomb, config.shotsPerBomb);
            } else {
                fireBomb(COORDS.batteryBomb, config.shotsPerBomb);
                fireBomb(COORDS.d20Bomb, config.shotsPerBomb);
            }
        }
        if (state.isPaused || !isChargeActive()) return;

        fireBomb(COORDS.gemBomb, config.shotsPerBomb);
        fireBomb(COORDS.infinityBomb, config.shotsPerBomb);
        if (state.isPaused || !isChargeActive()) return;

        if (safeClick(COORDS.tabItems)) {
            sleep(250);
            if (!state.isPaused && isChargeActive() && safeClick(COORDS.chargeMagnet)) {
                sleep(150);
                for (let i = 0; i < config.magnetClicks && !state.isPaused && isChargeActive(); i++) {
                    safeClick(COORDS.actionButton);
                    sleep(130);
                }
            }
            safeClick(COORDS.tabBombs);
            sleep(250);
        }

        if (!state.isPaused) {
            state.stats.chargeCycles++;
            lifetimeStats.chargeCycles++;
        }
        sleep(200 + random(0, 50));
    }

    function ensureInsideEvent() {
        let img = Screen.captureClean();
        if (!img) return false;

        if (!Vision.isEventOpen(img)) {
            if (Vision.isLootbugOpen(img)) handleLootbugPopup(img);
            else if (Vision.isShopOpen(img)) { safeClick(COORDS.shopCloseX); sleep(450); }

            img = Screen.captureClean();
            if (!Vision.isEventOpen(img)) {
                if (!safeClick(COORDS.eventButton)) return false;
                sleep(900);
                img = Screen.captureClean();
                if (!Vision.isEventOpen(img)) {
                    sleep(400);
                    img = Screen.captureClean();
                }
            }
        }

        if (!Vision.isEventOpen(img)) {
            state.lastEventVerifiedMs = 0;
            if (config.watchdogEnabled && ++state.watchdogMissCount >= config.watchdogMaxRetries) {
                Engine.setPaused(true);
                try { device.vibrate(350); } catch (e) {}
                toast("🛡 Watchdog: не удалось открыть Ивент — пауза!");
            }
            return false;
        }

        state.watchdogMissCount = 0;
        if (!Vision.isEventFightOpen(img)) {
            safeClick(COORDS.eventTabFight);
            sleep(450);
        }
        state.lastEventVerifiedMs = Date.now();
        return true;
    }

    function runEventStep() {
        if (config.oledCurtainEnabled && config.eventOreSwipeMode && config.eventCollectOres) {
            if (Date.now() - state.lastEventVerifiedMs > 15000) {
                if (!ensureInsideEvent()) return;
            }
            if (state.isPaused || !Engine.isGameForeground(true)) return;
            swipe(360, 850, 360, 2255, 500);
            sleep(60);
            if (!state.isPaused && Engine.isGameForeground(true)) {
                swipe(1080, 2255, 1080, 850, 500);
            }
            state.stats.eventOres += 2;
            lifetimeStats.eventOres += 2;
            Hud.updateTelemetry();
            sleep(config.eventLoopDelayMs);
            return;
        }

        let img = Screen.captureClean();
        if (!Vision.isEventOpen(img) || !Vision.isEventFightOpen(img)) {
            if (!ensureInsideEvent()) return;
            img = Screen.captureClean();
            if (!Vision.isEventOpen(img) || !Vision.isEventFightOpen(img)) return;
        }

        if (config.eventAutoCollapseSeasonal &&
            (Date.now() - state.lastSeasonalToggleMs > 2500) &&
            Vision.isEventSeasonalExpanded(img)) {
            state.lastSeasonalToggleMs = Date.now();
            safeClick(COORDS.eventSeasonalToggle);
            sleep(350);
            return;
        }

        if (config.eventCollectOres && !state.isPaused) {
            if (config.eventOreSwipeMode) {
                if (!Engine.isGameForeground(true)) return;
                swipe(360, 850, 360, 2255, 500);
                sleep(60);
                if (!state.isPaused && Engine.isGameForeground(true)) swipe(1080, 2255, 1080, 850, 500);
                state.stats.eventOres += 2;
                lifetimeStats.eventOres += 2;
            } else {
                const cols = [360, 1080];
                for (let ci = 0; ci < cols.length; ci++) {
                    for (let r = 0; r < 11; r++) {
                        if (state.isPaused) return;
                        let cy = 862 + r * 138;
                        if (Vision.hasEventOreAt(img, cols[ci], cy)) {
                            if (config.eventOreHoldMs > 55) {
                                if (!Engine.isGameForeground(true)) return;
                                press(cols[ci] + random(-5, 5), cy + random(-5, 5), config.eventOreHoldMs);
                                sleep(25);
                            } else {
                                if (!safeClick({ x: cols[ci], y: cy })) return;
                                sleep(45);
                            }
                            state.stats.eventOres++;
                            lifetimeStats.eventOres++;
                        }
                    }
                }
            }
        }

        if (config.eventCatchSnowflakes && !state.isPaused) {
            let flakes = Vision.findSnowflakes(img);
            for (let i = 0; i < flakes.length && !state.isPaused; i++) {
                if (!safeClick(flakes[i])) return;
                state.stats.eventFlakes++;
                lifetimeStats.eventFlakes++;
                sleep(50);
            }
        }

        checkFreebies(img);
        Hud.updateTelemetry();

        let delay = config.oledCurtainEnabled ? Math.max(1500, config.eventLoopDelayMs) : config.eventLoopDelayMs;
        sleep(delay + random(0, 40));
    }

    return {
        ensureFireMode: ensureFireMode,
        handleLootbugPopup: handleLootbugPopup,
        checkLootbug: checkLootbug,
        checkFreebies: checkFreebies,
        runFarmStep: runFarmStep,
        runChargeCycle: runChargeCycle,
        runEventStep: runEventStep,
        exitEvent: function() {
            state.lastEventVerifiedMs = 0;
            if (Vision.isEventOpen(Screen.captureClean())) {
                safeClick(COORDS.eventCloseX);
                sleep(500);
            }
        }
    };
})();

// ============================================================================
// 7. ДВИЖОК И НАСТРОЙКИ С ХЛЕБНЫМИ КРОШКАМИ (Engine & Menus)
// ============================================================================

const Engine = {
    isGameForeground: function(autoPause) {
        if (!config.safetyCheckEnabled) return true;
        let pkg = currentPackage();
        if (pkg === GAME_PACKAGE) return true;
        if (pkg === context.getPackageName()) {
            sleep(250);
            if (currentPackage() === GAME_PACKAGE) return true;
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
        } else {
            state.justResumedAt = Date.now();
            state.lastEventVerifiedMs = 0;
            Screen.dim();
        }
        Hud.setPausedUI(paused);
        if (config.autoCollapseOnStart) Hud.setDrawerOpen(paused);
        Hud.updateTelemetry();
    },
    toggleRun: function() {
        if (state.isPaused) {
            if (!Engine.isGameForeground(false)) return toast("Откройте Idle Obelisk Miner!");
            if (Engine.isBatteryLow()) return toast("🔋 Заряд ≤ " + config.batteryMinPercent + "%! Подключите зарядку.");
            threads.start(function() {
                Input.ensureRoot();
                state.lastFireSyncCheck = 0;
                state.watchdogMissCount = 0;
                Engine.setPaused(false);
                toast(Input.isRootActive() ? "Запуск (⚡ Root)" : "Запуск");
            });
        } else {
            Engine.setPaused(true);
            toast("Пауза");
        }
    },
    switchMode: function(newMode, syncFire) {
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

        if (syncFire) {
            let gen = ++state.fireSyncGeneration;
            threads.start(function() {
                try {
                    Input.ensureRoot();
                    if (gen !== state.fireSyncGeneration || !Engine.isGameForeground(false)) return;
                    if (newMode === "EVENT") return toast("Режим: 🎄 Ивент");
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
        Input.release();
        Screen.close();
        Hud.close();
        exit();
    }
};

const Menus = (function() {
    const modeLabel = (m) => ({ FARM: "💣 Фарм", CHARGE: "⚡ Зарядка", AUTO: "🔄 Авто-цикл", EVENT: "🎄 Ивент" }[m] || m);
    const cherryLabel = (t) => ({ GEM: "💎 Gem", D20: "🎲 D20", BATTERY: "🔋 Battery" }[t || config.cherryTarget]);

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

    const ALL_SETTINGS = [
        // --- Фарм ---
        { cat: "FARM", kw: "задержка переключение трансмут изобилие бомб", label: () => "⚡ Задержка между бомбами: " + config.farmSwitchDelayMs + " мс",
          action: (bc) => promptInt(bc, "Задержка между Transmuter и Plenty (мс, 15–200)", "farmSwitchDelayMs", 15, 200) },
        { cat: "FARM", kw: "пауза этажа возрождение", label: () => "⏱ Пауза этажа (общая): " + config.floorRespawnDelay + " мс",
          action: (bc) => promptInt(bc, "Пауза этажа (мс)", "floorRespawnDelay", 0) },
        { cat: "FARM", kw: "кирка добивать руду", label: () => "⛏ Добивать руду киркой: " + (config.farmFinishOresEnabled ? "ВКЛ" : "ВЫКЛ"),
          action: () => toggleKey("farmFinishOresEnabled") },
        { cat: "FARM", kw: "метод порталы фикс", label: () => "⚙ Метод добивания: " + (config.farmFinishMode === "FIXED" ? "🔨 Фикс. удары" : "🔮 По порталам"),
          action: () => { config.farmFinishMode = (config.farmFinishMode === "PORTAL") ? "FIXED" : "PORTAL"; Storage.syncActiveConfig(); } },
        { cat: "FARM", kw: "ударов фикс кирка", label: () => "🔨 Ударов в Фикс-режиме: " + config.farmFinishFixedTaps + " шт.",
          action: (bc) => promptInt(bc, "Ударов киркой после бомб (1–30)", "farmFinishFixedTaps", 1, 30) },
        { cat: "FARM", kw: "серия ударов лимит пауза кирки взрыв макс", label: () => "👆 Параметры CV-кирки (серия: " + config.farmFinishBurstTaps + ", макс: " + config.farmFinishMaxTaps + ")",
          action: (bc) => {
              let sub = dialogs.select(bc + " › Параметры кирки (CV)", [
                  "👆 Ударов за серию: " + config.farmFinishBurstTaps + " шт. (1–5)",
                  "🔢 Макс. ударов на этаж: " + config.farmFinishMaxTaps + " шт. (1–15)",
                  "💥 Ждать взрыва до проверки: " + config.farmBombExplodeMs + " мс",
                  "⏱ Лимит времени на этаж: " + config.farmFinishMaxSec + " сек",
                  "⚡ Скорость ударов кирки: " + config.farmFinishTapDelayMs + " мс",
                  "⬅ Назад"
              ]);
              if (sub === 0) promptInt(bc, "Ударов за серию (1–5)", "farmFinishBurstTaps", 1, 5);
              else if (sub === 1) promptInt(bc, "Макс. ударов на 1 этаж (1–15)", "farmFinishMaxTaps", 1, 15);
              else if (sub === 2) promptInt(bc, "Ждать взрыва бомб до проверки (мс, 80–400)", "farmBombExplodeMs", 80, 400);
              else if (sub === 3) promptInt(bc, "Лимит на этаж (сек)", "farmFinishMaxSec", 1, 30);
              else if (sub === 4) promptInt(bc, "Пауза ударов (мс)", "farmFinishTapDelayMs", 25, 300);
          } },

        // --- Зарядка и Авто-цикл ---
        { cat: "CHARGE", kw: "черри цель battery gem d20", label: () => "🍒 Цель Cherry Bomb: " + cherryLabel(),
          action: (bc) => {
              let t = ["BATTERY", "GEM", "D20"], tc = dialogs.select(bc + " › Цель Cherry", ["🔋 Battery (кап бомб)", "💎 Gem (гемы)", "🎲 D20"]);
              if (tc >= 0) { config.cherryTarget = t[tc]; Storage.syncActiveConfig(); }
          } },
        { cat: "CHARGE", kw: "комбо повторов связка", label: () => "🔁 Повторов комбо: " + config.comboRepeats + " раз",
          action: (bc) => promptInt(bc, "Повторов Cherry → Цель → D20", "comboRepeats", 1) },
        { cat: "CHARGE", kw: "магнит charge magnet кликов", label: () => "🧲 Кликов по магниту: " + config.magnetClicks + " шт.",
          action: (bc) => promptInt(bc, "Кликов по Charge Magnet", "magnetClicks", 1) },
        { cat: "CHARGE", kw: "выстрелов задержка кликов", label: () => "🎯 Выстрелов: " + config.shotsPerBomb + " | Задержка: " + config.clickDelay + " мс",
          action: (bc) => {
              let sub = dialogs.select(bc + " › Темп Зарядки", [
                  "🎯 Выстрелов на бомбу: " + config.shotsPerBomb + " шт.",
                  "⚡ Задержка между кликами: " + config.clickDelay + " мс",
                  "⬅ Назад"
              ]);
              if (sub === 0) promptInt(bc, "Выстрелов на бомбу", "shotsPerBomb", 1);
              else if (sub === 1) promptInt(bc, "Задержка кликов (мс)", "clickDelay", 30);
          } },
        { cat: "CHARGE", kw: "авто цикл минут фарма сброс", label: () => "⏳ Авто-цикл: " + config.autoFarmMinutes + " мин Фарма → " + config.autoChargeCycles + " Зарядк.",
          action: (bc) => {
              if (promptInt(bc, "Минут Фарма до сброса", "autoFarmMinutes", 1)) {
                  promptInt(bc, "Циклов Зарядки за сброс", "autoChargeCycles", 1);
              }
          } },

        // --- Ивент ---
        { cat: "EVENT", kw: "ивент руды собирать", label: () => "⛏ Собирать руды на поле: " + (config.eventCollectOres ? "ВКЛ" : "ВЫКЛ"),
          action: () => toggleKey("eventCollectOres") },
        { cat: "EVENT", kw: "ивент способ свайп тап", label: () => "👆 Способ добычи: " + (config.eventOreSwipeMode ? "Свайп" : "Умный тап (CV)"),
          action: () => toggleKey("eventOreSwipeMode") },
        { cat: "EVENT", kw: "ивент удержание зажатие руда", label: () => "✋ Удержание на руде: " + config.eventOreHoldMs + " мс",
          action: (bc) => promptInt(bc, "Длительность нажатия на руду Ивента (мс, 40–300)", "eventOreHoldMs", 40, 300) },
        { cat: "EVENT", kw: "ивент снежинки ловить", label: () => "❄ Ловить снежинки: " + (config.eventCatchSnowflakes ? "ВКЛ" : "ВЫКЛ"),
          action: () => toggleKey("eventCatchSnowflakes") },
        { cat: "EVENT", kw: "ивент seasonal сворачивать", label: () => "📌 Сворачивать Seasonal: " + (config.eventAutoCollapseSeasonal ? "ВКЛ" : "ВЫКЛ"),
          action: () => toggleKey("eventAutoCollapseSeasonal") },
        { cat: "EVENT", kw: "ивент гибрид бомбы минут", label: () => "💣 Гибрид с бомбами: " + (config.eventHybridBombMinutes > 0 ? config.eventHybridBombMinutes + " мин" : "ВЫКЛ (24/7)"),
          action: (bc) => { if (promptInt(bc, "Выходить на бомбы раз в (мин, 0 = выкл)", "eventHybridBombMinutes", 0)) state.eventElapsedMs = 0; } },
        { cat: "EVENT", kw: "ивент задержка пауза поля", label: () => "⏱ Пауза скана поля: " + config.eventLoopDelayMs + " мс",
          action: (bc) => promptInt(bc, "Пауза цикла Ивента (мс, от 100)", "eventLoopDelayMs", 100) },

        // --- Freebies и Жуки ---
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
        { cat: "SMART", kw: "жуки buy checked гемы покупка", label: () => "💎 Нажимать Buy Checked: " + (config.lootbugBuyChecked ? "ВКЛ" : "ВЫКЛ"),
          action: () => toggleKey("lootbugBuyChecked") },

        // --- Экран, OLED и Защита ---
        { cat: "SCREEN", kw: "рут root быстрые клики rootautomator", label: () => "⚡ Быстрые Root-клики: " + (config.useRootClicks ? "ВКЛ" : "ВЫКЛ"),
          action: () => {
              toggleKey("useRootClicks");
              if (config.useRootClicks) { Input.resetTry(); Input.ensureRoot(); }
          } },
        { cat: "SCREEN", kw: "шторка олед затемнение oled", label: () => "🌑 OLED-шторка: " + (config.oledCurtainEnabled ? "ВКЛ (" + config.oledCurtainOpacity + "%)" : "ВЫКЛ"),
          action: () => { toggleKey("oledCurtainEnabled"); Hud.updateCurtainBtn(); } },
        { cat: "SCREEN", kw: "плотность прозрачность шторки", label: () => "🌗 Плотность шторки: " + config.oledCurtainOpacity + "%",
          action: (bc) => {
              let ops = [85, 92, 95, 98, 100], oc = dialogs.select(bc + " › Плотность шторки", ["85%", "92%", "95%", "98%", "100% (полностью чёрный)"]);
              if (oc >= 0) { config.oledCurtainOpacity = ops[oc]; Storage.syncActiveConfig(); }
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
        { cat: "SCREEN", kw: "сон таймер sleep выключение", label: () => "🌙 Таймер сна: " + (config.sleepTimerMinutes > 0 ? config.sleepTimerMinutes + " мин" : "ВЫКЛ"),
          action: (bc) => { if (promptInt(bc, "Автопауза через (мин, 0 = выкл)", "sleepTimerMinutes", 0)) state.sleepElapsedMs = 0; } },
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

    function statsReport() {
        let s = state.stats, l = lifetimeStats;
        return "📌 Профиль: " + Storage.getActiveProfile().name +
            "\n\n--- Текущая сессия ---\n⏱ " + formatDuration(s.activeMs / 1000) +
            " | 💣" + s.farmThrows + " (⛏" + s.farmFinished + ") ⚡" + s.chargeCycles +
            "\n🎄" + s.eventOres + " ❄" + s.eventFlakes + " | 🪲" + s.lootbugs + " 🎁" + s.freebies +
            "\n\n--- За всё время ---\n⏱ " + formatDuration(l.totalMs / 1000) +
            " | 💣" + l.farmThrows + " (⛏" + l.farmFinished + ") ⚡" + l.chargeCycles +
            "\n🎄" + l.eventOres + " ❄" + l.eventFlakes + " | 🪲" + l.lootbugs + " 🎁" + l.freebies;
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
                let modes = ["FARM", "CHARGE", "AUTO", "EVENT"];
                let mc = dialogs.select(bc + " › Стартовый режим", ["💣 Фарм", "⚡ Зарядка", "🔄 Авто-цикл", "🎄 Ивент"]);
                if (mc >= 0) {
                    prof.mode = modes[mc];
                    Storage.saveProfiles();
                    if (prof.id === Storage.getActiveId()) Engine.switchMode(prof.mode, true);
                }
            } else if (c === 2) {
                if (prof.id !== Storage.getActiveId()) activateProfile(prof);
                openRoot();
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
                        migrated265: true, migrated266: true, settings: Storage.cloneSettings(prof.settings)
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

    function openProfiles(fromSettings) {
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
                    let np = { id: "prof_" + Date.now(), name: n.trim(), mode: state.currentMode, migrated265: true, migrated266: true, settings: Storage.cloneSettings(config) };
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
                "📈 Показать сводку (Сессия + Всего)",
                "🔄 Сбросить статистику сессии",
                "🗑 Сбросить общую статистику",
                "📍 Вернуть верхнюю панель по центру",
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
                toast("Очищено");
            } else if (s === 3) {
                let p = Storage.resetHudPos();
                Hud.setPosition(p.x, p.y);
                toast("Панель возвращена по центру");
            } else if (s === 4 && dialogs.confirm(bc, "Сбросить настройки профиля по умолчанию?")) {
                Storage.resetActiveConfig();
                Hud.updateCurtainBtn();
                Hud.updateTelemetry();
                toast("Сброшено");
            }
        }
    }

    function openRoot() {
        const rootBc = "⚙ Настройки (" + APP_VERSION + ")";
        while (true) {
            let c = dialogs.select(rootBc, [
                "🔍 Быстрый поиск настройки...",
                "🎛 Профили (сейчас: " + Storage.getActiveProfile().name + ")",
                "💣 Фарм (кирка и паузы)",
                "⚡ Зарядка и Авто-цикл",
                "🎄 Ивент (руды и снежинки)",
                "🎁 Freebies и Жуки",
                "🛡 Экран, OLED и Сон",
                "📊 Статистика и Сброс",
                "✅ Закрыть"
            ]);
            if (c === -1 || c === 8) break;
            if (c === 0) openSearch();
            else if (c === 1) openProfiles(true);
            else if (c === 2) openCategory("FARM", "⚙ Настройки › 💣 Фарм", "Настройки");
            else if (c === 3) openCategory("CHARGE", "⚙ Настройки › ⚡ Зарядка и Авто", "Настройки");
            else if (c === 4) openCategory("EVENT", "⚙ Настройки › 🎄 Ивент", "Настройки");
            else if (c === 5) openCategory("SMART", "⚙ Настройки › 🎁 Freebies и Жуки", "Настройки");
            else if (c === 6) openCategory("SCREEN", "⚙ Настройки › 🛡 Экран, OLED и Сон", "Настройки");
            else if (c === 7) openStats();
        }
    }

    return {
        openRoot: openRoot,
        openProfiles: () => openProfiles(false),
        statsReport: statsReport
    };
})();

// ============================================================================
// 8. ПРИВЯЗКА КНОПОК И ЗАПУСК ПОТОКОВ
// ============================================================================

Hud.win.btnToggle.click(() => Engine.toggleRun());
Hud.win.btnDrawer.click(() => Hud.setDrawerOpen(!state.isDrawerOpen));

function quickCurtainToggle() {
    config.oledCurtainEnabled = !config.oledCurtainEnabled;
    Storage.syncActiveConfig();
    Hud.updateCurtainBtn();
    Screen.syncCurtain();
    toast(config.oledCurtainEnabled ? "OLED-шторка ВКЛ" : "OLED-шторка ВЫКЛ");
}
Hud.win.btnCurtain.click(quickCurtainToggle);

Hud.win.btnMode.click(() => {
    const order = ["FARM", "CHARGE", "AUTO", "EVENT"];
    let next = order[(order.indexOf(state.currentMode) + 1) % order.length];
    Engine.switchMode(next, true);
});

Hud.win.btnProfiles.click(() => { Engine.setPaused(true); threads.start(Menus.openProfiles); });
Hud.win.btnSettings.click(() => { Engine.setPaused(true); threads.start(Menus.openRoot); });
Hud.win.btnExit.click(() => {
    Engine.setPaused(true);
    threads.start(() => {
        if (state.stats.activeMs <= 5000 || dialogs.confirm("Итоги сессии — Выйти?", Menus.statsReport() + "\n\nЗакрыть?")) {
            Engine.exitApp();
        }
    });
});

events.observeKey();
events.onKeyDown("volume_down", () => Engine.exitApp());

Hud.updateCurtainBtn();
Hud.updateModeBtn();
Engine.setPaused(true);
toast("авто бомбы " + APP_VERSION + " готовы (на паузе).");

// Поток телеметрии, сна и батареи (1 раз/сек)
threads.start(function() {
    let lastTick = Date.now();
    while (true) {
        try {
            sleep(1000);
            let now = Date.now(), delta = now - lastTick;
            lastTick = now;
            if (state.isPaused) continue;

            state.stats.activeMs += delta;
            lifetimeStats.totalMs += delta;

            if (state.currentMode === "AUTO" && state.autoPhase === "FARM") state.autoFarmElapsedMs += delta;
            if (state.currentMode === "EVENT" && state.eventHybridPhase === "EVENT" && config.eventHybridBombMinutes > 0) {
                state.eventElapsedMs += delta;
            }

            if (config.sleepTimerMinutes > 0 && (state.sleepElapsedMs += delta) >= config.sleepTimerMinutes * 60000) {
                state.sleepElapsedMs = 0;
                Engine.setPaused(true);
                try { device.vibrate(400); } catch (e) {}
                toast("🌙 Таймер сна: фарм завершён!");
                continue;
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
            if (!Engine.isGameForeground(true)) { sleep(300); continue; }

            if (state.currentMode === "EVENT") {
                if (state.eventHybridPhase === "EVENT") {
                    Runners.runEventStep();
                    if (config.eventHybridBombMinutes > 0 && !state.isPaused &&
                        state.eventElapsedMs >= config.eventHybridBombMinutes * 60000) {
                        state.eventHybridPhase = "CHARGE";
                        state.eventChargeDone = 0;
                        state.lastFireSyncCheck = 0;
                        toast("💣 Выход из Ивента для сброса бомб");
                        Runners.exitEvent();
                        Runners.checkLootbug();
                        Hud.updateTelemetry();
                    }
                } else {
                    Runners.runChargeCycle();
                    if (!state.isPaused && ++state.eventChargeDone >= config.autoChargeCycles) {
                        state.eventHybridPhase = "EVENT";
                        state.eventElapsedMs = 0;
                        state.eventChargeDone = 0;
                        Runners.checkLootbug();
                        toast("🎄 Возврат в Ивент");
                    }
                    Runners.checkFreebies();
                    Hud.updateTelemetry();
                }
                continue;
            }

            if (state.currentMode === "FARM") {
                Runners.runFarmStep();
                Runners.checkLootbug();
                Runners.checkFreebies();
            } else if (state.currentMode === "CHARGE") {
                Runners.runChargeCycle();
                Runners.checkLootbug();
                Runners.checkFreebies();
            } else {
                if (state.autoPhase === "FARM") {
                    Runners.runFarmStep();
                    Runners.checkLootbug();
                    Runners.checkFreebies();
                    if (!state.isPaused && state.autoFarmElapsedMs >= Math.max(1, config.autoFarmMinutes) * 60000) {
                        state.autoPhase = "CHARGE";
                        state.autoChargeDone = 0;
                        state.lastFireSyncCheck = 0;
                        toast("🔄 Авто-сброс бомб");
                        Hud.updateTelemetry();
                    }
                } else {
                    Runners.runChargeCycle();
                    if (!state.isPaused && ++state.autoChargeDone >= config.autoChargeCycles) {
                        state.autoPhase = "FARM";
                        state.autoFarmElapsedMs = 0;
                        state.autoChargeDone = 0;
                        state.lastFireSyncCheck = 0;
                        Runners.ensureFireMode("SLOW", false);
                        toast("💣 Возврат к Фарму");
                    }
                    Runners.checkLootbug();
                    Runners.checkFreebies();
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