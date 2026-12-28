auto.waitFor();

// === НАЧАЛЬНЫЕ НАСТРОЙКИ ===
let config = {
    comboRepeats: 5,        // Сколько раз повторять связку Cherry -> Battery -> D20
    magnetClicks: 3,        // Сколько раз кликать по Charge Magnet за один заход
    shotsPerBomb: 1,        // Выстрелов за выбор бомбы (1 для режима "Fire All")
    floorRespawnDelay: 400, // Ожидание восстановления этажа в режиме Фарма (мс)
    clickDelay: 110,        // Базовая пауза между кликами (мс)
    dimScreenEnabled: true  // Затемнять ли экран при запуске
};

// === ТОЧНЫЕ КООРДИНАТЫ (Pixel 7 Pro) ===
const COORDS = {
    // Боковые иконки переключения (справа)
    tabBombs: { x: 1291, y: 2595 },       // Иконка бомбы (над мороженым)
    tabItems: { x: 1291, y: 2792 },       // Иконка мороженого (инвентарь)

    // Переключатель режима стрельбы (Fire Slow / Fast / All)
    fireModeToggle: { x: 1074, y: 2670 }, // Ваши координаты с последнего скриншота

    // Режим Фарма (2-й ряд бомб)
    bombOfPlenty: { x: 497, y: 2502 },    // Бомба изобилия (3-я во 2-м ряду)
    transmuterBomb: { x: 1106, y: 2514 }, // Трансмутационная бомба (7-я во 2-м ряду)

    // Режим Зарядки (бывший Челлендж)
    gemBomb: { x: 193, y: 2333 },         // Gem Bomb (1-я в 1-м ряду)
    cherryBomb: { x: 345, y: 2333 },      // Cherry Bomb (2-я в 1-м ряду)
    batteryBomb: { x: 497, y: 2333 },     // Battery Bomb (3-я в 1-м ряду)
    d20Bomb: { x: 649, y: 2333 },         // D20 Bomb (4-я в 1-м ряду)
    infinityBomb: { x: 954, y: 2505 },    // Infinity Bomb (6-я во 2-м ряду)

    // Инвентарь
    chargeMagnet: { x: 800, y: 2365 },    // Charge Magnet

    // Общая кнопка действия (Fire / Use)
    actionButton: { x: 1035, y: 2802 }
};

let isPaused = true;
let currentMode = "FARM"; // "FARM" или "CHARGE"

let savedBrightness = device.getBrightness();
let savedBrightnessMode = device.getBrightnessMode();

function dimScreen() {
    device.keepScreenOn();
    if (config.dimScreenEnabled) {
        device.setBrightnessMode(0);
        device.setBrightness(1);
    }
}

function restoreScreen() {
    device.cancelKeepingAwake();
    device.setBrightness(savedBrightness);
    device.setBrightnessMode(savedBrightnessMode);
}

// Перетаскиваемое плавающее меню управления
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

toast("Меню готово (на паузе). Старт в режиме: Фарм (Fire Slow).");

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

// Перетаскивание меню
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
    setPauseState(!isPaused);
    toast(isPaused ? "Пауза" : "Запуск");
});

// Переключение режима скрипта + автоматическое переключение Fire Slow / Fire All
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
        if (currentMode === "CHARGE") {
            // Переключаем Fire Slow -> Fire Fast -> Fire All (2 клика)
            safeClick(COORDS.fireModeToggle);
            sleep(120);
            safeClick(COORDS.fireModeToggle);
            toast("Режим: Зарядка (Fire All)");
        } else {
            // Переключаем Fire All -> Fire Slow (1 клик)
            safeClick(COORDS.fireModeToggle);
            toast("Режим: Фарм (Fire Slow)");
        }
    });
});

// Окно быстрых настроек
window.btnSettings.click(() => {
    setPauseState(true);
    threads.start(function() {
        let options = [
            "🧲 Кликов по магниту: " + config.magnetClicks + " шт.",
            "🔄 Повторов Cherry+Bat+D20: " + config.comboRepeats + " раз",
            "⏱ Пауза этажа (Фарм): " + config.floorRespawnDelay + " мс",
            "⚡ Задержка кликов: " + config.clickDelay + " мс",
            "🔅 Затемнение экрана: " + (config.dimScreenEnabled ? "ВКЛ" : "ВЫКЛ")
        ];
        let choice = dialogs.select("Настройки скрипта (скрипт на паузе)", options);
        if (choice === 0) {
            let val = dialogs.rawInput("Сколько раз нажимать Charge Magnet за заход?", String(config.magnetClicks));
            if (val !== null && !isNaN(parseInt(val)) && parseInt(val) > 0) {
                config.magnetClicks = parseInt(val);
                toast("Кликов по магниту: " + config.magnetClicks);
            }
        } else if (choice === 1) {
            let val = dialogs.rawInput("Сколько раз повторять Cherry -> Battery -> D20?", String(config.comboRepeats));
            if (val !== null && !isNaN(parseInt(val)) && parseInt(val) > 0) {
                config.comboRepeats = parseInt(val);
                toast("Повторов связки: " + config.comboRepeats);
            }
        } else if (choice === 2) {
            let val = dialogs.rawInput("Ожидание восстановления этажа в мс (1000 = 1 сек):", String(config.floorRespawnDelay));
            if (val !== null && !isNaN(parseInt(val)) && parseInt(val) >= 0) {
                config.floorRespawnDelay = parseInt(val);
                toast("Пауза этажа: " + config.floorRespawnDelay + " мс");
            }
        } else if (choice === 3) {
            let val = dialogs.rawInput("Задержка между кликами в мс (по умолч. 110):", String(config.clickDelay));
            if (val !== null && !isNaN(parseInt(val)) && parseInt(val) >= 40) {
                config.clickDelay = parseInt(val);
                toast("Задержка кликов: " + config.clickDelay + " мс");
            }
        } else if (choice === 4) {
            config.dimScreenEnabled = !config.dimScreenEnabled;
            toast("Затемнение экрана: " + (config.dimScreenEnabled ? "ВКЛ" : "ВЫКЛ"));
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
    if (isPaused || currentMode !== "CHARGE") return;
    safeClick(bombCoord);
    sleep(config.clickDelay + random(0, 20));
    for (let i = 0; i < times; i++) {
        if (isPaused || currentMode !== "CHARGE") return;
        safeClick(COORDS.actionButton);
        sleep(config.clickDelay + random(0, 20));
    }
}

function dropGemAndInfinity() {
    fireBomb(COORDS.gemBomb, config.shotsPerBomb);
    if (isPaused || currentMode !== "CHARGE") return;
    fireBomb(COORDS.infinityBomb, config.shotsPerBomb);
}

function useMagnetAndReturn() {
    if (isPaused || currentMode !== "CHARGE") return;
    safeClick(COORDS.tabItems);
    sleep(250);
    if (isPaused || currentMode !== "CHARGE") return;

    safeClick(COORDS.chargeMagnet);
    sleep(150);
    for (let i = 0; i < config.magnetClicks; i++) {
        if (isPaused || currentMode !== "CHARGE") return;
        safeClick(COORDS.actionButton);
        sleep(130);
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
            sleep(config.clickDelay + random(0, 20));
            if (isPaused) continue;
            safeClick(COORDS.actionButton);

            sleep(config.clickDelay + random(0, 20));
            if (isPaused) continue;

            safeClick(COORDS.bombOfPlenty);
            sleep(config.clickDelay + random(0, 20));
            if (isPaused) continue;
            safeClick(COORDS.actionButton);

            sleep(config.floorRespawnDelay + random(0, 40));
        } else {
            // 1. Выкидываем Gem и Infinity в начале цикла
            dropGemAndInfinity();
            if (isPaused || currentMode !== "CHARGE") continue;

            // 2. Повторяем связку Cherry -> Battery -> D20
            for (let r = 0; r < config.comboRepeats; r++) {

if (isPaused || currentMode !== "CHARGE") break;
fireBomb(COORDS.cherryBomb, config.shotsPerBomb);
fireBomb(COORDS.batteryBomb, config.shotsPerBomb);
fireBomb(COORDS.d20Bomb, config.shotsPerBomb);
}
if (isPaused || currentMode !== "CHARGE") continue;
// 3. Ещё раз выкидываем накопившиеся Gem и Infinity перед походом в инвентарь
dropGemAndInfinity();
if (isPaused || currentMode !== "CHARGE") continue;
// 4. Заходим в мороженое, используем Charge Magnet 3 раза и возвращаемся в бомбы
useMagnetAndReturn();
sleep(200 + random(0, 50));
}
}
});
setInterval(() => {}, 1000);