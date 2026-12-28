auto.waitFor();

const GAME_PACKAGE = "com.checkbox.minershminer";
const storage = storages.create("iom_autoclicker_config");

const DEFAULT_CONFIG = {
    comboRepeats: 5,
    magnetClicks: 3,
    shotsPerBomb: 1,
    floorRespawnDelay: 400,
    clickDelay: 110,
    dimScreenEnabled: true,
    cherryTarget: "BATTERY", // "BATTERY" | "GEM" | "D20"
    safetyCheckEnabled: true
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
    actionButton: { x: 1035, y: 2802 }
};

let isPaused = true;
let currentMode = "FARM";
let isScreenDimmed = false;
let savedBrightness = device.getBrightness();
let savedBrightnessMode = device.getBrightnessMode();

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
    <vertical bg="#CC1E1E1E" padding="6dp">
        <text id="dragHandle" text="⠿ Перетащить" textSize="10sp" textColor="#BDBDBD" gravity="center" w="98dp" h="22dp" marginBottom="4dp"/>
        <button id="btnToggle" text="▶ Старт" textSize="11sp" textColor="#FFFFFF" bg="#EF6C00" w="98dp" h="34dp" marginBottom="4dp"/>
        <button id="btnMode" text="💣 Фарм" textSize="11sp" textColor="#FFFFFF" bg="#1565C0" w="98dp" h="34dp" marginBottom="4dp"/>
        <button id="btnSettings" text="⚙ Настр." textSize="11sp" textColor="#FFFFFF" bg="#455A64" w="98dp" h="34dp" marginBottom="4dp"/>
        <button id="btnExit" text="✖ Выход" textSize="11sp" textColor="#FFFFFF" bg="#C62828" w="98dp" h="34dp"/>
    </vertical>
);

window.setPosition(20, 420);
toast("Меню v1.9.2 готово (на паузе).");

function setPauseState(pause) {
    isPaused = pause;
    ui.run(() => {
        if (isPaused) {
            window.btnToggle.setText("▶ Старт");
            window.btnToggle.setBackgroundColor(colors.parseColor("#EF6C00"));
            restoreScreen();
        } else {
            window.btnToggle.setText("⏸ Пауза");
            window.btnToggle.setBackgroundColor(colors.parseColor("#2E7D32"));
            dimScreen();
        }
    });
}

function isGameForeground(autoPauseOnFail) {
    if (!config.safetyCheckEnabled) return true;
    let pkg = currentPackage();
    if (pkg === GAME_PACKAGE) return true;

    // Краткая перепроверка на случай мгновенного перехвата фокуса плавающим окном AutoJs6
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

let x = 0, y = 0, windowX = 0, windowY = 0;
window.dragHandle.setOnTouchListener(function(view, event) {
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

window.btnToggle.click(() => {
    if (isPaused) {
        if (!isGameForeground(false)) {
            toast("Откройте Idle Obelisk Miner для запуска!");
            return;
        }
        setPauseState(false);
        toast("Запуск");
    } else {
        setPauseState(true);
        toast("Пауза");
    }
});

window.btnMode.click(() => {
    currentMode = (currentMode === "FARM") ? "CHARGE" : "FARM";
    ui.run(() => {
        if (currentMode === "FARM") {
            window.btnMode.setText("💣 Фарм");
            window.btnMode.setBackgroundColor(colors.parseColor("#1565C0"));
        } else {
            window.btnMode.setText("⚡ Зарядка");
            window.btnMode.setBackgroundColor(colors.parseColor("#6A1B9A"));
        }
    });
    threads.start(function() {
        if (!isGameForeground(false)) {
            toast("Режим меню: " + (currentMode === "FARM" ? "Фарм" : "Зарядка"));
            return;
        }
        if (currentMode === "CHARGE") {
            safeClick(COORDS.fireModeToggle, true);
            toast("Режим: Зарядка (Fire All)");
        } else {
            safeClick(COORDS.fireModeToggle, true);
            sleep(120);
            safeClick(COORDS.fireModeToggle, true);
            toast("Режим: Фарм (Fire Slow)");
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
                "🧲 Кликов по магниту: " + config.magnetClicks + " шт.",
                "🔄 Повторов комбо: " + config.comboRepeats + " раз",
                "⏱ Пауза этажа (Фарм): " + config.floorRespawnDelay + " мс",
                "⚡ Задержка кликов: " + config.clickDelay + " мс",
                "🔅 Затемнение экрана: " + (config.dimScreenEnabled ? "ВКЛ" : "ВЫКЛ"),
                "🛡 Защита от кликов вне игры: " + (config.safetyCheckEnabled ? "ВКЛ" : "ВЫКЛ"),
                "♻ Сбросить настройки по умолчанию",
                "✅ Закрыть настройки"
            ];
            let choice = dialogs.select("Настройки v 1.9.2", options);
            if (choice === -1 || choice === 8) break;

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
                let val = dialogs.rawInput("Кликов по Charge Magnet:", String(config.magnetClicks));
                if (val !== null && !isNaN(parseInt(val)) && parseInt(val) > 0) {
                    config.magnetClicks = parseInt(val);
                    saveConfig();
                }
            } else if (choice === 2) {
                let val = dialogs.rawInput("Повторов комбо в Зарядке:", String(config.comboRepeats));
                if (val !== null && !isNaN(parseInt(val)) && parseInt(val) > 0) {
                    config.comboRepeats = parseInt(val);
                    saveConfig();
                }
            } else if (choice === 3) {
                let val = dialogs.rawInput("Ожидание этажа (мс):", String(config.floorRespawnDelay));
                if (val !== null && !isNaN(parseInt(val)) && parseInt(val) >= 0) {
                    config.floorRespawnDelay = parseInt(val);
                    saveConfig();
                }
            } else if (choice === 4) {
                let val = dialogs.rawInput("Задержка кликов (мс):", String(config.clickDelay));
                if (val !== null && !isNaN(parseInt(val)) && parseInt(val) >= 40) {
                    config.clickDelay = parseInt(val);
                    saveConfig();
                }
            } else if (choice === 5) {
                config.dimScreenEnabled = !config.dimScreenEnabled;
                saveConfig();
            } else if (choice === 6) {
                config.safetyCheckEnabled = !config.safetyCheckEnabled;
                saveConfig();
            } else if (choice === 7) {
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

function fireBomb(bombCoord, times) {
    if (isPaused || currentMode !== "CHARGE") return;
    if (!safeClick(bombCoord)) return;
    sleep(config.clickDelay + random(0, 20));
    for (let i = 0; i < times; i++) {
        if (isPaused || currentMode !== "CHARGE") return;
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
    if (isPaused || currentMode !== "CHARGE") return;
    fireBomb(COORDS.infinityBomb, config.shotsPerBomb);
}

function useMagnetAndReturn() {
    if (isPaused || currentMode !== "CHARGE") return;
    if (!safeClick(COORDS.tabItems)) return;
    sleep(250);
    if (isPaused || currentMode !== "CHARGE") return;
    if (!safeClick(COORDS.chargeMagnet)) return;
    sleep(150);
    for (let i = 0; i < config.magnetClicks; i++) {
        if (isPaused || currentMode !== "CHARGE") return;
        if (!safeClick(COORDS.actionButton)) return;
        sleep(130);
    }
    safeClick(COORDS.tabBombs);
    sleep(250);
}

threads.start(function() {
    while (true) {
        if (isPaused) { sleep(200); continue; }
        if (!isGameForeground(true)) { sleep(300); continue; }

        if (currentMode === "FARM") {
            if (!safeClick(COORDS.transmuterBomb)) continue;
            sleep(config.clickDelay + random(0, 20));
            if (isPaused) continue;
            if (!safeClick(COORDS.actionButton)) continue;
            sleep(config.clickDelay + random(0, 20));
            if (isPaused) continue;
            if (!safeClick(COORDS.bombOfPlenty)) continue;
            sleep(config.clickDelay + random(0, 20));
            if (isPaused) continue;
            if (!safeClick(COORDS.actionButton)) continue;
            sleep(config.floorRespawnDelay + random(0, 40));
        } else {
            dropGemAndInfinity();
            if (isPaused || currentMode !== "CHARGE") continue;
            for (let r = 0; r < config.comboRepeats; r++) {
                if (isPaused || currentMode !== "CHARGE") break;
                runComboStep();
            }
            if (isPaused || currentMode !== "CHARGE") continue;
            dropGemAndInfinity();
            if (isPaused || currentMode !== "CHARGE") continue;
            useMagnetAndReturn();
            sleep(200 + random(0, 50));
        }
    }
});

setInterval(() => {}, 1000);