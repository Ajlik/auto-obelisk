// авто бомбы v 2.0 (Idle Obelisk Miner — Google Pixel 7 Pro 1440x3120)
auto.waitFor();

if (!requestScreenCapture(false)) {
    toast("Нет разрешения на захват экрана! Выход.");
    exit();
}

const GAME_PACKAGE = "com.checkbox.minershminer";
const storage = storages.create("iom_autoclicker_config");
const DENSITY = context.getResources().getDisplayMetrics().density;

const DEFAULT_CONFIG = {
    comboRepeats: 5,
    magnetClicks: 3,
    shotsPerBomb: 1,
    floorRespawnDelay: 400,
    clickDelay: 110,
    dimScreenEnabled: true,
    cherryTarget: "BATTERY",          // "BATTERY" | "GEM" | "D20"
    safetyCheckEnabled: true,
    autoFarmMinutes: 15,              // Минут Фарма в Авто-цикле до сброса бомб
    autoChargeCycles: 1,              // Циклов Зарядки за один авто-сброс
    autoFreebiesEnabled: true,
    freebieCheckIntervalSec: 15,      // Как часто проверять индикатор магазина (сек)
    autoLootbugEnabled: true,
    lootbugCheckIntervalSec: 20,      // Как часто проверять точку жука (сек)
    lootbugBuyChecked: true           // Нажимать ли "Buy Checked" в меню жука
};

function loadConfig() {
    let saved = storage.get("config", {});
    let result = {};
    for (let key in DEFAULT_CONFIG) {
        result[key] = (saved && saved[key] !== undefined) ? saved[key] : DEFAULT_CONFIG[key];
    }
    return result;
}

let config = loadConfig();

function saveConfig() {
    storage.put("config", config);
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
    // Элементы v 2.0 (по скриншотам 1440x3120)
    shopButton: { x: 1209, y: 2964 },
    shopCloseX: { x: 892, y: 2964 },
    lootbugSpot: { x: 1075, y: 1510 },
    lootbugBuyChecked: { x: 621, y: 1410 },
    lootbugCloseBotX: { x: 719, y: 2944 },
    lootbugCloseTopX: { x: 1237, y: 693 }
};

let isPaused = true;
let isCollapsed = false;
let currentMode = "FARM";     // "FARM" | "CHARGE" | "AUTO"
let autoPhase = "FARM";       // Внутри режима AUTO: "FARM" | "CHARGE"
let autoFarmElapsedMs = 0;    // Накопленное активное время Фарма в текущем Авто-цикле
let autoChargeDone = 0;

let isScreenDimmed = false;
let savedBrightness = device.getBrightness();
let savedBrightnessMode = device.getBrightnessMode();

let stats = {
    activeMs: 0,
    farmThrows: 0,
    chargeCycles: 0,
    lootbugs: 0,
    freebies: 0
};

let lastFreebieCheck = 0;
let lastLootbugCheck = 0;
let lastFireSyncCheck = 0;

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
}

function restoreScreen() {
    device.cancelKeepingAwake();
    if (isScreenDimmed) {
        device.setBrightness(savedBrightness);
        device.setBrightnessMode(savedBrightnessMode);
        isScreenDimmed = false;
    }
}

let window = floaty.window(
    <vertical bg="#D91A1A1E" padding="6dp">
        <!-- Полный HUD -->
        <vertical id="panelExpanded" w="122dp">
            <horizontal gravity="center_vertical" marginBottom="4dp">
                <text id="dragHandle" text="⠿ v 2.0" textSize="10sp" textColor="#BDBDBD" gravity="center_vertical" layout_weight="1" h="22dp"/>
                <button id="btnCollapse" text="➖" textSize="10sp" textColor="#FFFFFF" bg="#37474F" w="28dp" h="22dp" padding="0dp"/>
            </horizontal>

            <vertical bg="#263238" padding="4dp" marginBottom="4dp">
                <text id="txtTimer" text="⏱ 00:00:00" textSize="10sp" textColor="#ECEFF1" gravity="center"/>
                <text id="txtStats" text="💣0 ⚡0 🪲0 🎁0" textSize="9sp" textColor="#B0BEC5" gravity="center" marginTop="1dp"/>
                <text id="txtAutoInfo" text="Режим: Фарм" textSize="9sp" textColor="#80CBC4" gravity="center" marginTop="2dp"/>
                <frame id="progressBg" w="110dp" h="5dp" bg="#455A64" marginTop="2dp">
                    <view id="progressFill" w="0dp" h="5dp" bg="#AB47BC"/>
                </frame>
            </vertical>

            <button id="btnToggle" text="▶ Старт" textSize="11sp" textColor="#FFFFFF" bg="#EF6C00" w="122dp" h="32dp" marginBottom="4dp"/>
            <button id="btnMode" text="💣 Фарм" textSize="11sp" textColor="#FFFFFF" bg="#1565C0" w="122dp" h="32dp" marginBottom="4dp"/>
            <button id="btnSettings" text="⚙ Настр." textSize="11sp" textColor="#FFFFFF" bg="#455A64" w="122dp" h="32dp" marginBottom="4dp"/>
            <button id="btnExit" text="✖ Выход" textSize="11sp" textColor="#FFFFFF" bg="#C62828" w="122dp" h="32dp"/>
        </vertical>

        <!-- Режим «Пилюля» -->
        <horizontal id="panelPill" visibility="gone" gravity="center_vertical">
            <text id="pillDrag" text="⠿" textSize="13sp" textColor="#BDBDBD" gravity="center" w="24dp" h="34dp"/>
            <button id="btnPillToggle" text="▶" textSize="12sp" textColor="#FFFFFF" bg="#EF6C00" w="38dp" h="34dp" padding="0dp" marginRight="4dp"/>
            <button id="btnExpand" text="⛶" textSize="12sp" textColor="#FFFFFF" bg="#455A64" w="34dp" h="34dp" padding="0dp"/>
        </horizontal>
    </vertical>
);

window.setPosition(20, 380);
toast("авто бомбы v 2.0 готовы (на паузе).");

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
        window.txtTimer.setText("⏱ " + formatDuration(stats.activeMs / 1000));
        window.txtStats.setText("💣" + stats.farmThrows + " ⚡" + stats.chargeCycles + " 🪲" + stats.lootbugs + " 🎁" + stats.freebies);

        let maxW = window.progressBg.getWidth();
        if (!maxW || maxW <= 0) maxW = Math.round(110 * DENSITY);

        let pct = 0;
        let fillColor = "#42A5F5";
        if (currentMode === "AUTO") {
            let targetMs = Math.max(1, config.autoFarmMinutes) * 60 * 1000;
            if (autoPhase === "FARM") {
                let remSec = Math.max(0, (targetMs - autoFarmElapsedMs) / 1000);
                pct = Math.min(1, autoFarmElapsedMs / targetMs);
                fillColor = "#26A69A";
                window.txtAutoInfo.setText("⏳ Сброс через " + formatMMSS(remSec));
            } else {
                pct = 1;
                fillColor = "#AB47BC";
                window.txtAutoInfo.setText("⚡ Сброс (" + (autoChargeDone + 1) + "/" + config.autoChargeCycles + ")");
            }
        } else if (currentMode === "FARM") {
            window.txtAutoInfo.setText("Режим: Фарм (Slow)");
        } else {
            window.txtAutoInfo.setText("Режим: Зарядка (All)");
        }

        window.progressFill.setBackgroundColor(colors.parseColor(fillColor));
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
            window.btnMode.setBackgroundColor(colors.parseColor("#1565C0"));
        } else if (currentMode === "CHARGE") {
            window.btnMode.setText("⚡ Зарядка");
            window.btnMode.setBackgroundColor(colors.parseColor("#6A1B9A"));
        } else {
            window.btnMode.setText("🔄 Авто-цикл");
            window.btnMode.setBackgroundColor(colors.parseColor("#00796B"));
        }
    });
    updateTelemetryUI();
}

function setPauseState(pause) {
    isPaused = pause;
    ui.run(() => {
        if (isPaused) {
            window.btnToggle.setText("▶ Старт");
            window.btnToggle.setBackgroundColor(colors.parseColor("#EF6C00"));
            window.btnPillToggle.setText("▶");
            window.btnPillToggle.setBackgroundColor(colors.parseColor("#EF6C00"));
            restoreScreen();
        } else {
            window.btnToggle.setText("⏸ Пауза");
            window.btnToggle.setBackgroundColor(colors.parseColor("#2E7D32"));
            window.btnPillToggle.setText("⏸");
            window.btnPillToggle.setBackgroundColor(colors.parseColor("#2E7D32"));
            dimScreen();
        }
    });
}

function setCollapsedState(collapse) {
    isCollapsed = collapse;
    ui.run(() => {
        if (isCollapsed) {
            window.panelExpanded.setVisibility(8); // GONE
            window.panelPill.setVisibility(0);     // VISIBLE
        } else {
            window.panelPill.setVisibility(8);     // GONE
            window.panelExpanded.setVisibility(0); // VISIBLE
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

function toggleRunState() {
    if (isPaused) {
        if (!isGameForeground(false)) {
            toast("Откройте Idle Obelisk Miner для запуска!");
            return;
        }
        lastFireSyncCheck = 0; // При старте сразу синхронизируем Fire Mode
        setPauseState(false);
        toast("Запуск");
    } else {
        setPauseState(true);
        toast("Пауза");
    }
}

window.btnToggle.click(toggleRunState);
window.btnPillToggle.click(toggleRunState);

window.btnMode.click(() => {
    if (currentMode === "FARM") {
        currentMode = "CHARGE";
    } else if (currentMode === "CHARGE") {
        currentMode = "AUTO";
        autoPhase = "FARM";
        autoFarmElapsedMs = 0;
        autoChargeDone = 0;
    } else {
        currentMode = "FARM";
    }
    updateModeButtonUI();

    threads.start(function() {
        if (!isGameForeground(false)) {
            toast("Режим: " + currentMode);
            return;
        }
        let wantedFire = (currentMode === "CHARGE") ? "ALL" : "SLOW";
        if (ensureFireMode(wantedFire, true)) {
            toast("Режим: " + (currentMode === "AUTO" ? "Авто-цикл" : (currentMode === "FARM" ? "Фарм" : "Зарядка")) + " (Fire " + wantedFire + ")");
        }
    });
});

function getCherryTargetLabel() {
    if (config.cherryTarget === "GEM") return "💎 Gem Bomb";
    if (config.cherryTarget === "D20") return "🎲 D20 Bomb";
    return "🔋 Battery Bomb";
}

window.btnSettings.click(() => {
    setPauseState(true);
    threads.start(function() {
        while (true) {
            let options = [
                "🍒 Цель Cherry Bomb: " + getCherryTargetLabel(),
                "🔄 Авто-цикл: Фарм " + config.autoFarmMinutes + " мин → " + config.autoChargeCycles + " Зарядк.",
                "🎁 Авто-сбор Freebies: " + (config.autoFreebiesEnabled ? "ВКЛ (" + config.freebieCheckIntervalSec + "с)" : "ВЫКЛ"),
                "🪲 Охота на жуков: " + (config.autoLootbugEnabled ? "ВКЛ (" + config.lootbugCheckIntervalSec + "с)" : "ВЫКЛ"),
                "💎 Buy Checked в окне жука: " + (config.lootbugBuyChecked ? "ВКЛ" : "ВЫКЛ"),
                "🧲 Кликов по магниту: " + config.magnetClicks + " шт.",
                "🔁 Повторов комбо в Зарядке: " + config.comboRepeats + " раз",
                "⏱ Пауза этажа (Фарм): " + config.floorRespawnDelay + " мс",
                "⚡ Задержка кликов: " + config.clickDelay + " мс",
                "🔅 Затемнение экрана: " + (config.dimScreenEnabled ? "ВКЛ" : "ВЫКЛ"),
                "🛡 Защита от кликов вне игры: " + (config.safetyCheckEnabled ? "ВКЛ" : "ВЫКЛ"),
                "📊 Сбросить счётчик статистики",
                "♻ Сбросить настройки по умолчанию",
                "✅ Закрыть настройки"
            ];
            let choice = dialogs.select("Настройки авто бомбы v 2.0", options);
            if (choice === -1 || choice === 13) break;

            if (choice === 0) {
                let targets = ["BATTERY", "GEM", "D20"];
                let tChoice = dialogs.select("Куда направлять заряд Cherry Bomb?", [
                    "🔋 Battery Bomb (разгон капа бомб)",
                    "💎 Gem Bomb (прямой фарм гемов)",
                    "🎲 D20 Bomb (усиление D20)"
                ]);
                if (tChoice >= 0) {
                    config.cherryTarget = targets[tChoice];
                    saveConfig();
                }
            } else if (choice === 1) {
                let mVal = dialogs.rawInput("Сколько минут Фарма перед Зарядкой:", String(config.autoFarmMinutes));
                if (mVal !== null && !isNaN(parseInt(mVal)) && parseInt(mVal) >= 1) {
                    config.autoFarmMinutes = parseInt(mVal);
                }
                let cVal = dialogs.rawInput("Сколько циклов Зарядки делать за сброс:", String(config.autoChargeCycles));
                if (cVal !== null && !isNaN(parseInt(cVal)) && parseInt(cVal) >= 1) {
                    config.autoChargeCycles = parseInt(cVal);
                }
                saveConfig();
                updateTelemetryUI();
            } else if (choice === 2) {
                config.autoFreebiesEnabled = !config.autoFreebiesEnabled;
                if (config.autoFreebiesEnabled) {
                    let sVal = dialogs.rawInput("Проверять иконку магазина раз в (сек):", String(config.freebieCheckIntervalSec));
                    if (sVal !== null && !isNaN(parseInt(sVal)) && parseInt(sVal) >= 5) {
                        config.freebieCheckIntervalSec = parseInt(sVal);
                    }
                }
                saveConfig();
            } else if (choice === 3) {
                config.autoLootbugEnabled = !config.autoLootbugEnabled;
                if (config.autoLootbugEnabled) {
                    let lVal = dialogs.rawInput("Проверять точку жука раз в (сек):", String(config.lootbugCheckIntervalSec));
                    if (lVal !== null && !isNaN(parseInt(lVal)) && parseInt(lVal) >= 5) {
                        config.lootbugCheckIntervalSec = parseInt(lVal);
                    }
                }
                saveConfig();
            } else if (choice === 4) {
                config.lootbugBuyChecked = !config.lootbugBuyChecked;
                saveConfig();
            } else if (choice === 5) {
                let val = dialogs.rawInput("Кликов по Charge Magnet:", String(config.magnetClicks));
                if (val !== null && !isNaN(parseInt(val)) && parseInt(val) > 0) {
                    config.magnetClicks = parseInt(val);
                    saveConfig();
                }
            } else if (choice === 6) {
                let val = dialogs.rawInput("Повторов комбо в Зарядке:", String(config.comboRepeats));
                if (val !== null && !isNaN(parseInt(val)) && parseInt(val) > 0) {
                    config.comboRepeats = parseInt(val);
                    saveConfig();
                }
            } else if (choice === 7) {
                let val = dialogs.rawInput("Ожидание этажа (мс):", String(config.floorRespawnDelay));
                if (val !== null && !isNaN(parseInt(val)) && parseInt(val) >= 0) {
                    config.floorRespawnDelay = parseInt(val);
                    saveConfig();
                }
            } else if (choice === 8) {
                let val = dialogs.rawInput("Задержка кликов (мс):", String(config.clickDelay));
                if (val !== null && !isNaN(parseInt(val)) && parseInt(val) >= 40) {
                    config.clickDelay = parseInt(val);
                    saveConfig();
                }
            } else if (choice === 9) {
                config.dimScreenEnabled = !config.dimScreenEnabled;
                saveConfig();
            } else if (choice === 10) {
                config.safetyCheckEnabled = !config.safetyCheckEnabled;
                saveConfig();
            } else if (choice === 11) {
                stats.activeMs = 0;
                stats.farmThrows = 0;
                stats.chargeCycles = 0;
                stats.lootbugs = 0;
                stats.freebies = 0;
                autoFarmElapsedMs = 0;
                updateTelemetryUI();
                toast("Статистика обнулена");
            } else if (choice === 12) {
                if (dialogs.confirm("Сбросить все настройки?")) {
                    for (let key in DEFAULT_CONFIG) {
                        config[key] = DEFAULT_CONFIG[key];
                    }
                    saveConfig();
                    toast("Настройки сброшены");
                }
            }
        }
    });
});

window.btnExit.click(() => { restoreScreen(); window.close(); exit(); });

events.observeKey();
events.onKeyDown("volume_down", function() { restoreScreen(); window.close(); exit(); });

function safeClick(point, ignorePause) {
    if (!ignorePause && isPaused) return false;
    if (!isGameForeground(!ignorePause)) return false;
    click(point.x + random(-4, 4), point.y + random(-4, 4));
    return true;
}

// ======================== CV / ЗРЕНИЕ ========================

function safeCapture() {
    try {
        return captureScreen();
    } catch (e) {
        return null;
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

function isBombTabOpen(img) {
    if (!img) return false;
    return isRedButtonPixel(images.pixel(img, 1025, 2655));
}

function detectFireMode(img) {
    if (!img || !isBombTabOpen(img)) return "UNKNOWN";

    let whiteCount = 0;
    let yellowGreenCount = 0;
    let darkGreenCount = 0;

    // Сканируем область иконки огня с шагом 2px (быстро и точно)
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

    if (whiteCount > 25) return "NORMAL";       // Белый кролик
    if (yellowGreenCount > 55) return "ALL";    // Ядерный гриб
    if (darkGreenCount > 25) return "SLOW";     // Черепаха
    return "UNKNOWN";
}

function ensureFireMode(targetMode, ignorePause) {
    if (!ignorePause && isPaused) return false;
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
}

// --- Проверка окна жука (Lootbug) ---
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
    let img = safeCapture();
    if (!isLootbugPopupOpen(img)) return false;

    if (config.lootbugBuyChecked && isBuyCheckedActive(img)) {
        safeClick(COORDS.lootbugBuyChecked);
        sleep(350);
        img = safeCapture();
    }

    if (isLootbugPopupOpen(img)) {
        safeClick(COORDS.lootbugCloseBotX);
        sleep(280);
    }
    stats.lootbugs++;
    updateTelemetryUI();
    toast("🪲 Жук обработан!");
    return true;
}

function checkAndLootBug() {
    if (!config.autoLootbugEnabled || isPaused) return;
    if (Date.now() - lastLootbugCheck < config.lootbugCheckIntervalSec * 1000) return;

    lastLootbugCheck = Date.now();
    // На всякий случай проверим, не открыто ли окно уже
    if (handleOpenLootbugPopup()) return;

    // Кликаем по точке спавна жука (с лёгким разбросом)
    if (!isGameForeground(true)) return;
    click(COORDS.lootbugSpot.x + random(-8, 8), COORDS.lootbugSpot.y + random(-8, 8));
    sleep(320);
    handleOpenLootbugPopup();
}

// --- Проверка и сбор Freebies ---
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
    let img = safeCapture();
    if (!img || !hasFreebieBadge(img)) return;

    toast("🎁 Найден Freebie! Открываю магазин...");
    if (!safeClick(COORDS.shopButton)) return;
    sleep(500);

    let claimed = false;
    img = safeCapture();
    let claimPos = findClaimButton(img);

    // Если кнопка Claim не видна сразу — сначала скроллим вниз до 4 раз
    for (let i = 0; i < 4 && !claimPos && !isPaused; i++) {
        if (!isGameForeground(true)) return;
        swipe(720, 2000, 720, 850, 320);
        sleep(380);
        img = safeCapture();
        claimPos = findClaimButton(img);
    }

    // Если всё ещё не видна (магазин мог открыться ниже Resource Packs) — скроллим вверх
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
        updateTelemetryUI();
        toast("🎁 Freebie Pack забран!");
    }

    // Закрываем магазин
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
}

// ======================== ЛОГИКА БОМБ ========================

function isChargeActiveNow() {
    return currentMode === "CHARGE" || (currentMode === "AUTO" && autoPhase === "CHARGE");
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
    sleep(config.floorRespawnDelay + random(0, 40));
}

function runChargeCycle() {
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
    }
    sleep(200 + random(0, 50));
}

// ======================== ПОТОКИ ========================

// Поток таймера телеметрии и отсчёта Авто-цикла (1 раз в секунду)
threads.start(function() {
    let lastTick = Date.now();
    while (true) {
        sleep(1000);
        let now = Date.now();
        let delta = now - lastTick;
        lastTick = now;

        if (!isPaused) {
            stats.activeMs += delta;
            if (currentMode === "AUTO" && autoPhase === "FARM") {
                autoFarmElapsedMs += delta;
            }
        }
        updateTelemetryUI();
    }
});

// Главный рабочий поток
threads.start(function() {
    while (true) {
        if (isPaused) { sleep(200); continue; }
        if (!isGameForeground(true)) { sleep(300); continue; }

        // Если случайно открыто окно жука — обработаем и закроем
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
            // Режим AUTO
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
});

setInterval(() => {}, 1000);