// авто бомбы v 2.3.1 (Idle Obelisk Miner — Google Pixel 7 Pro 1440x3120)
auto.waitFor();

if (!requestScreenCapture(false)) {
    toast("Нет разрешения на захват экрана! Выход.");
    exit();
}

const GAME_PACKAGE = "com.checkbox.minershminer";
const profileStorage = storages.create("iom_autoclicker_profiles_v21");
const DENSITY = context.getResources().getDisplayMetrics().density;

const DEFAULT_SETTINGS = {
    cherryTarget: "BATTERY",          // "BATTERY" | "GEM" | "D20"
    comboRepeats: 5,
    magnetClicks: 3,
    shotsPerBomb: 1,
    floorRespawnDelay: 400,
    clickDelay: 110,
    autoFarmMinutes: 15,
    autoChargeCycles: 1,
    autoFreebiesEnabled: true,
    freebieCheckIntervalSec: 15,
    autoLootbugEnabled: true,
    lootbugCheckIntervalSec: 20,
    lootbugBuyChecked: true,
    oledCurtainEnabled: true,
    oledCurtainOpacity: 95,           // 85, 92, 95, 98, 100 (%)
    dimScreenEnabled: true,
    autoCollapseOnStart: true,
    safetyCheckEnabled: true,
    watchdogEnabled: true,
    watchdogMaxRetries: 4,
    batteryGuardEnabled: true,
    batteryMinPercent: 15,
    sleepTimerMinutes: 0,
    // Ивент
    eventCollectOres: true,
    eventOreSwipeMode: false,
    eventCatchSnowflakes: true,
    eventAutoCollapseSeasonal: true,  // v 2.3.1: авто-сворачивание верхнего окна Seasonal
    eventLoopDelayMs: 250,
    eventHybridBombMinutes: 0
};

function cloneSettings(src) {
    let out = {};
    for (let k in DEFAULT_SETTINGS) {
        out[k] = (src && src[k] !== undefined) ? src[k] : DEFAULT_SETTINGS[k];
    }
    return out;
}

function createStarterProfiles() {
    return [
        {
            id: "prof_cap",
            name: "🔋 Разгон капа",
            mode: "AUTO",
            settings: cloneSettings({
                cherryTarget: "BATTERY",
                autoFarmMinutes: 15,
                autoChargeCycles: 1,
                oledCurtainEnabled: true,
                oledCurtainOpacity: 92
            })
        },
        {
            id: "prof_gems",
            name: "💎 Фарм гемов",
            mode: "AUTO",
            settings: cloneSettings({
                cherryTarget: "GEM",
                autoFarmMinutes: 10,
                autoChargeCycles: 1,
                oledCurtainEnabled: false
            })
        },
        {
            id: "prof_event",
            name: "🎄 Фарм Ивента",
            mode: "EVENT",
            settings: cloneSettings({
                eventCollectOres: true,
                eventCatchSnowflakes: true,
                eventHybridBombMinutes: 15,
                oledCurtainEnabled: true,
                oledCurtainOpacity: 92
            })
        },
        {
            id: "prof_night",
            name: "🌙 Ночной OLED",
            mode: "AUTO",
            settings: cloneSettings({
                cherryTarget: "BATTERY",
                autoFarmMinutes: 15,
                autoChargeCycles: 1,
                oledCurtainEnabled: true,
                oledCurtainOpacity: 100,
                dimScreenEnabled: true,
                batteryGuardEnabled: true,
                batteryMinPercent: 15,
                sleepTimerMinutes: 240
            })
        }
    ];
}

let profiles = profileStorage.get("profiles", null);
if (!profiles || !profiles.length) {
    profiles = createStarterProfiles();
    profileStorage.put("profiles", profiles);
}

for (let i = 0; i < profiles.length; i++) {
    profiles[i].settings = cloneSettings(profiles[i].settings);
    if (!profiles[i].mode) profiles[i].mode = "AUTO";
}

let activeProfileId = profileStorage.get("activeProfileId", profiles[0].id);

function getProfileById(id) {
    for (let i = 0; i < profiles.length; i++) {
        if (profiles[i].id === id) return profiles[i];
    }
    return profiles[0];
}

function saveProfiles() {
    profileStorage.put("profiles", profiles);
    profileStorage.put("activeProfileId", activeProfileId);
}

let activeProfile = getProfileById(activeProfileId);
activeProfileId = activeProfile.id;
let config = cloneSettings(activeProfile.settings);

function syncConfigToActiveProfile() {
    activeProfile.settings = cloneSettings(config);
    saveProfiles();
}

const DEFAULT_LIFETIME = {
    totalMs: 0,
    farmThrows: 0,
    chargeCycles: 0,
    lootbugs: 0,
    freebies: 0,
    eventOres: 0,
    eventFlakes: 0
};

function loadLifetimeStats() {
    let saved = profileStorage.get("lifetimeStats", {});
    let out = {};
    for (let k in DEFAULT_LIFETIME) {
        out[k] = (saved && typeof saved[k] === "number") ? saved[k] : 0;
    }
    return out;
}

let lifetimeStats = loadLifetimeStats();

function saveLifetimeStats() {
    profileStorage.put("lifetimeStats", lifetimeStats);
}

const COORDS = {
    tabBombs: { x: 1291, y: 2595 },
    tabItems: { x: 1291, y: 2792 },
    fireModeToggle: { x: 1074, y: 2670 },
    bombOfPlenty: { x: 497, y: 2502 },
    transmuterBomb: { x: 1106, y: 2514 },
    gemBomb: { x: 193, y: 2333 },
    cherryBomb: { x: 345, y: 2333 },
    batteryBomb: { x: 497, y: 2333 },
    d20Bomb: { x: 649, y: 2333 },
    infinityBomb: { x: 954, y: 2505 },
    chargeMagnet: { x: 800, y: 2365 },
    actionButton: { x: 1035, y: 2802 },
    shopButton: { x: 1209, y: 2964 },
    shopCloseX: { x: 892, y: 2964 },
    lootbugSpot: { x: 1075, y: 1510 },
    lootbugBuyChecked: { x: 621, y: 1410 },
    lootbugCloseBotX: { x: 719, y: 2944 },
    lootbugCloseTopX: { x: 1237, y: 693 },
    eventButton: { x: 1340, y: 1905 },
    eventCloseX: { x: 892, y: 2964 },
    eventTabFight: { x: 144, y: 2770 },
    eventSeasonalToggle: { x: 1220, y: 647 }
};

let isPaused = true;
let isCollapsed = false;
let currentMode = activeProfile.mode || "FARM"; // "FARM" | "CHARGE" | "AUTO" | "EVENT"
let autoPhase = "FARM";
let autoFarmElapsedMs = 0;
let autoChargeDone = 0;

let eventHybridPhase = "EVENT";
let eventElapsedMs = 0;
let eventChargeDone = 0;

let sleepElapsedMs = 0;
let watchdogMissCount = 0;

let isScreenDimmed = false;
let savedBrightness = device.getBrightness();
let savedBrightnessMode = device.getBrightnessMode();
let curtainTempHiddenDepth = 0;

let stats = {
    activeMs: 0,
    farmThrows: 0,
    chargeCycles: 0,
    lootbugs: 0,
    freebies: 0,
    eventOres: 0,
    eventFlakes: 0
};

let lastFreebieCheck = 0;
let lastLootbugCheck = 0;
let lastFireSyncCheck = 0;
let lastSeasonalToggleMs = 0;
let lastLifetimeSaveMs = Date.now();

// ======================== OLED-ШТОРКА ========================

let curtain = floaty.rawWindow(
    <frame id="oledCurtain" w="*" h="*" bg="#F2000000" visibility="gone"/>
);
curtain.setSize(-1, -1);
curtain.setTouchable(false);

function getCurtainColorHex(opacityPct) {
    let alpha = Math.round(Math.max(50, Math.min(100, opacityPct)) * 2.55);
    let hex = alpha.toString(16).toUpperCase();
    if (hex.length < 2) hex = "0" + hex;
    return "#" + hex + "000000";
}

function setCurtainVisible(show) {
    ui.run(() => {
        if (show) {
            curtain.oledCurtain.setBackgroundColor(colors.parseColor(getCurtainColorHex(config.oledCurtainOpacity)));
            curtain.oledCurtain.setVisibility(0);
        } else {
            curtain.oledCurtain.setVisibility(8);
        }
    });
}

function syncCurtainState() {
    let shouldShow = !isPaused && config.oledCurtainEnabled && curtainTempHiddenDepth === 0;
    setCurtainVisible(shouldShow);
}

function dimScreen() {
    if (!isScreenDimmed) {
        savedBrightness = device.getBrightness();
        savedBrightnessMode = device.getBrightnessMode();
    }
    device.keepScreenOn();
    if (config.dimScreenEnabled) {
        device.setBrightnessMode(0);
        device.setBrightness(1);
        isScreenDimmed = true;
    }
    syncCurtainState();
}

function restoreScreen() {
    setCurtainVisible(false);
    device.cancelKeepingAwake();
    if (isScreenDimmed) {
        device.setBrightness(savedBrightness);
        device.setBrightnessMode(savedBrightnessMode);
        isScreenDimmed = false;
    }
}

// ======================== ГЛАВНЫЙ HUD ========================

function setRoundedBg(view, colorHex, radiusDp, strokeHex, strokeDp) {
    let gd = new android.graphics.drawable.GradientDrawable();
    gd.setColor(colors.parseColor(colorHex));
    gd.setCornerRadius((radiusDp || 10) * DENSITY);
    if (strokeHex) {
        gd.setStroke(Math.round((strokeDp || 1) * DENSITY), colors.parseColor(strokeHex));
    }
    view.setBackground(gd);
}

let window = floaty.window(
    <vertical id="rootBox" padding="8dp">
        <!-- Полный HUD -->
        <vertical id="panelExpanded" w="142dp">
            <horizontal gravity="center_vertical" marginBottom="6dp">
                <text id="dragHandle" text="⠿ v 2.3.1" textSize="10sp" textColor="#94A3B8" gravity="center_vertical" layout_weight="1" h="24dp"/>
                <button id="btnCurtain" text="🌑" textSize="11sp" textColor="#FFFFFF" w="28dp" h="24dp" padding="0dp" marginRight="4dp"/>
                <button id="btnCollapse" text="➖" textSize="10sp" textColor="#E2E8F0" w="28dp" h="24dp" padding="0dp"/>
            </horizontal>

            <vertical id="cardStats" padding="6dp" marginBottom="6dp">
                <horizontal gravity="center_vertical" marginBottom="2dp">
                    <text id="txtStatusDot" text="● ПАУЗА" textSize="9sp" textColor="#F59E0B" layout_weight="1"/>
                    <text id="txtTimer" text="00:00:00" textSize="9sp" textColor="#E2E8F0"/>
                </horizontal>
                <text id="txtProfile" text="📌 Разгон капа" textSize="9sp" textColor="#93C5FD" maxLines="1" ellipsize="end" marginBottom="2dp"/>
                <text id="txtStats" text="💣0  ⚡0  🪲0  🎁0" textSize="9sp" textColor="#CBD5E1" gravity="center" marginBottom="2dp"/>
                <text id="txtSleepInfo" text="" textSize="8sp" textColor="#FBBF24" gravity="center" visibility="gone" marginBottom="2dp"/>
                <text id="txtAutoInfo" text="Режим: Авто-цикл" textSize="9sp" textColor="#5EEAD4" gravity="center"/>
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

        <!-- Компактная Пилюля -->
        <horizontal id="panelPill" visibility="gone" gravity="center_vertical" padding="2dp">
            <text id="pillDrag" text="⠿" textSize="13sp" textColor="#94A3B8" gravity="center" w="24dp" h="32dp"/>
            <button id="btnPillToggle" text="▶" textSize="12sp" textColor="#FFFFFF" w="36dp" h="32dp" padding="0dp" marginRight="4dp"/>
            <button id="btnPillCurtain" text="🌑" textSize="11sp" textColor="#FFFFFF" w="32dp" h="32dp" padding="0dp" marginRight="4dp"/>
            <button id="btnExpand" text="⛶" textSize="12sp" textColor="#E2E8F0" w="32dp" h="32dp" padding="0dp"/>
        </horizontal>
    </vertical>
);

window.setPosition(20, 360);

ui.run(() => {
    setRoundedBg(window.rootBox, "#E60F172A", 14, "#334155", 1);
    setRoundedBg(window.cardStats, "#1E293B", 10, "#334155", 1);
    setRoundedBg(window.progressBg, "#334155", 3);
    setRoundedBg(window.progressFill, "#14B8A6", 3);
    setRoundedBg(window.btnCollapse, "#334155", 8);
    setRoundedBg(window.btnProfiles, "#475569", 9);
    setRoundedBg(window.btnSettings, "#334155", 9);
    setRoundedBg(window.btnExit, "#7F1D1D", 9, "#991B1B", 1);
    setRoundedBg(window.btnExpand, "#334155", 9);
});

function updateCurtainButtonUI() {
    ui.run(() => {
        if (config.oledCurtainEnabled) {
            window.btnCurtain.setText("🌑");
            window.btnPillCurtain.setText("🌑");
            setRoundedBg(window.btnCurtain, "#312E81", 8, "#6366F1", 1);
            setRoundedBg(window.btnPillCurtain, "#312E81", 9, "#6366F1", 1);
        } else {
            window.btnCurtain.setText("☀");
            window.btnPillCurtain.setText("☀");
            setRoundedBg(window.btnCurtain, "#334155", 8);
            setRoundedBg(window.btnPillCurtain, "#334155", 9);
        }
    });
}

function formatDuration(totalSec) {
    let s = Math.max(0, Math.floor(totalSec));
    let h = Math.floor(s / 3600);
    let m = Math.floor((s % 3600) / 60);
    let sec = s % 60;
    return (h < 10 ? "0" + h : h) + ":" + (m < 10 ? "0" + m : m) + ":" + (sec < 10 ? "0" + sec : sec);
}

function formatMMSS(totalSec) {
    let s = Math.max(0, Math.floor(totalSec));
    let m = Math.floor(s / 60);
    let sec = s % 60;
    return (m < 10 ? "0" + m : m) + ":" + (sec < 10 ? "0" + sec : sec);
}

function updateTelemetryUI() {
    ui.run(() => {
        window.txtProfile.setText("📌 " + activeProfile.name);
        window.txtTimer.setText(formatDuration(stats.activeMs / 1000));

        if (currentMode === "EVENT") {
            window.txtStats.setText("🎄" + stats.eventOres + "  ❄" + stats.eventFlakes + "  🪲" + stats.lootbugs + "  🎁" + stats.freebies);
        } else {
            window.txtStats.setText("💣" + stats.farmThrows + "  ⚡" + stats.chargeCycles + "  🪲" + stats.lootbugs + "  🎁" + stats.freebies);
        }

        if (config.sleepTimerMinutes > 0) {
            let sleepTargetMs = config.sleepTimerMinutes * 60 * 1000;
            let remSleepSec = Math.max(0, (sleepTargetMs - sleepElapsedMs) / 1000);
            window.txtSleepInfo.setText("🌙 Сон через " + formatDuration(remSleepSec));
            window.txtSleepInfo.setVisibility(0);
        } else {
            window.txtSleepInfo.setVisibility(8);
        }

        let maxW = window.progressBg.getWidth();
        if (!maxW || maxW <= 0) maxW = Math.round(126 * DENSITY);

        let pct = 0;
        let fillColor = "#3B82F6";
        if (currentMode === "AUTO") {
            let targetMs = Math.max(1, config.autoFarmMinutes) * 60 * 1000;
            if (autoPhase === "FARM") {
                let remSec = Math.max(0, (targetMs - autoFarmElapsedMs) / 1000);
                pct = Math.min(1, autoFarmElapsedMs / targetMs);
                fillColor = "#14B8A6";
                window.txtAutoInfo.setText("⏳ Сброс через " + formatMMSS(remSec));
            } else {
                pct = 1;
                fillColor = "#A855F7";
                window.txtAutoInfo.setText("⚡ Сброс (" + (autoChargeDone + 1) + "/" + config.autoChargeCycles + ")");
            }
        } else if (currentMode === "EVENT") {
            if (config.eventHybridBombMinutes > 0) {
                let targetMs = config.eventHybridBombMinutes * 60 * 1000;
                if (eventHybridPhase === "EVENT") {
                    let remSec = Math.max(0, (targetMs - eventElapsedMs) / 1000);
                    pct = Math.min(1, eventElapsedMs / targetMs);
                    fillColor = "#EC4899";
                    window.txtAutoInfo.setText("⏳ Бомбы через " + formatMMSS(remSec));
                } else {
                    pct = 1;
                    fillColor = "#A855F7";
                    window.txtAutoInfo.setText("⚡ Сброс бомб (" + (eventChargeDone + 1) + "/" + config.autoChargeCycles + ")");
                }
            } else {
                pct = 1;
                fillColor = "#EC4899";
                window.txtAutoInfo.setText("🎄 Режим: Ивент 24/7");
            }
        } else if (currentMode === "FARM") {
            window.txtAutoInfo.setText("Режим: Фарм (Slow)");
        } else {
            window.txtAutoInfo.setText("Режим: Зарядка (All)");
        }

        setRoundedBg(window.progressFill, fillColor, 3);
        let lp = window.progressFill.getLayoutParams();
        let targetW = Math.round(maxW * pct);
        if (lp.width !== targetW) {
            lp.width = targetW;
            window.progressFill.setLayoutParams(lp);
        }
    });
}

function updateModeButtonUI() {
    ui.run(() => {
        if (currentMode === "FARM") {
            window.btnMode.setText("💣 Фарм");
            setRoundedBg(window.btnMode, "#2563EB", 9);
        } else if (currentMode === "CHARGE") {
            window.btnMode.setText("⚡ Зарядка");
            setRoundedBg(window.btnMode, "#7C3AED", 9);
        } else if (currentMode === "AUTO") {
            window.btnMode.setText("🔄 Авто-цикл");
            setRoundedBg(window.btnMode, "#0D9488", 9);
        } else {
            window.btnMode.setText("🎄 Ивент");
            setRoundedBg(window.btnMode, "#BE185D", 9);
        }
    });
    updateTelemetryUI();
}

function setCollapsedState(collapse) {
    isCollapsed = collapse;
    ui.run(() => {
        if (isCollapsed) {
            window.panelExpanded.setVisibility(8);
            window.panelPill.setVisibility(0);
        } else {
            window.panelPill.setVisibility(8);
            window.panelExpanded.setVisibility(0);
        }
    });
}

function setPauseState(pause) {
    isPaused = pause;
    if (isPaused) {
        saveLifetimeStats();
    }
    ui.run(() => {
        if (isPaused) {
            window.txtStatusDot.setText("● ПАУЗА");
            window.txtStatusDot.setTextColor(colors.parseColor("#F59E0B"));
            window.btnToggle.setText("▶ Старт");
            window.btnPillToggle.setText("▶");
            setRoundedBg(window.btnToggle, "#D97706", 9);
            setRoundedBg(window.btnPillToggle, "#D97706", 9);
            restoreScreen();
            if (config.autoCollapseOnStart) {
                setCollapsedState(false);
            }
        } else {
            window.txtStatusDot.setText("● РАБОТА");
            window.txtStatusDot.setTextColor(colors.parseColor("#10B981"));
            window.btnToggle.setText("⏸ Пауза");
            window.btnPillToggle.setText("⏸");
            setRoundedBg(window.btnToggle, "#059669", 9);
            setRoundedBg(window.btnPillToggle, "#059669", 9);
            dimScreen();
            if (config.autoCollapseOnStart) {
                setCollapsedState(true);
            }
        }
    });
}

function attachDragListener(view) {
    let x = 0, y = 0, windowX = 0, windowY = 0;
    view.setOnTouchListener(function(v, event) {
        switch (event.getAction()) {
            case event.ACTION_DOWN:
                x = event.getRawX(); y = event.getRawY();
                windowX = window.getX(); windowY = window.getY();
                return true;
            case event.ACTION_MOVE:
                window.setPosition(windowX + (event.getRawX() - x), windowY + (event.getRawY() - y));
                return true;
        }
        return true;
    });
}

attachDragListener(window.dragHandle);
attachDragListener(window.pillDrag);

window.btnCollapse.click(() => setCollapsedState(true));
window.btnExpand.click(() => setCollapsedState(false));

function toggleOledCurtainQuick() {
    config.oledCurtainEnabled = !config.oledCurtainEnabled;
    syncConfigToActiveProfile();
    updateCurtainButtonUI();
    syncCurtainState();
    toast(config.oledCurtainEnabled
        ? (isPaused ? "OLED-шторка ВКЛ (включится при старте)" : "OLED-шторка ВКЛ")
        : "OLED-шторка ВЫКЛ");
}

window.btnCurtain.click(toggleOledCurtainQuick);
window.btnPillCurtain.click(toggleOledCurtainQuick);

updateCurtainButtonUI();
updateModeButtonUI();
setPauseState(true);
toast("авто бомбы v 2.3.1 готовы (на паузе).");

// ======================== БЕЗОПАСНОСТЬ, БАТАРЕЯ И КЛИКИ ========================

function isGameForeground(autoPauseOnFail) {
    if (!config.safetyCheckEnabled) return true;
    let pkg = currentPackage();
    if (pkg === GAME_PACKAGE) return true;

    if (pkg === context.getPackageName()) {
        sleep(250);
        pkg = currentPackage();
        if (pkg === GAME_PACKAGE) return true;
    }

    if (autoPauseOnFail && !isPaused) {
        setPauseState(true);
        toast("Игра не активна — автопауза");
    }
    return false;
}

function isBatteryLowOnBattery() {
    if (!config.batteryGuardEnabled) return false;
    try {
        let level = device.getBattery();
        let charging = device.isCharging();
        return (!charging && level > 0 && level <= config.batteryMinPercent);
    } catch (e) {
        return false;
    }
}

function toggleRunState() {
    if (isPaused) {
        if (!isGameForeground(false)) {
            toast("Откройте Idle Obelisk Miner для запуска!");
            return;
        }
        if (isBatteryLowOnBattery()) {
            toast("🔋 Заряд ≤ " + config.batteryMinPercent + "%! Подключите зарядку или измените порог.");
            return;
        }
        lastFireSyncCheck = 0;
        watchdogMissCount = 0;
        setPauseState(false);
        toast("Запуск");
    } else {
        setPauseState(true);
        toast("Пауза");
    }
}

window.btnToggle.click(toggleRunState);
window.btnPillToggle.click(toggleRunState);

function switchSessionMode(newMode, syncFire) {
    currentMode = newMode;
    if (currentMode === "AUTO") {
        autoPhase = "FARM";
        autoFarmElapsedMs = 0;
        autoChargeDone = 0;
    } else if (currentMode === "EVENT") {
        eventHybridPhase = "EVENT";
        eventElapsedMs = 0;
        eventChargeDone = 0;
    }
    watchdogMissCount = 0;
    updateModeButtonUI();

    if (syncFire) {
        threads.start(function() {
            if (!isGameForeground(false)) return;
            if (currentMode === "EVENT") {
                toast("Режим: 🎄 Ивент");
                return;
            }
            let wantedFire = (currentMode === "CHARGE") ? "ALL" : "SLOW";
            if (ensureFireMode(wantedFire, true)) {
                toast("Режим: " + (currentMode === "AUTO" ? "Авто-цикл" : (currentMode === "FARM" ? "Фарм" : "Зарядка")) + " (Fire " + wantedFire + ")");
            }
        });
    }
}

window.btnMode.click(() => {
    let next = "FARM";
    if (currentMode === "FARM") next = "CHARGE";
    else if (currentMode === "CHARGE") next = "AUTO";
    else if (currentMode === "AUTO") next = "EVENT";
    else next = "FARM";
    switchSessionMode(next, true);
});

// ======================== МЕНЮ ПРОФИЛЕЙ И НАСТРОЕК ========================

function getCherryTargetLabel(target) {
    let t = target || config.cherryTarget;
    if (t === "GEM") return "💎 Gem Bomb";
    if (t === "D20") return "🎲 D20 Bomb";
    return "🔋 Battery Bomb";
}

function getModeLabel(mode) {
    if (mode === "FARM") return "💣 Только Фарм";
    if (mode === "CHARGE") return "⚡ Только Зарядка";
    if (mode === "EVENT") return "🎄 Ивент";
    return "🔄 Авто-цикл (Фарм ⇄ Зарядка)";
}

function activateProfile(prof) {
    activeProfile = prof;
    activeProfileId = prof.id;
    config = cloneSettings(prof.settings);
    sleepElapsedMs = 0;
    saveProfiles();
    updateCurtainButtonUI();
    switchSessionMode(prof.mode || "AUTO", true);
    toast("Активирован профиль: " + prof.name);
}

function openFarmChargeSettings() {
    while (true) {
        let choice = dialogs.select("💣 Фарм и Зарядка", [
            "🍒 Цель Cherry Bomb: " + getCherryTargetLabel() + "\n   ↳ Какая бомба получает усиление от Cherry",
            "🔁 Повторов комбо в Зарядке: " + config.comboRepeats + " раз\n   ↳ Сколько раз крутить Cherry → Цель → D20 за цикл",
            "🎯 Выстрелов за нажатие: " + config.shotsPerBomb + " шт.\n   ↳ Сколько кликов по Fire делать на одну бомбу в Зарядке",
            "🧲 Кликов по Charge Magnet: " + config.magnetClicks + " шт.\n   ↳ Сколько раз нажать магнит во вкладке предметов",
            "⏱ Пауза этажа (Фарм): " + config.floorRespawnDelay + " мс\n   ↳ Ожидание возрождения этажа после Transmuter + Plenty",
            "⚡ Задержка между кликами: " + config.clickDelay + " мс\n   ↳ Пауза между тапами по бомбам (обычно 90–130 мс)",
            "⬅ Назад"
        ]);
        if (choice === -1 || choice === 6) break;

        if (choice === 0) {
            let targets = ["BATTERY", "GEM", "D20"];
            let tChoice = dialogs.select("Выберите цель для Cherry Bomb", [
                "🔋 Battery Bomb\n   ↳ Увеличивает максимальный кап бомб",
                "💎 Gem Bomb\n   ↳ Прямой фарм гемов (выгодно на высоком капе)",
                "🎲 D20 Bomb\n   ↳ Усиливает эффекты D20"
            ]);
            if (tChoice >= 0) {
                config.cherryTarget = targets[tChoice];
                syncConfigToActiveProfile();
            }
        } else if (choice === 1) {
            let val = dialogs.rawInput("Повторов комбо в Зарядке\n(Сколько раз крутить Cherry → Цель → D20):", String(config.comboRepeats));
            if (val !== null && !isNaN(parseInt(val)) && parseInt(val) > 0) {
                config.comboRepeats = parseInt(val);
                syncConfigToActiveProfile();
            }
        } else if (choice === 2) {
            let val = dialogs.rawInput("Выстрелов на одну бомбу в Зарядке\n(Обычно 1 при Fire All):", String(config.shotsPerBomb));
            if (val !== null && !isNaN(parseInt(val)) && parseInt(val) >= 1) {
                config.shotsPerBomb = parseInt(val);
                syncConfigToActiveProfile();
            }
        } else if (choice === 3) {
            let val = dialogs.rawInput("Кликов по Charge Magnet\n(Сколько магнитов тратить в конце Зарядки):", String(config.magnetClicks));
            if (val !== null && !isNaN(parseInt(val)) && parseInt(val) > 0) {
                config.magnetClicks = parseInt(val);
                syncConfigToActiveProfile();
            }
        } else if (choice === 4) {
            let val = dialogs.rawInput("Пауза возрождения этажа в мс\n(Рекомендуется 350–500 мс):", String(config.floorRespawnDelay));
            if (val !== null && !isNaN(parseInt(val)) && parseInt(val) >= 0) {
                config.floorRespawnDelay = parseInt(val);
                syncConfigToActiveProfile();
            }
        } else if (choice === 5) {
            let val = dialogs.rawInput("Задержка между кликами в мс\n(Минимум 40 мс, стандарт 110 мс):", String(config.clickDelay));
            if (val !== null && !isNaN(parseInt(val)) && parseInt(val) >= 40) {
                config.clickDelay = parseInt(val);
                syncConfigToActiveProfile();
            }
        }
    }
}

function openAutoCycleSettings() {
    while (true) {
        let choice = dialogs.select("🔄 Авто-цикл (Фарм ⇄ Зарядка)", [
            "⏳ Длительность Фарма: " + config.autoFarmMinutes + " мин\n   ↳ Через сколько минут активного Фарма включать Зарядку",
            "⚡ Циклов Зарядки за сброс: " + config.autoChargeCycles + " шт.\n   ↳ Сколько полных циклов Зарядки сделать перед возвратом",
            "⬅ Назад"
        ]);
        if (choice === -1 || choice === 2) break;

        if (choice === 0) {
            let mVal = dialogs.rawInput("Минут Фарма до авто-сброса\n(Отсчитывается только когда скрипт работает):", String(config.autoFarmMinutes));
            if (mVal !== null && !isNaN(parseInt(mVal)) && parseInt(mVal) >= 1) {
                config.autoFarmMinutes = parseInt(mVal);
                syncConfigToActiveProfile();
                updateTelemetryUI();
            }
        } else if (choice === 1) {
            let cVal = dialogs.rawInput("Циклов Зарядки за один авто-сброс\n(Обычно 1 цикл):", String(config.autoChargeCycles));
            if (cVal !== null && !isNaN(parseInt(cVal)) && parseInt(cVal) >= 1) {
                config.autoChargeCycles = parseInt(cVal);
                syncConfigToActiveProfile();
                updateTelemetryUI();
            }
        }
    }
}

function openEventSettings() {
    while (true) {
        let hybridLabel = config.eventHybridBombMinutes > 0 ? ("каждые " + config.eventHybridBombMinutes + " мин") : "ВЫКЛ (24/7 Ивент)";
        let methodLabel = config.eventOreSwipeMode ? "Свайп по колонкам" : "Умный тап (CV)";
        let choice = dialogs.select("🎄 Настройки Ивента", [
            "⛏ Собирать руды на поле: " + (config.eventCollectOres ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Добывает ивентовые руды слева и справа от тропинки",
            "👆 Способ добычи руды: " + methodLabel + "\n   ↳ Умный тап бьёт только занятые слоты; свайп проводит по всем",
            "❄ Ловить снежинки: " + (config.eventCatchSnowflakes ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Сканирует поле на белые, золотые и голубые снежинки",
            "📌 Сворачивать окно Seasonal: " + (config.eventAutoCollapseSeasonal ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Закрывает верхний список, если он перекрывает поле",
            "💣 Гибридный сброс бомб: " + hybridLabel + "\n   ↳ Раз в N мин выходит из Ивента, бьёт жука, делает Зарядку и назад",
            "⏱ Пауза между проходами поля: " + config.eventLoopDelayMs + " мс\n   ↳ Как часто сканировать поле Ивента (обычно 200–350 мс)",
            "⬅ Назад"
        ]);
        if (choice === -1 || choice === 6) break;

        if (choice === 0) {
            config.eventCollectOres = !config.eventCollectOres;
            syncConfigToActiveProfile();
        } else if (choice === 1) {
            config.eventOreSwipeMode = !config.eventOreSwipeMode;
            syncConfigToActiveProfile();
        } else if (choice === 2) {
            config.eventCatchSnowflakes = !config.eventCatchSnowflakes;
            syncConfigToActiveProfile();
        } else if (choice === 3) {
            config.eventAutoCollapseSeasonal = !config.eventAutoCollapseSeasonal;
            syncConfigToActiveProfile();
        } else if (choice === 4) {
            let hVal = dialogs.rawInput("Гибридный сброс бомб (мин)\n(0 = сидеть только в Ивенте, например 15 = каждые 15 мин сбрасывать бомбы):", String(config.eventHybridBombMinutes));
            if (hVal !== null && !isNaN(parseInt(hVal)) && parseInt(hVal) >= 0) {
                config.eventHybridBombMinutes = parseInt(hVal);
                eventElapsedMs = 0;
                syncConfigToActiveProfile();
                updateTelemetryUI();
            }
        } else if (choice === 5) {
            let dVal = dialogs.rawInput("Пауза между проходами поля Ивента (мс)\n(Минимум 100 мс):", String(config.eventLoopDelayMs));
            if (dVal !== null && !isNaN(parseInt(dVal)) && parseInt(dVal) >= 100) {
                config.eventLoopDelayMs = parseInt(dVal);
                syncConfigToActiveProfile();
            }
        }
    }
}

function openSmartVisionSettings() {
    while (true) {
        let choice = dialogs.select("👁 Умные функции (Жуки и Freebies)", [
            "🎁 Авто-сбор Freebies: " + (config.autoFreebiesEnabled ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Работает и на главном экране, и внутри Ивента",
            "⏱ Интервал проверки Freebies: " + config.freebieCheckIntervalSec + " сек\n   ↳ Как часто проверять иконку магазина (мин. 5 сек)",
            "🪲 Охота на жуков (Lootbug): " + (config.autoLootbugEnabled ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Периодически проверяет точку спавна жука на главном экране",
            "⏱ Интервал проверки жуков: " + config.lootbugCheckIntervalSec + " сек\n   ↳ Как часто кликать в точку спавна жука (мин. 5 сек)",
            "💎 Покупать Buy Checked в окне жука: " + (config.lootbugBuyChecked ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Нажимает красную кнопку Buy Checked перед закрытием окна",
            "⬅ Назад"
        ]);
        if (choice === -1 || choice === 5) break;

        if (choice === 0) {
            config.autoFreebiesEnabled = !config.autoFreebiesEnabled;
            syncConfigToActiveProfile();
        } else if (choice === 1) {
            let sVal = dialogs.rawInput("Интервал проверки Freebies (сек):", String(config.freebieCheckIntervalSec));
            if (sVal !== null && !isNaN(parseInt(sVal)) && parseInt(sVal) >= 5) {
                config.freebieCheckIntervalSec = parseInt(sVal);
                syncConfigToActiveProfile();
            }
        } else if (choice === 2) {
            config.autoLootbugEnabled = !config.autoLootbugEnabled;
            syncConfigToActiveProfile();
        } else if (choice === 3) {
            let lVal = dialogs.rawInput("Интервал проверки жука (сек):", String(config.lootbugCheckIntervalSec));
            if (lVal !== null && !isNaN(parseInt(lVal)) && parseInt(lVal) >= 5) {
                config.lootbugCheckIntervalSec = parseInt(lVal);
                syncConfigToActiveProfile();
            }
        } else if (choice === 4) {
            config.lootbugBuyChecked = !config.lootbugBuyChecked;
            syncConfigToActiveProfile();
        }
    }
}

function openOledUiSettings() {
    while (true) {
        let choice = dialogs.select("🌑 OLED и Интерфейс", [
            "🌑 Чёрная OLED-шторка: " + (config.oledCurtainEnabled ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Гасит экран поверх игры во время работы (защита от выгорания)",
            "🌗 Плотность шторки: " + config.oledCurtainOpacity + "%\n   ↳ Насколько сильно затемнять (100% = полностью чёрный экран)",
            "🔅 Яркость экрана 1/255: " + (config.dimScreenEnabled ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Снижает яркость подсветки при старте и возвращает на паузе",
            "💊 Авто-пилюля при старте: " + (config.autoCollapseOnStart ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Сворачивает меню в пилюлю при Старте и раскрывает на Паузе",
            "⬅ Назад"
        ]);
        if (choice === -1 || choice === 4) break;

        if (choice === 0) {
            config.oledCurtainEnabled = !config.oledCurtainEnabled;
            syncConfigToActiveProfile();
            updateCurtainButtonUI();
        } else if (choice === 1) {
            let opacities = [85, 92, 95, 98, 100];
            let oChoice = dialogs.select("Плотность чёрной шторки", [
                "85% — полупрозрачная (слегка виден фарм)",
                "92% — тёмная (комфортный баланс)",
                "95% — очень тёмная (по умолчанию)",
                "98% — почти полностью чёрная",
                "100% — абсолютно чёрная (максимальная защита OLED)"
            ]);
            if (oChoice >= 0) {
                config.oledCurtainOpacity = opacities[oChoice];
                syncConfigToActiveProfile();
            }
        } else if (choice === 2) {
            config.dimScreenEnabled = !config.dimScreenEnabled;
            syncConfigToActiveProfile();
        } else if (choice === 3) {
            config.autoCollapseOnStart = !config.autoCollapseOnStart;
            syncConfigToActiveProfile();
        }
    }
}

function openWatchdogBatterySleepSettings() {
    while (true) {
        let sleepDesc = config.sleepTimerMinutes > 0 ? (config.sleepTimerMinutes + " мин") : "ВЫКЛ";
        let choice = dialogs.select("🛡 Watchdog, Батарея и Сон", [
            "🛡 Watchdog (анти-застревание): " + (config.watchdogEnabled ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Закрывает случайные окна с X или ставит паузу при сбое",
            "🔁 Попыток Watchdog до паузы: " + config.watchdogMaxRetries + "\n   ↳ Сколько раз пытаться вернуть экран перед автопаузой",
            "📱 Автопауза вне игры: " + (config.safetyCheckEnabled ? "ВКЛ" : "ВЫКЛ") + "\n   ↳ Блокирует клики, если игра свёрнута или вылетела",
            "🔋 Battery Guard: " + (config.batteryGuardEnabled ? "ВКЛ (≤ " + config.batteryMinPercent + "%)" : "ВЫКЛ") + "\n   ↳ Ставит паузу, если телефон на батарее разрядился до порога",
            "🌙 Таймер сна: " + sleepDesc + "\n   ↳ Автопауза через заданное время работы (0 = выкл)",
            "⬅ Назад"
        ]);
        if (choice === -1 || choice === 5) break;

        if (choice === 0) {
            config.watchdogEnabled = !config.watchdogEnabled;
            syncConfigToActiveProfile();
        } else if (choice === 1) {
            let wVal = dialogs.rawInput("Попыток Watchdog перед автопаузой\n(Рекомендуется 3–5):", String(config.watchdogMaxRetries));
            if (wVal !== null && !isNaN(parseInt(wVal)) && parseInt(wVal) >= 1) {
                config.watchdogMaxRetries = parseInt(wVal);
                syncConfigToActiveProfile();
            }
        } else if (choice === 2) {
            config.safetyCheckEnabled = !config.safetyCheckEnabled;
            syncConfigToActiveProfile();
        } else if (choice === 3) {
            config.batteryGuardEnabled = !config.batteryGuardEnabled;
            if (config.batteryGuardEnabled) {
                let bVal = dialogs.rawInput("Порог заряда батареи (%)\n(Ниже этого % на батарее скрипт встанет на паузу):", String(config.batteryMinPercent));
                if (bVal !== null && !isNaN(parseInt(bVal)) && parseInt(bVal) >= 5 && parseInt(bVal) <= 95) {
                    config.batteryMinPercent = parseInt(bVal);
                }
            }
            syncConfigToActiveProfile();
        } else if (choice === 4) {
            let tVal = dialogs.rawInput("Таймер сна в минутах\n(Введите 0 для отключения, например 120 = 2 часа):", String(config.sleepTimerMinutes));
            if (tVal !== null && !isNaN(parseInt(tVal)) && parseInt(tVal) >= 0) {
                config.sleepTimerMinutes = parseInt(tVal);
                sleepElapsedMs = 0;
                syncConfigToActiveProfile();
                updateTelemetryUI();
            }
        }
    }
}

function editSingleProfileMenu(prof) {
    while (true) {
        let isActive = (prof.id === activeProfileId);
        let choice = dialogs.select("Профиль: " + prof.name, [
            "▶ Активировать этот профиль" + (isActive ? " (уже активен)" : "") + "\n   ↳ Загрузит настройки профиля и включит его режим",
            "🎮 Стартовый режим: " + getModeLabel(prof.mode) + "\n   ↳ Какой режим включать при выборе этого профиля",
            "⚙ Редактировать параметры профиля\n   ↳ Активирует профиль и откроет его настройки",
            "💾 Перезаписать текущими настройками\n   ↳ Сохранит текущие настройки скрипта в этот профиль",
            "🏷 Переименовать профиль\n   ↳ Задать своё название (с эмодзи или без)",
            "📋 Создать копию (дубликат)\n   ↳ Сделает новый профиль на основе этого",
            "🗑 Удалить профиль\n   ↳ Удалить профиль из списка",
            "⬅ Назад"
        ]);
        if (choice === -1 || choice === 7) break;

        if (choice === 0) {
            activateProfile(prof);
            break;
        } else if (choice === 1) {
            let modes = ["FARM", "CHARGE", "AUTO", "EVENT"];
            let mChoice = dialogs.select("Стартовый режим для «" + prof.name + "»", [
                "💣 Только Фарм (Transmuter + Plenty)",
                "⚡ Только Зарядка (сброс бомб + магнит)",
                "🔄 Авто-цикл (Фарм ⇄ Зарядка)",
                "🎄 Ивент (руды + снежинки)"
            ]);
            if (mChoice >= 0) {
                prof.mode = modes[mChoice];
                saveProfiles();
                if (prof.id === activeProfileId) {
                    switchSessionMode(prof.mode, true);
                }
            }
        } else if (choice === 2) {
            if (prof.id !== activeProfileId) activateProfile(prof);
            openSettingsRoot();
            break;
        } else if (choice === 3) {
            if (dialogs.confirm("Перезаписать «" + prof.name + "» текущими настройками?")) {
                prof.settings = cloneSettings(config);
                prof.mode = currentMode;
                saveProfiles();
                toast("Профиль обновлён");
            }
        } else if (choice === 4) {
            let newName = dialogs.rawInput("Новое название профиля:", prof.name);
            if (newName !== null && newName.trim().length > 0) {
                prof.name = newName.trim();
                saveProfiles();
                updateTelemetryUI();
            }
        } else if (choice === 5) {
            let copyName = dialogs.rawInput("Название копии профиля:", prof.name + " (копия)");
            if (copyName !== null && copyName.trim().length > 0) {
                let copy = {
                    id: "prof_" + Date.now(),
                    name: copyName.trim(),
                    mode: prof.mode,
                    settings: cloneSettings(prof.settings)
                };
                profiles.push(copy);
                saveProfiles();
                toast("Создан профиль: " + copy.name);
            }
        } else if (choice === 6) {
            if (profiles.length <= 1) {
                toast("Нельзя удалить последний профиль!");
            } else if (dialogs.confirm("Удалить профиль «" + prof.name + "»?")) {
                let idx = profiles.indexOf(prof);
                if (idx >= 0) profiles.splice(idx, 1);
                if (activeProfileId === prof.id) {
                    activateProfile(profiles[0]);
                } else {
                    saveProfiles();
                }
                toast("Профиль удалён");
                break;
            }
        }
    }
}

function openProfilesMenu() {
    while (true) {
        let items = [];
        for (let i = 0; i < profiles.length; i++) {
            let p = profiles[i];
            let mark = (p.id === activeProfileId) ? "✅ " : "▫ ";
            let sh = p.settings.oledCurtainEnabled ? " | 🌑" : "";
            items.push(mark + p.name + "\n   ↳ " + getModeLabel(p.mode) + sh);
        }
        let idxCreate = items.length;
        items.push("➕ Создать новый профиль\n   ↳ На основе текущих настроек");
        let idxRestore = items.length;
        items.push("♻ Добавить базовые шаблоны\n   ↳ Вернёт стартовые пресеты (включая 🎄 Ивент)");
        let idxBack = items.length;
        items.push("⬅ Назад");

        let choice = dialogs.select("🎛 Профили", items);
        if (choice === -1 || choice === idxBack) break;

        if (choice < profiles.length) {
            editSingleProfileMenu(profiles[choice]);
        } else if (choice === idxCreate) {
            let name = dialogs.rawInput("Название нового профиля:", "⭐ Мой профиль");
            if (name !== null && name.trim().length > 0) {
                let newProf = {
                    id: "prof_" + Date.now(),
                    name: name.trim(),
                    mode: currentMode,
                    settings: cloneSettings(config)
                };
                profiles.push(newProf);
                activateProfile(newProf);
            }
        } else if (choice === idxRestore) {
            if (dialogs.confirm("Добавить стандартные шаблоны (🔋, 💎, 🎄, 🌙) к текущим профилям?")) {
                let starters = createStarterProfiles();
                for (let s = 0; s < starters.length; s++) {
                    starters[s].id = "prof_" + Date.now() + "_" + s;
                    profiles.push(starters[s]);
                }
                saveProfiles();
                toast("Шаблоны добавлены");
            }
        }
    }
}

function buildStatsReportText() {
    return "📌 Профиль: " + activeProfile.name +
        "\n\n--- Текущая сессия ---" +
        "\n⏱ Время: " + formatDuration(stats.activeMs / 1000) +
        "\n💣 Этажей (Фарм): " + stats.farmThrows +
        "\n⚡ Циклов Зарядки: " + stats.chargeCycles +
        "\n🎄 Ивент руд: " + stats.eventOres + " | ❄ Снежинок: " + stats.eventFlakes +
        "\n🪲 Жуков: " + stats.lootbugs + " | 🎁 Подарков: " + stats.freebies +
        "\n\n--- За всё время ---" +
        "\n⏱ Всего времени: " + formatDuration(lifetimeStats.totalMs / 1000) +
        "\n💣 Этажей: " + lifetimeStats.farmThrows + " | ⚡ Зарядок: " + lifetimeStats.chargeCycles +
        "\n🎄 Ивент руд: " + lifetimeStats.eventOres + " | ❄ Снежинок: " + lifetimeStats.eventFlakes +
        "\n🪲 Жуков: " + lifetimeStats.lootbugs + " | 🎁 Подарков: " + lifetimeStats.freebies;
}

function openStatsAndResetMenu() {
    while (true) {
        let choice = dialogs.select("📊 Статистика и Сброс", [
            "📈 Сводка (Сессия + За всё время)\n   ↳ Сессия: " + formatDuration(stats.activeMs / 1000) + " | Всего: " + formatDuration(lifetimeStats.totalMs / 1000),
            "🔄 Обнулить счётчики сессии\n   ↳ Сбросить только текущую сессию (общая сохранится)",
            "🗑 Обнулить общую статистику за всё время\n   ↳ Полностью очистит накопительные счётчики",
            "♻ Сбросить настройки активного профиля\n   ↳ Вернёт значения по умолчанию только для «" + activeProfile.name + "»",
            "⬅ Назад"
        ]);
        if (choice === -1 || choice === 4) break;

        if (choice === 0) {
            dialogs.alert("Сводка статистики", buildStatsReportText());
        } else if (choice === 1) {
            stats.activeMs = 0;
            stats.farmThrows = 0;
            stats.chargeCycles = 0;
            stats.lootbugs = 0;
            stats.freebies = 0;
            stats.eventOres = 0;
            stats.eventFlakes = 0;
            autoFarmElapsedMs = 0;
            eventElapsedMs = 0;
            sleepElapsedMs = 0;
            updateTelemetryUI();
            toast("Статистика сессии обнулена");
        } else if (choice === 2) {
            if (dialogs.confirm("Точно сбросить общую статистику за всё время?")) {
                for (let k in DEFAULT_LIFETIME) lifetimeStats[k] = 0;
                saveLifetimeStats();
                toast("Общая статистика очищена");
            }
        } else if (choice === 3) {
            if (dialogs.confirm("Сбросить настройки профиля «" + activeProfile.name + "» по умолчанию?")) {
                config = cloneSettings({});
                syncConfigToActiveProfile();
                updateCurtainButtonUI();
                updateTelemetryUI();
                toast("Настройки профиля сброшены");
            }
        }
    }
}

function openSettingsRoot() {
    while (true) {
        let choice = dialogs.select("⚙ Настройки (v 2.3.1)", [
            "🎛 Профили (активен: " + activeProfile.name + ")\n   ↳ Выбор, создание и редактирование пресетов",
            "🎄 Ивент (руды и снежинки)\n   ↳ Сбор руд на поле, ловля снежинок, гибрид с бомбами",
            "💣 Фарм и Зарядка\n   ↳ Цель Cherry, повторы, выстрелы, магнит, задержки",
            "🔄 Авто-цикл (Фарм ⇄ Зарядка)\n   ↳ Время фарма в минутах и число циклов зарядки",
            "👁 Умные функции (Жуки и Freebies)\n   ↳ Авто-сбор подарков и охота на жуков",
            "🌑 OLED и Интерфейс\n   ↳ Чёрная шторка, яркость 1/255, авто-пилюля при старте",
            "🛡 Watchdog, Батарея и Сон\n   ↳ Анти-застревание, Battery Guard, таймер сна, защита вне игры",
            "📊 Статистика и Сброс\n   ↳ Сводка за сессию и за всё время, сброс параметров",
            "✅ Закрыть настройки"
        ]);
        if (choice === -1 || choice === 8) break;

        if (choice === 0) openProfilesMenu();
        else if (choice === 1) openEventSettings();
        else if (choice === 2) openFarmChargeSettings();
        else if (choice === 3) openAutoCycleSettings();
        else if (choice === 4) openSmartVisionSettings();
        else if (choice === 5) openOledUiSettings();
        else if (choice === 6) openWatchdogBatterySleepSettings();
        else if (choice === 7) openStatsAndResetMenu();
    }
}

window.btnProfiles.click(() => {
    setPauseState(true);
    threads.start(openProfilesMenu);
});

window.btnSettings.click(() => {
    setPauseState(true);
    threads.start(openSettingsRoot);
});

function closeAllAndExit() {
    saveLifetimeStats();
    restoreScreen();
    try { curtain.close(); } catch (e) {}
    try { window.close(); } catch (e) {}
    exit();
}

window.btnExit.click(() => {
    setPauseState(true);
    threads.start(function() {
        if (stats.activeMs > 5000) {
            if (dialogs.confirm("Итоги сессии — Выйти?", buildStatsReportText() + "\n\nЗакрыть автокликер?")) {
                closeAllAndExit();
            }
        } else {
            closeAllAndExit();
        }
    });
});

events.observeKey();
events.onKeyDown("volume_down", closeAllAndExit);

function safeClick(point, ignorePause) {
    if (!ignorePause && isPaused) return false;
    if (!isGameForeground(!ignorePause)) return false;
    click(point.x + random(-4, 4), point.y + random(-4, 4));
    return true;
}

// ======================== CV / ЗРЕНИЕ С УЧЁТОМ ШТОРКИ ========================

function safeCapture() {
    try {
        return captureScreen();
    } catch (e) {
        return null;
    }
}

function captureCleanScreen() {
    let needUnhide = (!isPaused && config.oledCurtainEnabled && curtainTempHiddenDepth === 0);
    if (needUnhide) {
        curtainTempHiddenDepth++;
        setCurtainVisible(false);
        sleep(160);
    }
    let img = safeCapture();
    if (needUnhide) {
        curtainTempHiddenDepth--;
        syncCurtainState();
    }
    return img;
}

function withCurtainHidden(fn) {
    let wasShown = (!isPaused && config.oledCurtainEnabled);
    curtainTempHiddenDepth++;
    if (wasShown && curtainTempHiddenDepth === 1) {
        setCurtainVisible(false);
        sleep(160);
    }
    try {
        return fn();
    } finally {
        curtainTempHiddenDepth--;
        syncCurtainState();
    }
}

function isRedButtonPixel(c) {
    let r = colors.red(c), g = colors.green(c), b = colors.blue(c);
    return r > 130 && g < 55 && b < 65;
}

function isWhitePixel(c) {
    let r = colors.red(c), g = colors.green(c), b = colors.blue(c);
    return r > 195 && g > 205 && b > 215;
}

function isDarkPixel(c) {
    return colors.red(c) < 35 && colors.green(c) < 35 && colors.blue(c) < 35;
}

function isCharcoalDropdownPixel(c) {
    let r = colors.red(c), g = colors.green(c), b = colors.blue(c);
    return r >= 15 && r <= 45 && g >= 15 && g <= 45 && b >= 20 && b <= 55;
}

function isBombTabOpen(img) {
    if (!img) return false;
    return isRedButtonPixel(images.pixel(img, 1025, 2655));
}

function detectFireMode(img) {
    if (!img || !isBombTabOpen(img)) return "UNKNOWN";

    let whiteCount = 0;
    let yellowGreenCount = 0;
    let darkGreenCount = 0;

    for (let y = 2635; y <= 2675; y += 2) {
        for (let x = 1050; x <= 1105; x += 2) {
            let c = images.pixel(img, x, y);
            let r = colors.red(c), g = colors.green(c), b = colors.blue(c);

            if (r > 230 && g > 230 && b > 230) {
                whiteCount++;
            } else if (g > 160 && r > 140 && b < 210) {
                yellowGreenCount++;
            } else if ((g - r) > 15 && g < 160 && g > 35) {
                darkGreenCount++;
            }
        }
    }

    if (whiteCount > 25) return "NORMAL";
    if (yellowGreenCount > 55) return "ALL";
    if (darkGreenCount > 25) return "SLOW";
    return "UNKNOWN";
}

function ensureFireMode(targetMode, ignorePause) {
    if (!ignorePause && isPaused) return false;
    return withCurtainHidden(function() {
        let img = safeCapture();
        if (!img) return false;

        if (!isBombTabOpen(img)) {
            if (!safeClick(COORDS.tabBombs, ignorePause)) return false;
            sleep(250);
            img = safeCapture();
            if (!img) return false;
        }

        for (let attempt = 0; attempt < 4; attempt++) {
            let cur = detectFireMode(img);
            if (cur === targetMode) {
                lastFireSyncCheck = Date.now();
                return true;
            }
            if (!safeClick(COORDS.fireModeToggle, ignorePause)) return false;
            sleep(180);
            img = safeCapture();
            if (!img) return false;
        }
        return false;
    });
}

// --- Watchdog: поиск любого красного крестика X ---
function isCloseXPatternAt(img, cx, cy) {
    if (!isWhitePixel(images.pixel(img, cx, cy))) return false;
    if (isWhitePixel(images.pixel(img, cx, cy - 18)) ||
        isWhitePixel(images.pixel(img, cx - 18, cy)) ||
        isWhitePixel(images.pixel(img, cx + 18, cy))) {
        return false;
    }
    return isWhitePixel(images.pixel(img, cx - 15, cy - 15)) &&
           isWhitePixel(images.pixel(img, cx + 15, cy - 15)) &&
           isWhitePixel(images.pixel(img, cx - 15, cy + 15)) &&
           isWhitePixel(images.pixel(img, cx + 15, cy + 15)) &&
           isRedButtonPixel(images.pixel(img, cx, cy - 28)) &&
           isRedButtonPixel(images.pixel(img, cx, cy + 28)) &&
           isRedButtonPixel(images.pixel(img, cx - 32, cy)) &&
           isRedButtonPixel(images.pixel(img, cx + 32, cy));
}

function findAnyCloseX(img) {
    if (!img) return null;
    let quickSpots = [
        COORDS.shopCloseX,
        COORDS.lootbugCloseBotX,
        COORDS.lootbugCloseTopX,
        { x: 720, y: 2944 },
        { x: 720, y: 2964 },
        { x: 1237, y: 693 }
    ];
    for (let i = 0; i < quickSpots.length; i++) {
        let p = quickSpots[i];
        if (isCloseXPatternAt(img, p.x, p.y)) return p;
    }
    for (let y = 360; y <= 3030; y += 8) {
        for (let x = 60; x <= 1380; x += 8) {
            if (x >= 950 && y >= 2580) continue;
            if (isCloseXPatternAt(img, x, y)) {
                return { x: x, y: y };
            }
        }
    }
    return null;
}

function checkWatchdog() {
    if (!config.watchdogEnabled || isPaused) return true;

    let img = captureCleanScreen();
    if (!img) return true;

    if (isBombTabOpen(img)) {
        watchdogMissCount = 0;
        return true;
    }

    return withCurtainHidden(function() {
        let curImg = safeCapture();
        if (!curImg || isBombTabOpen(curImg)) {
            watchdogMissCount = 0;
            return true;
        }

        if (isLootbugPopupOpen(curImg)) {
            handleOpenLootbugPopup();
            watchdogMissCount = 0;
            return true;
        }

        if (isEventOpen(curImg)) {
            safeClick(COORDS.eventCloseX);
            sleep(420);
            watchdogMissCount = 0;
            return true;
        }

        if (isShopOpen(curImg)) {
            safeClick(COORDS.shopCloseX);
            sleep(380);
            watchdogMissCount = 0;
            return true;
        }

        let xBtn = findAnyCloseX(curImg);
        if (xBtn) {
            toast("🛡 Watchdog: закрываю случайное окно");
            safeClick(xBtn);
            sleep(420);
            curImg = safeCapture();
            if (isBombTabOpen(curImg)) {
                watchdogMissCount = 0;
                return true;
            }
        } else {
            safeClick(COORDS.tabBombs);
            sleep(350);
            curImg = safeCapture();
            if (isBombTabOpen(curImg)) {
                watchdogMissCount = 0;
                return true;
            }
        }

        watchdogMissCount++;
        if (watchdogMissCount >= config.watchdogMaxRetries) {
            setPauseState(true);
            try { device.vibrate(350); } catch (e) {}
            toast("🛡 Watchdog: экран бомб не найден — автопауза!");
            return false;
        }
        return false;
    });
}

// --- Окно жука (Lootbug) ---
function isLootbugPopupOpen(img) {
    if (!img) return false;
    return isWhitePixel(images.pixel(img, COORDS.lootbugCloseBotX.x, COORDS.lootbugCloseBotX.y)) &&
           isRedButtonPixel(images.pixel(img, 660, COORDS.lootbugCloseBotX.y)) &&
           isWhitePixel(images.pixel(img, COORDS.lootbugCloseTopX.x, COORDS.lootbugCloseTopX.y)) &&
           isRedButtonPixel(images.pixel(img, 1200, COORDS.lootbugCloseTopX.y));
}

function isBuyCheckedActive(img) {
    if (!img) return false;
    return isRedButtonPixel(images.pixel(img, 530, 1435));
}

function handleOpenLootbugPopup() {
    let img = captureCleanScreen();
    if (!isLootbugPopupOpen(img)) return false;

    return withCurtainHidden(function() {
        let curImg = safeCapture();
        if (!isLootbugPopupOpen(curImg)) return false;

        if (config.lootbugBuyChecked && isBuyCheckedActive(curImg)) {
            safeClick(COORDS.lootbugBuyChecked);
            sleep(350);
            curImg = safeCapture();
        }

        if (isLootbugPopupOpen(curImg)) {
            safeClick(COORDS.lootbugCloseBotX);
            sleep(280);
        }
        stats.lootbugs++;
        lifetimeStats.lootbugs++;
        updateTelemetryUI();
        toast("🪲 Жук обработан!");
        return true;
    });
}

function checkAndLootBug() {
    if (!config.autoLootbugEnabled || isPaused) return;
    if (Date.now() - lastLootbugCheck < config.lootbugCheckIntervalSec * 1000) return;

    lastLootbugCheck = Date.now();
    if (handleOpenLootbugPopup()) return;

    if (!isGameForeground(true)) return;
    click(COORDS.lootbugSpot.x + random(-8, 8), COORDS.lootbugSpot.y + random(-8, 8));
    sleep(320);
    handleOpenLootbugPopup();
}

// --- Магазин и Freebies ---
function hasFreebieBadge(img) {
    if (!img) return false;
    let tealHits = 0;
    let xs = [1180, 1210, 1240];
    for (let i = 0; i < xs.length; i++) {
        let c = images.pixel(img, xs[i], 3025);
        let r = colors.red(c), g = colors.green(c), b = colors.blue(c);
        if (r < 55 && (g - r) > 20 && (b - r) > 20) {
            tealHits++;
        }
    }
    return tealHits >= 2;
}

function isShopOpen(img) {
    if (!img) return false;
    if (isEventOpen(img)) return false;
    return isWhitePixel(images.pixel(img, COORDS.shopCloseX.x, COORDS.shopCloseX.y)) &&
           isRedButtonPixel(images.pixel(img, 845, COORDS.shopCloseX.y));
}

function findClaimButton(img) {
    if (!img) return null;
    let pt = images.findColor(img, "#10B24A", {
        region: [1120, 380, 225, 2400],
        threshold: 35
    });
    if (!pt) return null;

    let c1 = images.pixel(img, Math.min(1340, pt.x + 15), Math.min(2780, pt.y + 15));
    let c2 = images.pixel(img, Math.min(1340, pt.x + 10), Math.min(2780, pt.y + 50));
    if (colors.green(c1) > 140 && colors.red(c1) < 75 &&
        colors.green(c2) > 140 && colors.red(c2) < 75) {
        return {
            x: Math.min(1310, pt.x + 70),
            y: Math.min(2750, pt.y + 45)
        };
    }
    return null;
}

function checkAndClaimFreebies() {
    if (!config.autoFreebiesEnabled || isPaused) return;
    if (Date.now() - lastFreebieCheck < config.freebieCheckIntervalSec * 1000) return;

    lastFreebieCheck = Date.now();
    let badgeImg = captureCleanScreen();
    if (!badgeImg || !hasFreebieBadge(badgeImg)) return;

    withCurtainHidden(function() {
        toast("🎁 Найден Freebie! Открываю магазин...");
        if (!safeClick(COORDS.shopButton)) return;
        sleep(500);

        let claimed = false;
        let img = safeCapture();
        let claimPos = findClaimButton(img);

        for (let i = 0; i < 4 && !claimPos && !isPaused; i++) {
            if (!isGameForeground(true)) return;
            swipe(720, 2000, 720, 850, 320);
            sleep(380);
            img = safeCapture();
            claimPos = findClaimButton(img);
        }

        for (let i = 0; i < 6 && !claimPos && !isPaused; i++) {
            if (!isGameForeground(true)) return;
            swipe(720, 900, 720, 2100, 320);
            sleep(380);
            img = safeCapture();
            claimPos = findClaimButton(img);
        }

        if (claimPos && !isPaused) {
            safeClick(claimPos);
            sleep(480);
            claimed = true;
            stats.freebies++;
            lifetimeStats.freebies++;
            updateTelemetryUI();
            toast("🎁 Freebie Pack забран!");
        }

        img = safeCapture();
        if (isShopOpen(img)) {
            safeClick(COORDS.shopCloseX);
            sleep(420);
            img = safeCapture();
            if (isShopOpen(img)) {
                safeClick(COORDS.shopCloseX);
                sleep(350);
            }
        }

        if (claimed) {
            lastFireSyncCheck = 0;
        }
    });
}

// ======================== v 2.3.1: ИВЕНТ ========================

function isEventOpen(img) {
    if (!img) return false;
    let infoC = images.pixel(img, 1355, 368);
    return isWhitePixel(images.pixel(img, COORDS.eventCloseX.x, COORDS.eventCloseX.y)) &&
           isRedButtonPixel(images.pixel(img, 845, COORDS.eventCloseX.y)) &&
           isRedButtonPixel(images.pixel(img, 720, 2770)) &&
           isWhitePixel(images.pixel(img, 1008, 2770)) &&
           colors.green(infoC) > 130 && colors.red(infoC) < 40;
}

function isEventFightTabOpen(img) {
    if (!img) return false;
    return isDarkPixel(images.pixel(img, 720, 2315)) &&
           isDarkPixel(images.pixel(img, 720, 793));
}

function isEventSeasonalExpanded(img) {
    if (!isEventOpen(img) || !isEventFightTabOpen(img)) return false;
    // Красная кнопка стрелки должна быть видна на экране
    if (!isRedButtonPixel(images.pixel(img, 1220, 628))) return false;
    // Полоса Wave (y=755) и центр поля (y=1100) должны быть тёмно-серым фоном #191821 (не 0,0,0 и не сиреневым!)
    let checkPoints = [
        { x: 600, y: 755 },
        { x: 800, y: 755 },
        { x: 500, y: 1100 },
        { x: 720, y: 1100 },
        { x: 900, y: 1100 }
    ];
    for (let i = 0; i < checkPoints.length; i++) {
        if (!isCharcoalDropdownPixel(images.pixel(img, checkPoints[i].x, checkPoints[i].y))) {
            return false;
        }
    }
    return true;
}

function ensureInsideEvent() {
    let img = captureCleanScreen();
    if (!img) return false;

    if (!isEventOpen(img)) {
        if (handleOpenLootbugPopup()) { sleep(250); }
        img = captureCleanScreen();
        if (isShopOpen(img)) {
            safeClick(COORDS.shopCloseX);
            sleep(380);
            img = captureCleanScreen();
        }
        if (!isEventOpen(img)) {
            if (!safeClick(COORDS.eventButton)) return false;
            sleep(650);
            img = captureCleanScreen();
        }
    }

    if (!isEventOpen(img)) {
        watchdogMissCount++;
        if (config.watchdogEnabled && watchdogMissCount >= config.watchdogMaxRetries) {
            setPauseState(true);
            try { device.vibrate(350); } catch (e) {}
            toast("🛡 Watchdog: не удалось открыть Ивент — пауза!");
        }
        return false;
    }

    watchdogMissCount = 0;

    if (!isEventFightTabOpen(img)) {
        safeClick(COORDS.eventTabFight);
        sleep(400);
        img = captureCleanScreen();
    }

    return isEventOpen(img) && isEventFightTabOpen(img);
}

function exitEventToMain() {
    let img = captureCleanScreen();
    if (!isEventOpen(img)) return;
    safeClick(COORDS.eventCloseX);
    sleep(500);
}

function hasEventOreAt(img, cx, cy) {
    let blk = 0;
    for (let dy = -32; dy <= 32; dy += 8) {
        for (let dx = -32; dx <= 32; dx += 8) {
            let c = images.pixel(img, cx + dx, cy + dy);
            if (colors.red(c) < 35 && colors.green(c) < 35 && colors.blue(c) < 35) {
                blk++;
                if (blk >= 3) return true;
            }
        }
    }
    return false;
}

function isSnowflakePixel(c) {
    let r = colors.red(c), g = colors.green(c), b = colors.blue(c);
    if (r > 242 && g > 242 && b > 242) return true;
    if (r > 235 && g > 195 && b < 90) return true;
    if (r < 120 && g > 220 && b > 240) return true;
    return false;
}

function findSnowflakeHits(img) {
    let hits = [];
    for (let y = 820; y <= 2280; y += 12) {
        for (let x = 420; x <= 1020; x += 12) {
            if (isSnowflakePixel(images.pixel(img, x, y)) &&
                isSnowflakePixel(images.pixel(img, x + 6, y)) &&
                isSnowflakePixel(images.pixel(img, x, y + 6))) {
                let tooClose = false;
                for (let k = 0; k < hits.length; k++) {
                    let dx = x - hits[k].x, dy = y - hits[k].y;
                    if (dx * dx + dy * dy <= 8100) {
                        tooClose = true;
                        break;
                    }
                }
                if (!tooClose) {
                    hits.push({ x: x, y: y });
                    if (hits.length >= 5) return hits;
                }
            }
        }
    }
    return hits;
}

function runEventFarmStep() {
    let img = captureCleanScreen();
    if (!img || !isEventOpen(img) || !isEventFightTabOpen(img)) {
        if (!ensureInsideEvent()) return;
        img = captureCleanScreen();
        if (!img || !isEventOpen(img) || !isEventFightTabOpen(img)) return;
    }

    if (config.eventAutoCollapseSeasonal &&
        (Date.now() - lastSeasonalToggleMs > 2500) &&
        isEventSeasonalExpanded(img)) {
        lastSeasonalToggleMs = Date.now();
        safeClick(COORDS.eventSeasonalToggle);
        sleep(350);
        return;
    }

    if (isPaused) return;

    if (config.eventOreSwipeMode && config.eventCollectOres) {
        if (!isGameForeground(true)) return;
        swipe(360, 850, 360, 2255, 550);
        sleep(80);
        if (isPaused || !isGameForeground(true)) return;
        swipe(1080, 2255, 1080, 850, 550);
        stats.eventOres += 2;
        lifetimeStats.eventOres += 2;
    }

    if (config.eventCollectOres && !config.eventOreSwipeMode) {
        let cols = [360, 1080];
        for (let ci = 0; ci < cols.length; ci++) {
            let cx = cols[ci];
            for (let r = 0; r < 11; r++) {
                if (isPaused) return;
                let cy = 862 + r * 138;
                if (hasEventOreAt(img, cx, cy)) {
                    if (!safeClick({ x: cx, y: cy })) return;
                    stats.eventOres++;
                    lifetimeStats.eventOres++;
                    sleep(45);
                }
            }
        }
    }

    if (config.eventCatchSnowflakes && !isPaused) {
        let flakes = findSnowflakeHits(img);
        for (let i = 0; i < flakes.length; i++) {
            if (isPaused) return;
            if (!safeClick(flakes[i])) return;
            stats.eventFlakes++;
            lifetimeStats.eventFlakes++;
            sleep(55);
        }
    }

    updateTelemetryUI();
    sleep(config.eventLoopDelayMs + random(0, 40));
}

// ======================== ЛОГИКА БОМБ ========================

function isChargeActiveNow() {
    return currentMode === "CHARGE" ||
           (currentMode === "AUTO" && autoPhase === "CHARGE") ||
           (currentMode === "EVENT" && eventHybridPhase === "CHARGE");
}

function fireBomb(bombCoord, times) {
    if (isPaused || !isChargeActiveNow()) return;
    if (!safeClick(bombCoord)) return;
    sleep(config.clickDelay + random(0, 20));
    for (let i = 0; i < times; i++) {
        if (isPaused || !isChargeActiveNow()) return;
        if (!safeClick(COORDS.actionButton)) return;
        sleep(config.clickDelay + random(0, 20));
    }
}

function runComboStep() {
    if (config.cherryTarget === "GEM") {
        fireBomb(COORDS.cherryBomb, config.shotsPerBomb);
        fireBomb(COORDS.gemBomb, config.shotsPerBomb);
        fireBomb(COORDS.batteryBomb, config.shotsPerBomb);
        fireBomb(COORDS.d20Bomb, config.shotsPerBomb);
    } else if (config.cherryTarget === "D20") {
        fireBomb(COORDS.cherryBomb, config.shotsPerBomb);
        fireBomb(COORDS.d20Bomb, config.shotsPerBomb);
        fireBomb(COORDS.batteryBomb, config.shotsPerBomb);
    } else {
        fireBomb(COORDS.cherryBomb, config.shotsPerBomb);
        fireBomb(COORDS.batteryBomb, config.shotsPerBomb);
        fireBomb(COORDS.d20Bomb, config.shotsPerBomb);
    }
}

function dropGemAndInfinity() {
    fireBomb(COORDS.gemBomb, config.shotsPerBomb);
    if (isPaused || !isChargeActiveNow()) return;
    fireBomb(COORDS.infinityBomb, config.shotsPerBomb);
}

function useMagnetAndReturn() {
    if (isPaused || !isChargeActiveNow()) return;
    if (!safeClick(COORDS.tabItems)) return;
    sleep(250);
    if (isPaused || !isChargeActiveNow()) return;
    if (!safeClick(COORDS.chargeMagnet)) return;
    sleep(150);
    for (let i = 0; i < config.magnetClicks; i++) {
        if (isPaused || !isChargeActiveNow()) return;
        if (!safeClick(COORDS.actionButton)) return;
        sleep(130);
    }
    safeClick(COORDS.tabBombs);
    sleep(250);
}

function runFarmStep() {
    if (Date.now() - lastFireSyncCheck > 8000) {
        if (!checkWatchdog()) return;
        ensureFireMode("SLOW", false);
    }
    if (isPaused) return;

    if (!safeClick(COORDS.transmuterBomb)) return;
    sleep(config.clickDelay + random(0, 20));
    if (isPaused) return;
    if (!safeClick(COORDS.actionButton)) return;
    sleep(config.clickDelay + random(0, 20));
    if (isPaused) return;
    if (!safeClick(COORDS.bombOfPlenty)) return;
    sleep(config.clickDelay + random(0, 20));
    if (isPaused) return;
    if (!safeClick(COORDS.actionButton)) return;

    stats.farmThrows++;
    lifetimeStats.farmThrows++;
    sleep(config.floorRespawnDelay + random(0, 40));
}

function runChargeCycle() {
    if (!checkWatchdog()) return;
    ensureFireMode("ALL", false);
    if (isPaused || !isChargeActiveNow()) return;

    dropGemAndInfinity();
    if (isPaused || !isChargeActiveNow()) return;

    for (let r = 0; r < config.comboRepeats; r++) {
        if (isPaused || !isChargeActiveNow()) break;
        runComboStep();
    }
    if (isPaused || !isChargeActiveNow()) return;

    dropGemAndInfinity();
    if (isPaused || !isChargeActiveNow()) return;

    useMagnetAndReturn();
    if (!isPaused) {
        stats.chargeCycles++;
        lifetimeStats.chargeCycles++;
    }
    sleep(200 + random(0, 50));
}

// ======================== ПОТОКИ ========================

threads.start(function() {
    let lastTick = Date.now();
    while (true) {
        sleep(1000);
        let now = Date.now();
        let delta = now - lastTick;
        lastTick = now;

        if (!isPaused) {
            stats.activeMs += delta;
            lifetimeStats.totalMs += delta;

            if (currentMode === "AUTO" && autoPhase === "FARM") {
                autoFarmElapsedMs += delta;
            }
            if (currentMode === "EVENT" && eventHybridPhase === "EVENT" && config.eventHybridBombMinutes > 0) {
                eventElapsedMs += delta;
            }

            if (config.sleepTimerMinutes > 0) {
                sleepElapsedMs += delta;
                if (sleepElapsedMs >= config.sleepTimerMinutes * 60 * 1000) {
                    sleepElapsedMs = 0;
                    setPauseState(true);
                    try { device.vibrate(400); } catch (e) {}
                    toast("🌙 Таймер сна: фарм завершён (" + config.sleepTimerMinutes + " мин)");
                    updateTelemetryUI();
                    continue;
                }
            }

            if (isBatteryLowOnBattery()) {
                setPauseState(true);
                try { device.vibrate(400); } catch (e) {}
                toast("🔋 Battery Guard: заряд ≤ " + config.batteryMinPercent + "% — автопауза!");
                updateTelemetryUI();
                continue;
            }

            if (now - lastLifetimeSaveMs >= 30000) {
                saveLifetimeStats();
                lastLifetimeSaveMs = now;
            }
        }
        updateTelemetryUI();
    }
});

threads.start(function() {
    while (true) {
        if (isPaused) { sleep(200); continue; }
        if (!isGameForeground(true)) { sleep(300); continue; }

        if (currentMode === "EVENT") {
            if (eventHybridPhase === "EVENT") {
                runEventFarmStep();
                checkAndClaimFreebies();

                if (config.eventHybridBombMinutes > 0 && !isPaused) {
                    let targetMs = config.eventHybridBombMinutes * 60 * 1000;
                    if (eventElapsedMs >= targetMs) {
                        eventHybridPhase = "CHARGE";
                        eventChargeDone = 0;
                        lastFireSyncCheck = 0;
                        toast("💣 Выход из Ивента для сброса бомб");
                        exitEventToMain();
                        checkAndLootBug();
                        updateTelemetryUI();
                    }
                }
            } else {
                handleOpenLootbugPopup();
                runChargeCycle();
                if (!isPaused) {
                    eventChargeDone++;
                    updateTelemetryUI();
                    if (eventChargeDone >= config.autoChargeCycles) {
                        eventHybridPhase = "EVENT";
                        eventElapsedMs = 0;
                        eventChargeDone = 0;
                        checkAndLootBug();
                        toast("🎄 Возврат в Ивент");
                        updateTelemetryUI();
                    }
                }
                checkAndClaimFreebies();
            }
        } else {
            handleOpenLootbugPopup();

            if (currentMode === "FARM") {
                runFarmStep();
                checkAndLootBug();
                checkAndClaimFreebies();
            } else if (currentMode === "CHARGE") {
                runChargeCycle();
                checkAndLootBug();
                checkAndClaimFreebies();
            } else {
                if (autoPhase === "FARM") {
                    runFarmStep();
                    checkAndLootBug();
                    checkAndClaimFreebies();

                    let targetMs = Math.max(1, config.autoFarmMinutes) * 60 * 1000;
                    if (autoFarmElapsedMs >= targetMs && !isPaused) {
                        autoPhase = "CHARGE";
                        autoChargeDone = 0;
                        lastFireSyncCheck = 0;
                        toast("🔄 Авто-сброс бомб (" + config.autoChargeCycles + " цикл.)");
                        updateTelemetryUI();
                    }
                } else {
                    runChargeCycle();
                    if (!isPaused) {
                        autoChargeDone++;
                        updateTelemetryUI();
                        if (autoChargeDone >= config.autoChargeCycles) {
                            autoPhase = "FARM";
                            autoFarmElapsedMs = 0;
                            autoChargeDone = 0;
                            lastFireSyncCheck = 0;
                            ensureFireMode("SLOW", false);
                            toast("💣 Возврат к Фарму");
                            updateTelemetryUI();
                        }
                    }
                    checkAndLootBug();
                    checkAndClaimFreebies();
                }
            }
        }
    }
});

setInterval(() => {}, 1000);