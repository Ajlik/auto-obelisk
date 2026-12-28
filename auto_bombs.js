// авто бомбы v 2.5.3 (Idle Obelisk Miner — Google Pixel 7 Pro 1440x3120)
auto.waitFor();

if (!requestScreenCapture(false)) {
    toast("Нет разрешения на захват экрана! Выход.");
    exit();
}

// ============================================================================
// 1. КОНСТАНТЫ, КООРДИНАТЫ И ГЛОБАЛЬНОЕ СОСТОЯНИЕ
// ============================================================================

const APP_VERSION = "v 2.5.3";
const GAME_PACKAGE = "com.checkbox.minershminer";
const STORAGE_NAME = "iom_autoclicker_profiles_v21";
const DENSITY = context.getResources().getDisplayMetrics().density;

const COORDS = {
    // Вкладки и управление огнём
    tabBombs:            { x: 1291, y: 2595 },
    tabItems:            { x: 1291, y: 2792 },
    fireModeToggle:      { x: 1074, y: 2670 },
    actionButton:        { x: 1035, y: 2802 },
    mineCenter:          { x: 720,  y: 1280 },
    // Бомбы и предметы
    bombOfPlenty:        { x: 497,  y: 2502 },
    transmuterBomb:      { x: 1106, y: 2514 },
    gemBomb:             { x: 193,  y: 2333 },
    cherryBomb:          { x: 345,  y: 2333 },
    batteryBomb:         { x: 497,  y: 2333 },
    d20Bomb:             { x: 649,  y: 2333 },
    infinityBomb:        { x: 954,  y: 2505 },
    chargeMagnet:        { x: 800,  y: 2365 },
    // Магазин и жуки (Lootbug)
    shopButton:          { x: 1209, y: 2964 },
    shopCloseX:          { x: 892,  y: 2964 },
    lootbugSpot:         { x: 1075, y: 1510 },
    lootbugBuyChecked:   { x: 621,  y: 1410 },
    lootbugCloseBotX:    { x: 719,  y: 2944 },
    lootbugCloseTopX:    { x: 1237, y: 693  },
    // Ивент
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
    clickDelay: 110,
    farmFinishOresEnabled: true,
    farmFinishMode: "PORTAL",         // "PORTAL" (CV с Войд-дроном) | "FIXED" (фикс. удары без CV)
    farmFinishFixedTaps: 6,
    farmFinishMaxSec: 5,
    farmFinishTapDelayMs: 50,
    farmFinishBurstTaps: 2,
    autoFarmMinutes: 15,
    autoChargeCycles: 1,
    autoFreebiesEnabled: true,
    freebieCheckIntervalSec: 15,
    autoLootbugEnabled: true,
    lootbugCheckIntervalSec: 20,
    lootbugBuyChecked: true,
    oledCurtainEnabled: true,
    oledCurtainOpacity: 95,           // 85, 92, 95, 98, 100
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
    isCollapsed: false,
    currentMode: "AUTO",          // "FARM" | "CHARGE" | "AUTO" | "EVENT"
    autoPhase: "FARM",
    autoFarmElapsedMs: 0,
    autoChargeDone: 0,
    eventHybridPhase: "EVENT",
    eventElapsedMs: 0,
    eventChargeDone: 0,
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
                settings: cloneSettings({ oledCurtainOpacity: 100, sleepTimerMinutes: 240 })
            }
        ];
    }

    let profiles = db.get("profiles", null);
    if (!profiles || !profiles.length) {
        profiles = starterProfiles();
        db.put("profiles", profiles);
    }
    for (let i = 0; i < profiles.length; i++) {
        profiles[i].settings = cloneSettings(profiles[i].settings);
        if (!profiles[i].mode) profiles[i].mode = "AUTO";
    }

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
        }
    };
})();

const config = Storage.getConfig();
const lifetimeStats = Storage.getLifetime();
state.currentMode = Storage.getActiveProfile().mode || "AUTO";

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

    // Жёсткая проверка размеров и валидности кадра защищает от вылетов images.pixel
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
// 4. ПЛАВАЮЩИЙ ИНТЕРФЕЙС (Hud)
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

    let win = floaty.window(
        <vertical id="rootBox" padding="8dp">
            <vertical id="panelExpanded" w="142dp">
                <horizontal gravity="center_vertical" marginBottom="6dp">
                    <text id="dragHandle" text="⠿ v 2.5.3" textSize="10sp" textColor="#94A3B8" gravity="center_vertical" layout_weight="1" h="24dp"/>
                    <button id="btnCurtain" text="🌑" textSize="11sp" textColor="#FFFFFF" w="28dp" h="24dp" padding="0dp" marginRight="4dp"/>
                    <button id="btnCollapse" text="➖" textSize="10sp" textColor="#E2E8F0" w="28dp" h="24dp" padding="0dp"/>
                </horizontal>

                <vertical id="cardStats" padding="6dp" marginBottom="6dp">
                    <horizontal gravity="center_vertical" marginBottom="2dp">
                        <text id="txtStatusDot" text="● ПАУЗА" textSize="9sp" textColor="#F59E0B" layout_weight="1"/>
                        <text id="txtTimer" text="00:00:00" textSize="9sp" textColor="#E2E8F0"/>
                    </horizontal>
                    <text id="txtProfile" text="📌 Профиль" textSize="9sp" textColor="#93C5FD" maxLines="1" ellipsize="end" marginBottom="2dp"/>
                    <text id="txtStats" text="💣0  ⚡0  🪲0  🎁0" textSize="9sp" textColor="#CBD5E1" gravity="center" marginBottom="2dp"/>
                    <text id="txtSleepInfo" text="" textSize="8sp" textColor="#FBBF24" gravity="center" visibility="gone" marginBottom="2dp"/>
                    <text id="txtAutoInfo" text="Режим" textSize="9sp" textColor="#5EEAD4" gravity="center"/>
                    <frame id="progressBg" w="126dp" h="5dp" marginTop="3dp">
                        <view id="progressFill" w="0dp" h="5dp"/>
                    </frame>
                </vertical>

                <button id="btnToggle" text="▶ Старт" textSize="11sp" textColor="#FFFFFF" w="142dp" h="32dp" padding="0dp" marginBottom="5dp"/>
                <button id="btnMode" text="🔄 Авто-цикл" textSize="11sp" textColor="#FFFFFF" w="142dp" h="32dp" padding="0dp" marginBottom="5dp"/>

                <horizontal marginBottom="5dp">
                    <button id="btnProfiles" text="🎛 Проф." textSize="10sp" textColor="#FFFFFF" w="69dp" h="30dp" padding="0dp" marginRight="4dp"/>
                    <button id="btnSettings" text="⚙ Настр." textSize="10sp" textColor="#FFFFFF" w="69dp" h="30dp" padding="0dp"/>
                </horizontal>

                <button id="btnExit" text="✖ Выход" textSize="10sp" textColor="#FECACA" w="142dp" h="28dp" padding="0dp"/>
            </vertical>

            <horizontal id="panelPill" visibility="gone" gravity="center_vertical" padding="2dp">
                <text id="pillDrag" text="⠿" textSize="13sp" textColor="#94A3B8" gravity="center" w="24dp" h="32dp"/>
                <button id="btnPillToggle" text="▶" textSize="12sp" textColor="#FFFFFF" w="36dp" h="32dp" padding="0dp" marginRight="4dp"/>
                <button id="btnPillCurtain" text="🌑" textSize="11sp" textColor="#FFFFFF" w="32dp" h="32dp" padding="0dp" marginRight="4dp"/>
                <button id="btnExpand" text="⛶" textSize="12sp" textColor="#E2E8F0" w="32dp" h="32dp" padding="0dp"/>
            </horizontal>
        </vertical>
    );

    win.setPosition(20, 360);

    ui.run(() => {
        setRoundedBg(win.rootBox, "#E60F172A", 14, "#334155");
        setRoundedBg(win.cardStats, "#1E293B", 10, "#334155");
        setRoundedBg(win.progressBg, "#334155", 3);
        setRoundedBg(win.progressFill, "#14B8A6", 3);
        setRoundedBg(win.btnCollapse, "#334155", 8);
        setRoundedBg(win.btnProfiles, "#475569", 9);
        setRoundedBg(win.btnSettings, "#334155", 9);
        setRoundedBg(win.btnExit, "#7F1D1D", 9, "#991B1B");
        setRoundedBg(win.btnExpand, "#334155", 9);
    });

    function attachDrag(view) {
        let sx = 0, sy = 0, wx = 0, wy = 0;
        view.setOnTouchListener((v, ev) => {
            if (ev.getAction() === ev.ACTION_DOWN) {
                sx = ev.getRawX(); sy = ev.getRawY();
                wx = win.getX(); wy = win.getY();
            } else if (ev.getAction() === ev.ACTION_MOVE) {
                win.setPosition(wx + (ev.getRawX() - sx), wy + (ev.getRawY() - sy));
            }
            return true;
        });
    }
    attachDrag(win.dragHandle);
    attachDrag(win.pillDrag);

    let lastFillColor = "";
    let lastFillWidth = -1;

    return {
        win: win,
        setCollapsed: function(collapse) {
            state.isCollapsed = collapse;
            ui.run(() => {
                win.panelExpanded.setVisibility(collapse ? 8 : 0);
                win.panelPill.setVisibility(collapse ? 0 : 8);
            });
        },
        updateCurtainBtn: function() {
            ui.run(() => {
                if (config.oledCurtainEnabled) {
                    win.btnCurtain.setText("🌑");
                    win.btnPillCurtain.setText("🌑");
                    setRoundedBg(win.btnCurtain, "#312E81", 8, "#6366F1");
                    setRoundedBg(win.btnPillCurtain, "#312E81", 9, "#6366F1");
                } else {
                    win.btnCurtain.setText("☀");
                    win.btnPillCurtain.setText("☀");
                    setRoundedBg(win.btnCurtain, "#334155", 8);
                    setRoundedBg(win.btnPillCurtain, "#334155", 9);
                }
            });
        },
        updateModeBtn: function() {
            ui.run(() => {
                const map = {
                    FARM:   { text: "💣 Фарм",      bg: "#2563EB" },
                    CHARGE: { text: "⚡ Зарядка",   bg: "#7C3AED" },
                    AUTO:   { text: "🔄 Авто-цикл", bg: "#0D9488" },
                    EVENT:  { text: "🎄 Ивент",     bg: "#BE185D" }
                };
                let m = map[state.currentMode] || map.AUTO;
                win.btnMode.setText(m.text);
                setRoundedBg(win.btnMode, m.bg, 9);
            });
            this.updateTelemetry();
        },
        setPausedUI: function(paused) {
            ui.run(() => {
                if (paused) {
                    win.txtStatusDot.setText("● ПАУЗА");
                    win.txtStatusDot.setTextColor(colors.parseColor("#F59E0B"));
                    win.btnToggle.setText("▶ Старт");
                    win.btnPillToggle.setText("▶");
                    setRoundedBg(win.btnToggle, "#D97706", 9);
                    setRoundedBg(win.btnPillToggle, "#D97706", 9);
                } else {
                    win.txtStatusDot.setText("● РАБОТА");
                    win.txtStatusDot.setTextColor(colors.parseColor("#10B981"));
                    win.btnToggle.setText("⏸ Пауза");
                    win.btnPillToggle.setText("⏸");
                    setRoundedBg(win.btnToggle, "#059669", 9);
                    setRoundedBg(win.btnPillToggle, "#059669", 9);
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
                    : ("💣" + s.farmThrows + "  ⚡" + s.chargeCycles + "  🪲" + s.lootbugs + "  🎁" + s.freebies));

                if (config.sleepTimerMinutes > 0) {
                    let rem = Math.max(0, (config.sleepTimerMinutes * 60000 - state.sleepElapsedMs) / 1000);
                    win.txtSleepInfo.setText("🌙 Сон через " + formatDuration(rem));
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
                        infoText = "⏳ Сброс через " + formatMMSS(Math.max(0, (targetMs - state.autoFarmElapsedMs) / 1000));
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
                            infoText = "⏳ Бомбы через " + formatMMSS(Math.max(0, (targetMs - state.eventElapsedMs) / 1000));
                        } else {
                            fillColor = "#A855F7";
                            infoText = "⚡ Сброс (" + (state.eventChargeDone + 1) + "/" + config.autoChargeCycles + ")";
                        }
                    } else {
                        infoText = "🎄 Режим: Ивент 24/7";
                    }
                } else {
                    infoText = (state.currentMode === "FARM") ? "Режим: Фарм (Slow)" : "Режим: Зарядка (All)";
                }

                win.txtAutoInfo.setText(infoText);

                if (lastFillColor !== fillColor) {
                    setRoundedBg(win.progressFill, fillColor, 3);
                    lastFillColor = fillColor;
                }
                let maxW = win.progressBg.getWidth() || Math.round(126 * DENSITY);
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

    function findSurvivingOreTargets(img) {
        if (!img) return [];
        let targets = [];
        for (let y = 620; y <= 2040; y += 16) {
            for (let x = 240; x <= 1200; x += 16) {
                if (isPurplePortalPixel(images.pixel(img, x, y))) {
                    let merged = false;
                    for (let i = 0; i < targets.length; i++) {
                        let dx = x - targets[i].x, dy = y - targets[i].y;
                        if (dx * dx + dy * dy <= 22500) {
                            targets[i].hits++;
                            merged = true;
                            break;
                        }
                    }
                    if (!merged) {
                        targets.push({ x: x, y: y, hits: 1 });
                    }
                }
            }
        }
        let valid = [];
        for (let i = 0; i < targets.length; i++) {
            if (targets[i].hits >= 2) valid.push(targets[i]);
        }
        return valid;
    }

    function isOreTargetAlive(img, cx, cy) {
        if (!img) return false;
        let x1 = Math.max(200, cx - 80), x2 = Math.min(1240, cx + 80);
        let y1 = Math.max(580, cy - 80), y2 = Math.min(2080, cy + 80);
        let hits = 0;
        for (let y = y1; y <= y2; y += 16) {
            for (let x = x1; x <= x2; x += 16) {
                if (isPurplePortalPixel(images.pixel(img, x, y))) {
                    if (++hits >= 2) return true;
                }
            }
        }
        return false;
    }

    function isEventOpen(img) {
        if (!img) return false;
        let infoC = images.pixel(img, 1355, 368);
        return isWhite(images.pixel(img, COORDS.eventCloseX.x, COORDS.eventCloseX.y)) &&
               isRed(images.pixel(img, 845, COORDS.eventCloseX.y)) &&
               isRed(images.pixel(img, 720, 2770)) &&
               isWhite(images.pixel(img, 1008, 2770)) &&
               colors.green(infoC) > 130 && colors.red(infoC) < 40;
    }

    function isEventFightOpen(img) {
        return !!img && isDark(images.pixel(img, 720, 2315)) && isDark(images.pixel(img, 720, 793));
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

    // v 2.5.3: безопасный попиксельный поиск кнопки Claim (без images.findColor)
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
        findSurvivingOreTargets: findSurvivingOreTargets,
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
        click(pt.x + random(-4, 4), pt.y + random(-4, 4));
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
        click(COORDS.lootbugSpot.x + random(-8, 8), COORDS.lootbugSpot.y + random(-8, 8));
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

    function finishSurvivingOres() {
        if (!config.farmFinishOresEnabled || state.isPaused) return;

        if (config.farmFinishMode === "FIXED") {
            let taps = Math.max(1, config.farmFinishFixedTaps);
            for (let k = 0; k < taps && !state.isPaused; k++) {
                if (!Engine.isGameForeground(true)) return;
                click(COORDS.mineCenter.x + random(-25, 25), COORDS.mineCenter.y + random(-25, 25));
                sleep(config.farmFinishTapDelayMs + random(0, 12));
            }
            state.stats.farmFinished++;
            lifetimeStats.farmFinished++;
            return;
        }

        Screen.withCurtainHidden(function(rawCapture) {
            let img0 = rawCapture();
            let targets = Vision.findSurvivingOreTargets(img0);
            if (!targets.length) return;

            state.stats.farmFinished++;
            lifetimeStats.farmFinished++;

            let startMs = Date.now();
            let maxMs = Math.max(1, config.farmFinishMaxSec) * 1000;
            let burst = Math.max(1, config.farmFinishBurstTaps);

            while (!state.isPaused && targets.length > 0 && (Date.now() - startMs < maxMs)) {
                for (let k = 0; k < burst && !state.isPaused; k++) {
                    if (!Engine.isGameForeground(true)) return;
                    click(COORDS.mineCenter.x + random(-25, 25), COORDS.mineCenter.y + random(-25, 25));
                    sleep(config.farmFinishTapDelayMs + random(0, 12));
                }

                sleep(95);
                let img = rawCapture();
                if (!img) break;

                let remaining = [];
                for (let i = 0; i < targets.length; i++) {
                    if (Vision.isOreTargetAlive(img, targets[i].x, targets[i].y)) {
                        remaining.push(targets[i]);
                    }
                }
                targets = remaining;
            }
        });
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

            // Если Watchdog закрывал постороннее окно (например, магазин), делаем свежий кадр
            let freshImg = wasBombOpen ? img : Screen.captureClean();
            if (Vision.detectFireMode(freshImg) === "SLOW") {
                state.lastFireSyncCheck = Date.now();
            } else {
                ensureFireMode("SLOW", false);
            }
            checkFreebies(freshImg);
        }
        if (state.isPaused) return;

        if (!safeClick(COORDS.transmuterBomb)) return;
        sleep(config.clickDelay + random(0, 20));
        if (state.isPaused || !safeClick(COORDS.actionButton)) return;
        sleep(config.clickDelay + random(0, 20));
        if (state.isPaused || !safeClick(COORDS.bombOfPlenty)) return;
        sleep(config.clickDelay + random(0, 20));
        if (state.isPaused || !safeClick(COORDS.actionButton)) return;

        state.stats.farmThrows++;
        lifetimeStats.farmThrows++;
        sleep(config.floorRespawnDelay + random(0, 40));

        finishSurvivingOres();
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
            else if (Vision.isShopOpen(img)) { safeClick(COORDS.shopCloseX); sleep(420); }

            img = Screen.captureClean();
            if (!Vision.isEventOpen(img)) {
                if (!safeClick(COORDS.eventButton)) return false;
                sleep(650);
                img = Screen.captureClean();
            }
        }

        if (!Vision.isEventOpen(img)) {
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
            sleep(400);
        }
        return true;
    }

    function runEventStep() {
        if (config.oledCurtainEnabled && config.eventOreSwipeMode && config.eventCollectOres) {
            if (!Engine.isGameForeground(true)) return;
            swipe(360, 850, 360, 2255, 500);
            sleep(60);
            if (!state.isPaused && Engine.isGameForeground(true)) {
                swipe(1080, 2255, 1080, 850, 500);
            }
            state.stats.eventOres += 2;
            lifetimeStats.eventOres += 2;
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
                            if (!safeClick({ x: cols[ci], y: cy })) return;
                            state.stats.eventOres++;
                            lifetimeStats.eventOres++;
                            sleep(45);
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
            if (Vision.isEventOpen(Screen.captureClean())) {
                safeClick(COORDS.eventCloseX);
                sleep(500);
            }
        }
    };
})();

// ============================================================================
// 7. ДВИЖОК, ТАЙМЕРЫ И МЕНЮ (Engine & Menus)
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
            Screen.dim();
        }
        Hud.setPausedUI(paused);
        if (config.autoCollapseOnStart) Hud.setCollapsed(!paused);
        Hud.updateTelemetry();
    },
    toggleRun: function() {
        if (state.isPaused) {
            if (!Engine.isGameForeground(false)) return toast("Откройте Idle Obelisk Miner!");
            if (Engine.isBatteryLow()) return toast("🔋 Заряд ≤ " + config.batteryMinPercent + "%! Подключите зарядку.");
            state.lastFireSyncCheck = 0;
            state.watchdogMissCount = 0;
            Engine.setPaused(false);
            toast("Запуск");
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
        state.watchdogMissCount = 0;
        state.lastFireSyncCheck = 0;
        Hud.updateModeBtn();

        if (syncFire) {
            let gen = ++state.fireSyncGeneration;
            threads.start(function() {
                try {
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
        Screen.close();
        Hud.close();
        exit();
    }
};

const Menus = (function() {
    const modeLabel = (m) => ({ FARM: "💣 Фарм", CHARGE: "⚡ Зарядка", AUTO: "🔄 Авто-цикл", EVENT: "🎄 Ивент" }[m] || m);
    const cherryLabel = (t) => ({ GEM: "💎 Gem Bomb", D20: "🎲 D20 Bomb", BATTERY: "🔋 Battery Bomb" }[t || config.cherryTarget]);

    function promptInt(title, key, minVal, maxVal) {
        let val = dialogs.rawInput(title, String(config[key]));
        if (val === null) return false;
        let num = parseInt(val, 10);
        if (isNaN(num) || num < minVal || (maxVal !== undefined && num > maxVal)) return false;
        config[key] = num;
        Storage.syncActiveConfig();
        Hud.updateTelemetry();
        return true;
    }

    function toggleKey(key) {
        config[key] = !config[key];
        Storage.syncActiveConfig();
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

    function editProfile(prof) {
        while (true) {
            let c = dialogs.select("Профиль: " + prof.name, [
                "▶ Активировать\n   ↳ Загрузит настройки и запустит режим",
                "🎮 Стартовый режим: " + modeLabel(prof.mode) + "\n   ↳ Режим при выборе этого профиля",
                "⚙ Настроить параметры\n   ↳ Откроет меню настроек для профиля",
                "💾 Перезаписать текущими настройками\n   ↳ Сохранит текущие параметры сюда",
                "🏷 Переименовать\n   ↳ Задать своё название",
                "📋 Дублировать\n   ↳ Создать копию",
                "🗑 Удалить\n   ↳ Убрать профиль из списка",
                "⬅ Назад"
            ]);
            if (c === -1 || c === 7) break;
            if (c === 0) { activateProfile(prof); break; }
            else if (c === 1) {
                let modes = ["FARM", "CHARGE", "AUTO", "EVENT"];
                let mc = dialogs.select("Стартовый режим", ["💣 Фарм", "⚡ Зарядка", "🔄 Авто-цикл", "🎄 Ивент"]);
                if (mc >= 0) {
                    prof.mode = modes[mc];
                    Storage.saveProfiles();
                    if (prof.id === Storage.getActiveId()) Engine.switchMode(prof.mode, true);
                }
            } else if (c === 2) {
                if (prof.id !== Storage.getActiveId()) activateProfile(prof);
                openRoot();
                break;
            } else if (c === 3 && dialogs.confirm("Перезаписать «" + prof.name + "»?")) {
                prof.settings = Storage.cloneSettings(config);
                prof.mode = state.currentMode;
                Storage.saveProfiles();
                toast("Обновлено");
            } else if (c === 4) {
                let n = dialogs.rawInput("Новое название:", prof.name);
                if (n && n.trim()) { prof.name = n.trim(); Storage.saveProfiles(); Hud.updateTelemetry(); }
            } else if (c === 5) {
                let cn = dialogs.rawInput("Название копии:", prof.name + " (копия)");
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
                else if (dialogs.confirm("Удалить «" + prof.name + "»?")) {
                    list.splice(list.indexOf(prof), 1);
                    if (prof.id === Storage.getActiveId()) activateProfile(list[0]);
                    else Storage.saveProfiles();
                    break;
                }
            }
        }
    }

    function openProfiles() {
        while (true) {
            let list = Storage.getProfiles(), items = [];
            for (let i = 0; i < list.length; i++) {
                let p = list[i], mark = (p.id === Storage.getActiveId()) ? "✅ " : "▫ ";
                items.push(mark + p.name + "\n   ↳ " + modeLabel(p.mode) + (p.settings.oledCurtainEnabled ? " | 🌑" : ""));
            }
            let iCreate = items.length; items.push("➕ Создать профиль\n   ↳ На базе текущих настроек");
            let iReset  = items.length; items.push("♻ Добавить базовые шаблоны\n   ↳ 🔋, 💎, 🎄, 🌙");
            items.push("⬅ Назад");

            let c = dialogs.select("🎛 Профили", items);
            if (c === -1 || c === items.length - 1) break;
            if (c < list.length) editProfile(list[c]);
            else if (c === iCreate) {
                let n = dialogs.rawInput("Название профиля:", "⭐ Мой профиль");
                if (n && n.trim()) {
                    let np = { id: "prof_" + Date.now(), name: n.trim(), mode: state.currentMode, settings: Storage.cloneSettings(config) };
                    list.push(np);
                    activateProfile(np);
                }
            } else if (c === iReset && dialogs.confirm("Добавить стартовые шаблоны?")) {
                let st = Storage.createStarters();
                for (let i = 0; i < st.length; i++) { st[i].id = "prof_" + Date.now() + "_" + i; list.push(st[i]); }
                Storage.saveProfiles();
            }
        }
    }

    function openRoot() {
        while (true) {
            let c = dialogs.select("⚙ Настройки (" + APP_VERSION + ")", [
                "🎛 Профили (" + Storage.getActiveProfile().name + ")\n   ↳ Выбор и редактирование пресетов",
                "🎄 Ивент\n   ↳ Руды, снежинки, окно Seasonal и гибрид с бомбами",
                "💣 Фарм и Зарядка\n   ↳ Добивание киркой, цель Cherry, повторы, задержки",
                "🔄 Авто-цикл (Фарм ⇄ Зарядка)\n   ↳ Интервал сброса бомб в минутах",
                "👁 Умные функции (Жуки и Freebies)\n   ↳ Авто-подарки и охота на жуков",
                "🌑 OLED и Интерфейс\n   ↳ Чёрная шторка, яркость, авто-пилюля",
                "🛡 Watchdog, Батарея и Сон\n   ↳ Анти-застревание, Battery Guard, таймер сна",
                "📊 Статистика и Сброс\n   ↳ Сводка за сессию и за всё время",
                "✅ Закрыть"
            ]);
            if (c === -1 || c === 8) break;
            if (c === 0) openProfiles();
            else if (c === 1) {
                while (true) {
                    let s = dialogs.select("🎄 Настройки Ивента", [
                        "⛏ Собирать руды: " + (config.eventCollectOres ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Добыча руд по краям пути",
                        "👆 Способ добычи: " + (config.eventOreSwipeMode ? "Свайп" : "Умный тап") + "\n   ↳ Умный тап бьёт только занятые слоты",
                        "❄ Ловить снежинки: " + (config.eventCatchSnowflakes ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Белые, золотые и голубые снежинки",
                        "📌 Сворачивать Seasonal: " + (config.eventAutoCollapseSeasonal ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Прячет верхний список статистики",
                        "💣 Гибрид с бомбами: " + (config.eventHybridBombMinutes > 0 ? config.eventHybridBombMinutes + " мин" : "ВЫКЛ") + "\n   ↳ Выходит раз в N мин на Зарядку бомб",
                        "⏱ Задержка цикла Ивента: " + config.eventLoopDelayMs + " мс\n   ↳ Пауза между проходами поля",
                        "⬅ Назад"
                    ]);
                    if (s === -1 || s === 6) break;
                    if (s === 0) toggleKey("eventCollectOres");
                    else if (s === 1) toggleKey("eventOreSwipeMode");
                    else if (s === 2) toggleKey("eventCatchSnowflakes");
                    else if (s === 3) toggleKey("eventAutoCollapseSeasonal");
                    else if (s === 4) { if (promptInt("Гибрид с бомбами в мин (0 = 24/7 Ивент):", "eventHybridBombMinutes", 0)) state.eventElapsedMs = 0; }
                    else if (s === 5) promptInt("Пауза цикла Ивента (мс, от 100):", "eventLoopDelayMs", 100);
                }
            } else if (c === 2) {
                while (true) {
                    let fmLabel = (config.farmFinishMode === "FIXED") ? "🔨 Фикс. удары (без CV)" : "🔮 По порталам (CV)";
                    let s = dialogs.select("💣 Фарм и Зарядка", [
                        "⛏ Добивать руду киркой: " + (config.farmFinishOresEnabled ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Добивает выжившие камни в центре поля",
                        "⚙ Метод добивания: " + fmLabel + "\n   ↳ По порталам (с Войд-дроном) или фикс. число ударов",
                        "🔨 Ударов в Фикс-режиме: " + config.farmFinishFixedTaps + " шт.\n   ↳ Сколько раз бить после бомб (если метод «Фикс. удары»)",
                        "👆 Ударов за серию (CV): " + config.farmFinishBurstTaps + " шт.\n   ↳ Сколько раз бить до перепроверки порталов (1–2 точнее)",
                        "⏱ Лимит добивания (CV): " + config.farmFinishMaxSec + " сек\n   ↳ Макс. секунд на этаж в режиме «По порталам»",
                        "⚡ Пауза ударов кирки: " + config.farmFinishTapDelayMs + " мс\n   ↳ Скорость тапов киркой в центр (мин. 30 мс)",
                        "🍒 Цель Cherry: " + cherryLabel() + "\n   ↳ Какую бомбу усиливать зарядом Cherry",
                        "🔁 Повторов комбо: " + config.comboRepeats + "\n   ↳ Сколько раз крутить связку за Зарядку",
                        "🎯 Выстрелов за нажатие: " + config.shotsPerBomb + "\n   ↳ Кликов по Fire на каждую бомбу",
                        "🧲 Кликов по магниту: " + config.magnetClicks + "\n   ↳ Сколько Charge Magnet нажимать",
                        "⏱ Пауза этажа (Фарм): " + config.floorRespawnDelay + " мс\n   ↳ Ожидание взрыва и появления этажа",
                        "⚡ Задержка кликов: " + config.clickDelay + " мс\n   ↳ Пауза между тапами по бомбам (мин. 40 мс)",
                        "⬅ Назад"
                    ]);
                    if (s === -1 || s === 12) break;
                    if (s === 0) toggleKey("farmFinishOresEnabled");
                    else if (s === 1) {
                        config.farmFinishMode = (config.farmFinishMode === "PORTAL") ? "FIXED" : "PORTAL";
                        Storage.syncActiveConfig();
                    }
                    else if (s === 2) promptInt("Сколько ударов киркой делать после бомб (1–30):", "farmFinishFixedTaps", 1, 30);
                    else if (s === 3) promptInt("Ударов киркой за одну серию в CV-режиме (1–5):", "farmFinishBurstTaps", 1, 5);
                    else if (s === 4) promptInt("Максимум секунд добивания на этаж:", "farmFinishMaxSec", 1, 30);
                    else if (s === 5) promptInt("Пауза между ударами кирки (мс):", "farmFinishTapDelayMs", 30, 300);
                    else if (s === 6) {
                        let t = ["BATTERY", "GEM", "D20"], tc = dialogs.select("Цель для Cherry", ["🔋 Battery", "💎 Gem", "🎲 D20"]);
                        if (tc >= 0) { config.cherryTarget = t[tc]; Storage.syncActiveConfig(); }
                    } else if (s === 7) promptInt("Повторов комбо в Зарядке:", "comboRepeats", 1);
                    else if (s === 8) promptInt("Выстрелов на одну бомбу:", "shotsPerBomb", 1);
                    else if (s === 9) promptInt("Кликов по Charge Magnet:", "magnetClicks", 1);
                    else if (s === 10) promptInt("Пауза этажа в мс:", "floorRespawnDelay", 0);
                    else if (s === 11) promptInt("Задержка между кликами (мс):", "clickDelay", 40);
                }
            } else if (c === 3) {
                while (true) {
                    let s = dialogs.select("🔄 Авто-цикл", [
                        "⏳ Минут Фарма до сброса: " + config.autoFarmMinutes + " мин\n   ↳ Считается только во время работы",
                        "⚡ Циклов Зарядки за сброс: " + config.autoChargeCycles + "\n   ↳ Сколько раз сбросить бомбы перед возвратом",
                        "⬅ Назад"
                    ]);
                    if (s === -1 || s === 2) break;
                    if (s === 0) promptInt("Минут Фарма до Зарядки:", "autoFarmMinutes", 1);
                    else if (s === 1) promptInt("Циклов Зарядки за сброс:", "autoChargeCycles", 1);
                }
            } else if (c === 4) {
                while (true) {
                    let s = dialogs.select("👁 Умные функции", [
                        "🎁 Авто-сбор Freebies: " + (config.autoFreebiesEnabled ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Следит за полоской магазина и нажимает Claim",
                        "⏱ Интервал Freebies: " + config.freebieCheckIntervalSec + " сек\n   ↳ Как часто проверять магазин",
                        "🪲 Охота на жуков: " + (config.autoLootbugEnabled ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Проверяет точку спавна Lootbug",
                        "⏱ Интервал жуков: " + config.lootbugCheckIntervalSec + " сек\n   ↳ Как часто проверять жука",
                        "💎 Покупать Buy Checked: " + (config.lootbugBuyChecked ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Нажимает Buy Checked перед закрытием жука",
                        "⬅ Назад"
                    ]);
                    if (s === -1 || s === 5) break;
                    if (s === 0) toggleKey("autoFreebiesEnabled");
                    else if (s === 1) promptInt("Интервал Freebies (сек):", "freebieCheckIntervalSec", 5);
                    else if (s === 2) toggleKey("autoLootbugEnabled");
                    else if (s === 3) promptInt("Интервал жуков (сек):", "lootbugCheckIntervalSec", 5);
                    else if (s === 4) toggleKey("lootbugBuyChecked");
                }
            } else if (c === 5) {
                while (true) {
                    let s = dialogs.select("🌑 OLED и Интерфейс", [
                        "🌑 Чёрная OLED-шторка: " + (config.oledCurtainEnabled ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Гасит экран поверх игры во время работы",
                        "🌗 Плотность шторки: " + config.oledCurtainOpacity + "%\n   ↳ Насколько сильно затемнять экран",
                        "🔅 Яркость 1/255: " + (config.dimScreenEnabled ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Снижает яркость при Старте",
                        "💊 Авто-пилюля при старте: " + (config.autoCollapseOnStart ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Сворачивает панель при Старте",
                        "⬅ Назад"
                    ]);
                    if (s === -1 || s === 4) break;
                    if (s === 0) { toggleKey("oledCurtainEnabled"); Hud.updateCurtainBtn(); }
                    else if (s === 1) {
                        let ops = [85, 92, 95, 98, 100], oc = dialogs.select("Плотность шторки", ["85%", "92%", "95%", "98%", "100% (чёрный)"]);
                        if (oc >= 0) { config.oledCurtainOpacity = ops[oc]; Storage.syncActiveConfig(); }
                    } else if (s === 2) toggleKey("dimScreenEnabled");
                    else if (s === 3) toggleKey("autoCollapseOnStart");
                }
            } else if (c === 6) {
                while (true) {
                    let s = dialogs.select("🛡 Watchdog, Батарея и Сон", [
                        "🛡 Watchdog: " + (config.watchdogEnabled ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Закрывает случайные окна с X",
                        "🔁 Попыток Watchdog: " + config.watchdogMaxRetries + "\n   ↳ Попыток до автопаузы",
                        "📱 Автопауза вне игры: " + (config.safetyCheckEnabled ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Стоп при сворачивании игры",
                        "🔋 Battery Guard: " + (config.batteryGuardEnabled ? "ВКЛ (≤ " + config.batteryMinPercent + "%)" : "ВЫКЛ") + "\n   ↳ Пауза при низком заряде на батарее",
                        "🌙 Таймер сна: " + (config.sleepTimerMinutes > 0 ? config.sleepTimerMinutes + " мин" : "ВЫКЛ") + "\n   ↳ Автопауза через N мин работы",
                        "⬅ Назад"
                    ]);
                    if (s === -1 || s === 5) break;
                    if (s === 0) toggleKey("watchdogEnabled");
                    else if (s === 1) promptInt("Попыток Watchdog до паузы:", "watchdogMaxRetries", 1);
                    else if (s === 2) toggleKey("safetyCheckEnabled");
                    else if (s === 3) {
                        toggleKey("batteryGuardEnabled");
                        if (config.batteryGuardEnabled) promptInt("Порог заряда батареи (%):", "batteryMinPercent", 5, 95);
                    } else if (s === 4) {
                        if (promptInt("Таймер сна в минутах (0 = выкл):", "sleepTimerMinutes", 0)) state.sleepElapsedMs = 0;
                    }
                }
            } else if (c === 7) {
                while (true) {
                    let s = dialogs.select("📊 Статистика и Сброс", [
                        "📈 Сводка (Сессия + За всё время)\n   ↳ Подробный отчёт",
                        "🔄 Обнулить счётчики сессии\n   ↳ Общая статистика останется",
                        "🗑 Обнулить общую статистику\n   ↳ Очистить накопленные цифры",
                        "♻ Сбросить настройки профиля\n   ↳ Вернёт значения по умолчанию",
                        "⬅ Назад"
                    ]);
                    if (s === -1 || s === 4) break;
                    if (s === 0) dialogs.alert("Сводка статистики", statsReport());
                    else if (s === 1) {
                        for (let k in state.stats) state.stats[k] = 0;
                        state.autoFarmElapsedMs = state.eventElapsedMs = state.sleepElapsedMs = 0;
                        Hud.updateTelemetry();
                        toast("Сессия обнулена");
                    } else if (s === 2 && dialogs.confirm("Очистить общую статистику за всё время?")) {
                        Storage.resetLifetime();
                        toast("Очищено");
                    } else if (s === 3 && dialogs.confirm("Сбросить настройки профиля «" + Storage.getActiveProfile().name + "»?")) {
                        Storage.resetActiveConfig();
                        Hud.updateCurtainBtn();
                        Hud.updateTelemetry();
                        toast("Сброшено");
                    }
                }
            }
        }
    }

    return {
        openRoot: openRoot,
        openProfiles: openProfiles,
        statsReport: statsReport
    };
})();

// ============================================================================
// 8. ПРИВЯЗКА КНОПОК И ЗАПУСК ПОТОКОВ
// ============================================================================

Hud.win.btnCollapse.click(() => Hud.setCollapsed(true));
Hud.win.btnExpand.click(() => Hud.setCollapsed(false));
Hud.win.btnToggle.click(() => Engine.toggleRun());
Hud.win.btnPillToggle.click(() => Engine.toggleRun());

function quickCurtainToggle() {
    config.oledCurtainEnabled = !config.oledCurtainEnabled;
    Storage.syncActiveConfig();
    Hud.updateCurtainBtn();
    Screen.syncCurtain();
    toast(config.oledCurtainEnabled ? "OLED-шторка ВКЛ" : "OLED-шторка ВЫКЛ");
}
Hud.win.btnCurtain.click(quickCurtainToggle);
Hud.win.btnPillCurtain.click(quickCurtainToggle);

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

// Главный рабочий поток (под защитой try/catch от зависаний)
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