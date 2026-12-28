auto.waitFor();

const COORDS = {
    transmuterBomb: { x: 1106, y: 2514 }, // Трансмутационная бомба
    bombOfPlenty: { x: 497, y: 2502 },    // Бомба изобилия
    fireButton: { x: 1035, y: 2802 }      // Красная кнопка Fire
};

// === НАСТРОЙКИ ===
const CLICK_DELAY = 100;          // Минимальная пауза между нажатиями (мс)
const FLOOR_RESPAWN_DELAY = 400; // Ожидание восстановления этажа (4000 мс = 4 секунды)

toast("Скрипт запущен! Громкость вниз — стоп.");

events.observeKey();
events.onKeyDown("volume_down", function(event) {
    toast("Скрипт остановлен");
    exit();
});

while (true) {
    // 1. Выбираем Трансмутационную бомбу и бросаем
    click(COORDS.transmuterBomb.x, COORDS.transmuterBomb.y);
    sleep(CLICK_DELAY);
    click(COORDS.fireButton.x, COORDS.fireButton.y);
    
    sleep(CLICK_DELAY);

    // 2. Переключаемся на Бомбу изобилия и бросаем
    click(COORDS.bombOfPlenty.x, COORDS.bombOfPlenty.y);
    sleep(CLICK_DELAY);
    click(COORDS.fireButton.x, COORDS.fireButton.y);

    // 3. Ждем, пока этаж восстановится
    sleep(FLOOR_RESPAWN_DELAY);
}
