auto.waitFor();

// === НАСТРОЙКИ РЕЖИМА ЧЕЛЛЕНДЖА ===
const CHERRY_SHOTS = 5;           // Сколько Cherry Bomb бросать перед Battery Bomb
const BATTERY_SHOTS = 2;          // Сколько Battery Bomb бросать для сброса зарядов
const USE_D20_BOMB = true;        // Бросать ли D20 Bomb после Battery для регена зарядов
const USE_CHARGE_MAGNETS = false; // Поставьте true, чтобы скрипт сам тратил Charge Magnet из инвентаря
const MAGNET_EVERY_CYCLES = 15;   // Раз в сколько циклов использовать магниты
const MAGNET_CLICKS = 5;          // Сколько магнитов прожимать за один заход

// === КООРДИНАТЫ (Pixel 7 Pro) ===
const COORDS = {
    // Нижнее меню вкладок
    tabBombs: { x: 345, y: 2970 },       // Вкладка бомб (кирка)
    tabItems: { x: 505, y: 2970 },       // Вкладка инвентаря (сундук)

    // Режим Фарма (2-й ряд бомб)
    bombOfPlenty: { x: 497, y: 2502 },   // Бомба изобилия
    transmuterBomb: { x: 1106, y: 2514 },// Трансмутационная бомба

    // Режим Челленджа (1-й ряд бомб)
    cherryBomb: { x: 345, y: 2333 },     // Cherry Bomb (2-я в 1-м ряду)
    batteryBomb: { x: 649, y: 2333 },    // Battery Bomb (4-я в 1-м ряду)
    d20Bomb: { x: 802, y: 2333 },        // D20 Bomb (5-я в 1-м ряду)

    // Инвентарь
    chargeMagnet: { x: 1106, y: 2505 },  // Charge Magnet (7-й в 4-м ряду)

    // Общая кнопка действия (Fire / Use)
    actionButton: { x: 1035, y: 2802 }
};

const CLICK_DELAY = 100;
const FLOOR_RESPAWN_DELAY = 400;

let isPaused = false;
let currentMode = "FARM"; // "FARM" или "CHALLENGE"
let challengeCounter = 0;

let savedBrightness = device.getBrightness();
let savedBrightnessMode = device.getBrightnessMode();

function dimScreen() {
    device.keepScreenOn();
    device.setBrightnessMode(0);
    device.setBrightness(1);
}

function restoreScreen() {
    device.cancelKeepingAwake();
    device.setBrightness(savedBrightness);
    device.setBrightnessMode(savedBrightnessMode);
}

dimScreen();

// Плавающее меню управления
let window = floaty.window(
    <vertical bg="#CC1E1E1E" padding="6dp">
        <button id="btnToggle" text="⏸ Пауза" textSize="11sp" textColor="#FFFFFF" bg="#2E7D32" w="95dp" h="34dp" marginBottom="4dp"/>
        <button id="btnMode" text="💣 Фарм" textSize="11sp" textColor="#FFFFFF" bg="#1565C0" w="95dp" h="34dp" marginBottom="4dp"/>
        <button id="btnExit" text="✖ Выход" textSize="11sp" textColor="#FFFFFF" bg="#C62828" w="95dp" h="34dp"/>
    </vertical>
);

window.setPosition(20, 420);

window.btnToggle.click(() => {
    isPaused = !isPaused;
    ui.run(() => {
        if (isPaused) {
            window.btnToggle.setText("▶ Старт");
            window.btnToggle.setBackgroundColor(colors.parseColor("#EF6C00"));
            restoreScreen();
            toast("Пауза");
        } else {
            window.btnToggle.setText("⏸ Пауза");
            window.btnToggle.setBackgroundColor(colors.parseColor("#2E7D32"));
            dimScreen();
            toast("Запуск");
        }
    });
});

window.btnMode.click(() => {
    currentMode = (currentMode === "FARM") ? "CHALLENGE" : "FARM";
    challengeCounter = 0;
    ui.run(() => {
        if (currentMode === "FARM") {
            window.btnMode.setText("💣 Фарм");
            window.btnMode.setBackgroundColor(colors.parseColor("#1565C0"));
            toast("Режим: Фарм (BoP + Transmuter)");
        } else {
            window.btnMode.setText("🍒 Челлендж");
            window.btnMode.setBackgroundColor(colors.parseColor("#6A1B9A"));
            toast("Режим: Челлендж (Cherry + Battery)");
        }
    });
});

window.btnExit.click(() => {
    restoreScreen();
    window.close();
    toast("Скрипт закрыт");
    exit();
});

events.observeKey();
events.onKeyDown("volume_down", function(event) {
    restoreScreen();
    window.close();
    toast("Скрипт остановлен");
    exit();
});

function safeClick(point) {
    let rx = point.x + random(-4, 4);
    let ry = point.y + random(-4, 4);
    click(rx, ry);
}

function shootBomb(bombCoord, times) {
    safeClick(bombCoord);
    sleep(CLICK_DELAY + random(0, 20));
    for (let i = 0; i < times; i++) {
        if (isPaused || currentMode !== "CHALLENGE") return;
        safeClick(COORDS.actionButton);
        sleep(CLICK_DELAY + random(0, 20));
    }
}

function refillWithMagnets() {
    safeClick(COORDS.tabItems);
    sleep(250);
    safeClick(COORDS.chargeMagnet);
    sleep(150);
    for (let i = 0; i < MAGNET_CLICKS; i++) {
        if (isPaused) break;
        safeClick(COORDS.actionButton);
        sleep(120);
    }
    safeClick(COORDS.tabBombs);
    sleep(250);
}

threads.start(function() {
    while (true) {
        if (isPaused) {
            sleep(200);
            continue;
        }

        if (currentMode === "FARM") {
            safeClick(COORDS.transmuterBomb);
            sleep(CLICK_DELAY + random(0, 20));
            if (isPaused) continue;
            safeClick(COORDS.actionButton);

            sleep(CLICK_DELAY + random(0, 20));
            if (isPaused) continue;

            safeClick(COORDS.bombOfPlenty);
            sleep(CLICK_DELAY + random(0, 20));
            if (isPaused) continue;
            safeClick(COORDS.actionButton);

            sleep(FLOOR_RESPAWN_DELAY + random(0, 40));
        } else {
            // 1. Накапливаем заряды Cherry Bomb
            shootBomb(COORDS.cherryBomb, CHERRY_SHOTS);
            if (isPaused || currentMode !== "CHALLENGE") continue;

            // 2. Сбрасываем заряды на Battery Bomb
            shootBomb(COORDS.batteryBomb, BATTERY_SHOTS);
            if (isPaused || currentMode !== "CHALLENGE") continue;

            // 3. При желании добавляем D20 для регена зарядов
            if (USE_D20_BOMB) {
                shootBomb(COORDS.d20Bomb, 1);
            }

            // 4. Автоиспользование Charge Magnet (если включено в настройках)
            challengeCounter++;
            if (USE_CHARGE_MAGNETS && challengeCounter >= MAGNET_EVERY_CYCLES) {
                challengeCounter = 0;
                refillWithMagnets();
            }

            sleep(300 + random(0, 50));
        }
    }
});

setInterval(() => {}, 1000);
