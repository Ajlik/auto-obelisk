auto.waitFor();

// === НАСТРОЙКИ РЕЖИМА ЧЕЛЛЕНДЖА ===
const COMBO_REPEATS = 5;    // Сколько раз повторять связку Cherry -> Battery -> D20
const MAGNET_CLICKS = 1;    // Сколько Charge Magnet прожимать за один заход в инвентарь
const SHOTS_PER_BOMB = 1;   // Ставьте 1 для режима "Fire All" (сброс всех зарядов за клик)

// === ТОЧНЫЕ КООРДИНАТЫ (Pixel 7 Pro) ===
const COORDS = {
    // Боковые иконки переключения (справа)
    tabBombs: { x: 1291, y: 2595 },       // Иконка бомбы (над мороженым)
    tabItems: { x: 1291, y: 2792 },       // Иконка мороженого (инвентарь)

    // Режим Фарма (2-й ряд бомб)
    bombOfPlenty: { x: 497, y: 2502 },    // Бомба изобилия (3-я во 2-м ряду)
    transmuterBomb: { x: 1106, y: 2514 }, // Трансмутационная бомба (7-я во 2-м ряду)

    // Режим Челленджа
    gemBomb: { x: 193, y: 2333 },         // Gem Bomb (1-я в 1-м ряду)
    cherryBomb: { x: 345, y: 2333 },      // Cherry Bomb (2-я в 1-м ряду)
    batteryBomb: { x: 497, y: 2333 },     // Battery Bomb (3-я в 1-м ряду)
    d20Bomb: { x: 649, y: 2333 },         // D20 Bomb (4-я в 1-м ряду)
    infinityBomb: { x: 954, y: 2505 },    // Infinity Bomb (6-я во 2-м ряду)

    // Инвентарь
    chargeMagnet: { x: 800, y: 2365 },    // Charge Magnet (ваши точные координаты)

    // Общая кнопка действия (Fire / Use)
    actionButton: { x: 1035, y: 2802 }
};

const CLICK_DELAY = 110;
const FLOOR_RESPAWN_DELAY = 400;

let isPaused = false;
let currentMode = "FARM"; // "FARM" или "CHALLENGE"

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

// Перетаскиваемое плавающее меню управления
let window = floaty.window(
    <vertical bg="#CC1E1E1E" padding="6dp">
        <text id="dragHandle" text="⠿ Перетащить" textSize="10sp" textColor="#BDBDBD" gravity="center" w="95dp" h="22dp" marginBottom="4dp"/>
        <button id="btnToggle" text="⏸ Пауза" textSize="11sp" textColor="#FFFFFF" bg="#2E7D32" w="95dp" h="34dp" marginBottom="4dp"/>
        <button id="btnMode" text="💣 Фарм" textSize="11sp" textColor="#FFFFFF" bg="#1565C0" w="95dp" h="34dp" marginBottom="4dp"/>
        <button id="btnExit" text="✖ Выход" textSize="11sp" textColor="#FFFFFF" bg="#C62828" w="95dp" h="34dp"/>
    </vertical>
);

window.setPosition(20, 420);

// Логика перетаскивания окна за верхнюю панель
let x = 0, y = 0;
let windowX = 0, windowY = 0;

window.dragHandle.setOnTouchListener(function(view, event) {
    switch (event.getAction()) {
        case event.ACTION_DOWN:
            x = event.getRawX();
            y = event.getRawY();
            windowX = window.getX();
            windowY = window.getY();
            return true;
        case event.ACTION_MOVE:
            window.setPosition(
                windowX + (event.getRawX() - x),
                windowY + (event.getRawY() - y)
            );
            return true;
    }
    return true;
});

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
    ui.run(() => {
        if (currentMode === "FARM") {
            window.btnMode.setText("💣 Фарм");
            window.btnMode.setBackgroundColor(colors.parseColor("#1565C0"));
            toast("Режим: Фарм (BoP + Transmuter)");
        } else {
            window.btnMode.setText("🍒 Челлендж");
            window.btnMode.setBackgroundColor(colors.parseColor("#6A1B9A"));
            toast("Режим: Челлендж");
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

function fireBomb(bombCoord, times) {
    if (isPaused || currentMode !== "CHALLENGE") return;
    safeClick(bombCoord);
    sleep(CLICK_DELAY + random(0, 20));
    for (let i = 0; i < times; i++) {
        if (isPaused || currentMode !== "CHALLENGE") return;
        safeClick(COORDS.actionButton);
        sleep(CLICK_DELAY + random(0, 20));
    }
}

function dropGemAndInfinity() {
    fireBomb(COORDS.gemBomb, SHOTS_PER_BOMB);
    if (isPaused || currentMode !== "CHALLENGE") return;
    fireBomb(COORDS.infinityBomb, SHOTS_PER_BOMB);
}

function useMagnetAndReturn() {
    if (isPaused || currentMode !== "CHALLENGE") return;
    // Нажимаем на мороженое (открываем инвентарь)
    safeClick(COORDS.tabItems);
    sleep(250);
    if (isPaused || currentMode !== "CHALLENGE") return;

    // Выбираем Charge Magnet и нажимаем Use
    safeClick(COORDS.chargeMagnet);
    sleep(150);
    for (let i = 0; i < MAGNET_CLICKS; i++) {
        if (isPaused || currentMode !== "CHALLENGE") return;
        safeClick(COORDS.actionButton);
        sleep(130);
    }

    // Возвращаемся во вкладку бомб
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
            // 1. Выкидываем Gem и Infinity в начале цикла
            dropGemAndInfinity();
            if (isPaused || currentMode !== "CHALLENGE") continue;

            // 2. Повторяем 5 раз: Cherry -> Battery -> D20
            for (let r = 0; r < COMBO_REPEATS; r++) {
                if (isPaused || currentMode !== "CHALLENGE") break;
                fireBomb(COORDS.cherryBomb, SHOTS_PER_BOMB);
                fireBomb(COORDS.batteryBomb, SHOTS_PER_BOMB);
                fireBomb(COORDS.d20Bomb, SHOTS_PER_BOMB);
            }
            if (isPaused || currentMode !== "CHALLENGE") continue;

            // 3. Ещё раз выкидываем накопившиеся Gem и Infinity перед походом в инвентарь
            dropGemAndInfinity();
            if (isPaused || currentMode !== "CHALLENGE") continue;

            // 4. Заходим в мороженое, используем Charge Magnet и возвращаемся в бомбы
            useMagnetAndReturn();

            sleep(200 + random(0, 50));
        }
    }
});

setInterval(() => {}, 1000);
