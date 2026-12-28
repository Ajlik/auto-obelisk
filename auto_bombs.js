auto.waitFor();

// Координаты (под ваш экран)
const COORDS = {
    transmuterBomb: { x: 1106, y: 2514 },
    bombOfPlenty: { x: 497, y: 2502 },
    fireButton: { x: 1035, y: 2802 }
};

const CLICK_DELAY = 100;
const FLOOR_RESPAWN_DELAY = 400;

let isPaused = false;
let savedBrightness = device.getBrightness();
let savedBrightnessMode = device.getBrightnessMode();

// Функции управления яркостью (защита OLED на Pixel 7 Pro)
function dimScreen() {
    device.keepScreenOn();
    device.setBrightnessMode(0); // Выключаем автояркость
    device.setBrightness(1);     // Ставим минимум (1 из 255)
}

function restoreScreen() {
    device.cancelKeepingAwake();
    device.setBrightness(savedBrightness);
    device.setBrightnessMode(savedBrightnessMode);
}

// Включаем затемнение при старте
dimScreen();

// Создаем плавающую панель управления
let window = floaty.window(
    <vertical bg="#CC1E1E1E" padding="6dp">
        <button id="btnToggle" text="⏸ Пауза" textSize="12sp" textColor="#FFFFFF" bg="#2E7D32" w="85dp" h="36dp" marginBottom="4dp"/>
        <button id="btnExit" text="✖ Выход" textSize="12sp" textColor="#FFFFFF" bg="#C62828" w="85dp" h="36dp"/>
    </vertical>
);

// Размещаем меню слева сверху, чтобы не перекрывать кнопки игры (под полоской XP)
window.setPosition(20, 420);

// Кнопка Пауза / Старт
window.btnToggle.click(() => {
    isPaused = !isPaused;
    ui.run(() => {
        if (isPaused) {
            window.btnToggle.setText("▶ Старт");
            window.btnToggle.setBackgroundColor(colors.parseColor("#EF6C00"));
            restoreScreen(); // Возвращаем яркость на паузе
            toast("Пауза");
        } else {
            window.btnToggle.setText("⏸ Пауза");
            window.btnToggle.setBackgroundColor(colors.parseColor("#2E7D32"));
            dimScreen(); // Снова затемняем при запуске
            toast("Продолжаем фарм");
        }
    });
});

// Кнопка Выход
window.btnExit.click(() => {
    restoreScreen();
    window.close();
    toast("Скрипт закрыт");
    exit();
});

// Дополнительно оставляем экстренный выход по клавише "Громкость вниз"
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

// Основной цикл в отдельном потоке, чтобы кнопки меню нажимались без задержек
threads.start(function() {
    while (true) {
        if (isPaused) {
            sleep(200);
            continue;
        }

        safeClick(COORDS.transmuterBomb);
        sleep(CLICK_DELAY + random(0, 20));
        if (isPaused) continue;
        safeClick(COORDS.fireButton);
        
        sleep(CLICK_DELAY + random(0, 20));
        if (isPaused) continue;

        safeClick(COORDS.bombOfPlenty);
        sleep(CLICK_DELAY + random(0, 20));
        if (isPaused) continue;
        safeClick(COORDS.fireButton);

        sleep(FLOOR_RESPAWN_DELAY + random(0, 40));
    }
});

// Удерживаем скрипт активным для работы плавающего окна
setInterval(() => {}, 1000);
