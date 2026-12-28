// Меню настроек с хлебными крошками, поиском, профилями, калибровкой и отладкой (Menus)

const C = require("./constants.js");
const state = require("./state.js");
const StorageMod = require("./storage.js");
const Storage = StorageMod.Storage;
const config = StorageMod.config;
const lifetimeStats = StorageMod.lifetimeStats;
const formatDuration = require("./utils.js").formatDuration;
const DebugOverlay = require("./debug.js");
const Hud = require("./hud.js");
const Runners = require("./runners.js");
const Engine = require("./engine.js");
const Device = require("./device.js");
const Calibration = require("./calibration.js");

const Menus = (function() {
    let ownerMenuEntry = null;

    const modeLabel = (m) => ({ FARM: "💣 Фарм", CHARGE: "⚡ Зарядка", AUTO: "🔄 Авто-цикл", EVENT: "🎄 Ивент", HOLD: "✋ Удержание" }[m] || m);
    const cherryLabel = (t) => ({ GEM: "💎 Gem", D20: "🎲 D20", BATTERY: "🔋 Battery" }[t || config.cherryTarget]);
    const holdTargetLabel = () => ({ MINE: "⛏ Центр шахты", FIRE: "🔥 Кнопка огня", CUSTOM: "📍 " + config.holdCustomX + ", " + config.holdCustomY }[config.holdTarget] || "⛏ Центр шахты");
    const sleepActionLabel = () => {
        if (config.sleepAction === "EXIT") return "✖ Закрыть скрипт";
        if (config.sleepAction === "PROFILE") {
            let p = Storage.findProfile(config.sleepTargetProfileId);
            return "🔄 Профиль: " + (p ? p.name : "не выбран!");
        }
        return "⏸ Поставить на паузу";
    };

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

    function openChargeConstructor(bc) {
        while (true) {
            let c = dialogs.select(bc + " › Конструктор бомб", [
                "💎 Gem в начале цикла: " + (config.chargeStartGem ? "ВКЛ" : "ВЫКЛ"),
                "♾ Infinity в начале цикла: " + (config.chargeStartInfinity ? "ВКЛ" : "ВЫКЛ"),
                "🎲 D20 внутри комбо: " + (config.chargeUseD20 ? "ВКЛ" : "ВЫКЛ"),
                "💎 Gem в конце цикла: " + (config.chargeEndGem ? "ВКЛ" : "ВЫКЛ"),
                "♾ Infinity в конце цикла: " + (config.chargeEndInfinity ? "ВКЛ" : "ВЫКЛ"),
                "🧲 Кликов по магниту: " + config.magnetClicks + (config.magnetClicks === 0 ? " (пропуск)" : " шт."),
                "🔥 Зажимать Огонь при сбросе: " + (config.chargeFireHoldEnabled ? ("ВКЛ (" + config.chargeFireHoldMs + "мс)") : "ВЫКЛ (тапы)"),
                "⬅ Назад"
            ]);
            if (c === -1 || c === 7) break;
            if (c === 0) toggleKey("chargeStartGem");
            else if (c === 1) toggleKey("chargeStartInfinity");
            else if (c === 2) toggleKey("chargeUseD20");
            else if (c === 3) toggleKey("chargeEndGem");
            else if (c === 4) toggleKey("chargeEndInfinity");
            else if (c === 5) promptInt(bc, "Кликов по Charge Magnet (0 = пропускать)", "magnetClicks", 0);
            else if (c === 6) {
                toggleKey("chargeFireHoldEnabled");
                if (config.chargeFireHoldEnabled) promptInt(bc, "Длительность зажатия Огня (мс, 100–5000)", "chargeFireHoldMs", 100, 5000);
            }
        }
    }

    const ALL_SETTINGS = [
        { cat: "FARM", kw: "нажатие тап press скорость фарм ускорить", label: () => "⚡ Нажатие в Фарме: " + (config.farmTapHoldMs > 0 ? config.farmTapHoldMs + " мс (press)" : "Обычный click()"),
          action: (bc) => promptInt(bc, "Длительность нажатия в Фарме (мс, 20–40 = быстро, 0 = click)", "farmTapHoldMs", 0, 150) },
        { cat: "FARM", kw: "задержка переключение трансмут изобилие бомб", label: () => "⚡ Пауза между бомбами: " + config.farmSwitchDelayMs + " мс",
          action: (bc) => promptInt(bc, "Задержка между Transmuter и Plenty (мс, 0–200)", "farmSwitchDelayMs", 0, 200) },
        { cat: "FARM", kw: "пауза этажа возрождение", label: () => "⏱ Пауза этажа: " + config.floorRespawnDelay + " мс",
          action: (bc) => promptInt(bc, "Пауза этажа (мс, от 0)", "floorRespawnDelay", 0) },
        { cat: "FARM", kw: "кирка добивать руду", label: () => "⛏ Добивать руду киркой: " + (config.farmFinishOresEnabled ? "ВКЛ" : "ВЫКЛ"),
          action: () => toggleKey("farmFinishOresEnabled") },
        { cat: "FARM", kw: "способ добивания удержание удары кирка", label: () => "✋ Способ добивания: " + (config.farmFinishMode === "HOLD" ? "Удержание (" + config.farmFinishHoldMs + " мс)" : "Удары (" + config.farmFinishFixedTaps + "×" + config.farmFinishTapDelayMs + " мс)"),
          action: (bc) => {
              let sub = dialogs.select(bc + " › Добивание киркой", [
                  "✋ Способ: " + (config.farmFinishMode === "HOLD" ? "Удержание (быстро)" : "Серия ударов"),
                  "⏳ Длительность удержания кирки: " + config.farmFinishHoldMs + " мс",
                  "🔨 Число ударов (если серия): " + config.farmFinishFixedTaps + " шт.",
                  "⚡ Пауза между ударами (если серия): " + config.farmFinishTapDelayMs + " мс",
                  "⬅ Назад"
              ]);
              if (sub === 0) { config.farmFinishMode = (config.farmFinishMode === "HOLD") ? "TAPS" : "HOLD"; Storage.syncActiveConfig(); }
              else if (sub === 1) promptInt(bc, "Удержание кирки (мс, 50–1500)", "farmFinishHoldMs", 50, 1500);
              else if (sub === 2) promptInt(bc, "Сколько ударов делать (1–30)", "farmFinishFixedTaps", 1, 30);
              else if (sub === 3) promptInt(bc, "Пауза между ударами (мс, 0–300)", "farmFinishTapDelayMs", 0, 300);
          } },

        { cat: "CHARGE", kw: "черри цель battery gem d20", label: () => "🍒 Цель Cherry Bomb: " + cherryLabel(),
          action: (bc) => {
              let t = ["BATTERY", "GEM", "D20"], tc = dialogs.select(bc + " › Цель Cherry", ["🔋 Battery (кап бомб)", "💎 Gem (гемы)", "🎲 D20"]);
              if (tc >= 0) { config.cherryTarget = t[tc]; Storage.syncActiveConfig(); }
          } },
        { cat: "CHARGE", kw: "комбо повторов связка", label: () => "🔁 Повторов комбо: " + config.comboRepeats + " раз",
          action: (bc) => promptInt(bc, "Повторов Cherry → Цель → D20", "comboRepeats", 1) },
        { cat: "CHARGE", kw: "конструктор состав бомб gem infinity d20 магнит зажатие огонь", label: () => "🧩 Конструктор бомб и магнита (Magnet: " + config.magnetClicks + ")",
          action: (bc) => openChargeConstructor(bc) },
        { cat: "CHARGE", kw: "выстрелов задержка кликов темп", label: () => "🎯 Выстрелов: " + config.shotsPerBomb + " | Задержка: " + config.clickDelay + " мс",
          action: (bc) => {
              let sub = dialogs.select(bc + " › Темп Зарядки", [
                  "🎯 Выстрелов на бомбу: " + config.shotsPerBomb + " шт.",
                  "⚡ Задержка между кликами: " + config.clickDelay + " мс",
                  "⬅ Назад"
              ]);
              if (sub === 0) promptInt(bc, "Выстрелов на бомбу", "shotsPerBomb", 1);
              else if (sub === 1) promptInt(bc, "Задержка кликов (мс)", "clickDelay", 20);
          } },
        { cat: "CHARGE", kw: "авто цикл минут фарма сброс", label: () => "⏳ Авто-цикл: " + config.autoFarmMinutes + " мин Фарма → " + config.autoChargeCycles + " Зарядк.",
          action: (bc) => {
              if (promptInt(bc, "Минут Фарма до сброса", "autoFarmMinutes", 1)) {
                  promptInt(bc, "Циклов Зарядки за сброс", "autoChargeCycles", 1);
              }
          } },

        { cat: "HOLD", kw: "удержание цель шахта кирка огонь своя точка престиж dwarf", label: () => "🎯 Цель удержания: " + holdTargetLabel(),
          action: (bc) => {
              let targets = ["MINE", "FIRE", "CUSTOM"];
              let tc = dialogs.select(bc + " › Цель удержания", ["⛏ Центр шахты (копание / Auto-Prestige)", "🔥 Кнопка огня", "📍 Своя точка (X, Y)"]);
              if (tc >= 0) {
                  config.holdTarget = targets[tc];
                  Storage.syncActiveConfig();
                  if (config.holdTarget === "CUSTOM") {
                      if (promptInt(bc, "Координата X (0–" + C.SCREEN_W + ")", "holdCustomX", 0, C.SCREEN_W)) {
                          promptInt(bc, "Координата Y (0–" + C.SCREEN_H + ")", "holdCustomY", 0, C.SCREEN_H);
                      }
                  }
                  Hud.updateTelemetry();
              }
          } },
        { cat: "HOLD", kw: "удержание способ зажатие серия клики", label: () => "👆 Способ: " + (config.holdMethod === "HOLD" ? "Зажатие (press)" : "Серия нажатий"),
          action: () => { config.holdMethod = (config.holdMethod === "HOLD") ? "TAPS" : "HOLD"; Storage.syncActiveConfig(); Hud.updateTelemetry(); } },
        { cat: "HOLD", kw: "удержание длительность мс", label: () => "⏳ Длительность зажатия: " + config.holdDurationMs + " мс",
          action: (bc) => promptInt(bc, "Сколько держать палец (мс, 100–10000)", "holdDurationMs", 100, 10000) },
        { cat: "HOLD", kw: "удержание пауза интервал между", label: () => "⏱ Пауза между зажатиями/кликами: " + config.holdGapMs + " мс",
          action: (bc) => promptInt(bc, "Пауза между повторами (мс, 0–3000)", "holdGapMs", 0, 3000) },

        { cat: "EVENT", kw: "ивент руды собирать", label: () => "⛏ Собирать руды на поле: " + (config.eventCollectOres ? "ВКЛ" : "ВЫКЛ"),
          action: () => toggleKey("eventCollectOres") },
        { cat: "EVENT", kw: "ивент способ свайп тап", label: () => "👆 Способ добычи: " + (config.eventOreSwipeMode ? "Свайп" : "Умный тап (CV)"),
          action: () => toggleKey("eventOreSwipeMode") },
        { cat: "EVENT", kw: "ивент удержание зажатие руда", label: () => "✋ Удержание на руде: " + config.eventOreHoldMs + " мс",
          action: (bc) => promptInt(bc, "Длительность нажатия на руду Ивента (мс, 40–300)", "eventOreHoldMs", 40, 300) },
        { cat: "EVENT", kw: "ивент seasonal сворачивать", label: () => "📌 Сворачивать Seasonal: " + (config.eventAutoCollapseSeasonal ? "ВКЛ" : "ВЫКЛ"),
          action: () => toggleKey("eventAutoCollapseSeasonal") },
        { cat: "EVENT", kw: "ивент гибрид бомбы минут", label: () => "💣 Гибрид с бомбами: " + (config.eventHybridBombMinutes > 0 ? config.eventHybridBombMinutes + " мин" : "ВЫКЛ (24/7)"),
          action: (bc) => { if (promptInt(bc, "Выходить на бомбы раз в (мин, 0 = выкл)", "eventHybridBombMinutes", 0)) state.eventElapsedMs = 0; } },
        { cat: "EVENT", kw: "ивент задержка пауза поля", label: () => "⏱ Пауза скана поля: " + config.eventLoopDelayMs + " мс",
          action: (bc) => promptInt(bc, "Пауза цикла Ивента (мс, от 100)", "eventLoopDelayMs", 100) },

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
        { cat: "SMART", kw: "жуки buy checked гемы покупка попытки", label: () => "💎 Buy Checked: " + (config.lootbugBuyChecked ? "ВКЛ (" + config.lootbugBuyRetries + " поп.)" : "ВЫКЛ"),
          action: (bc) => {
              let sub = dialogs.select(bc + " › Покупка у жука", [
                  "Нажимать Buy Checked: " + (config.lootbugBuyChecked ? "ВКЛ" : "ВЫКЛ"),
                  "Попыток при перекрытии: " + config.lootbugBuyRetries,
                  "⬅ Назад"
              ]);
              if (sub === 0) toggleKey("lootbugBuyChecked");
              else if (sub === 1) promptInt(bc, "Попыток нажатия Buy Checked (1–5)", "lootbugBuyRetries", 1, 5);
          } },

        { cat: "SCREEN", kw: "вид интерфейс панель боковая верхняя вырез", label: () => "🪟 Вид панели: " + (state.hudStyle === "SIDE" ? "Боковая плитка" : "Верхняя с вырезом"),
          action: () => Hud.setHudStyle(state.hudStyle === "SIDE" ? "TOP" : "SIDE") },
        { cat: "SCREEN", kw: "треугольный разброс антидетект живой клик нажатие", label: () => "🎲 Живой разброс: " + (config.humanizeEnabled ? "ВКЛ (±" + config.humanizeVariancePct + "%, " + config.tapHoldMs + "мс)" : "ВЫКЛ"),
          action: (bc) => {
              let sub = dialogs.select(bc + " › Живой разброс кликов", [
                  "Треугольный разброс: " + (config.humanizeEnabled ? "ВКЛ" : "ВЫКЛ"),
                  "Разброс времени (±%): " + config.humanizeVariancePct + "%",
                  "Базовое удержание (обычн. клики, 0=click): " + config.tapHoldMs + " мс",
                  "Разброс координат (±px): " + config.tapJitterPx + " px",
                  "⬅ Назад"
              ]);
              if (sub === 0) toggleKey("humanizeEnabled");
              else if (sub === 1) promptInt(bc, "Разброс времени (%, 0–60)", "humanizeVariancePct", 0, 60);
              else if (sub === 2) promptInt(bc, "Длительность обычного нажатия (мс, 0 = click)", "tapHoldMs", 0, 200);
              else if (sub === 3) promptInt(bc, "Разброс координат (px, 0–12)", "tapJitterPx", 0, 12);
          } },
        { cat: "SCREEN", kw: "шторка олед затемнение oled", label: () => "🌑 OLED-шторка: " + (config.oledCurtainEnabled ? "ВКЛ (" + config.oledCurtainOpacity + "%)" : "ВЫКЛ"),
          action: () => { toggleKey("oledCurtainEnabled"); Hud.updateCurtainBtn(); } },
        { cat: "SCREEN", kw: "плотность прозрачность шторки", label: () => "🌗 Плотность шторки: " + config.oledCurtainOpacity + "%",
          action: (bc) => {
              let ops = [85, 92, 95, 98, 100], oc = dialogs.select(bc + " › Плотность шторки", ["85%", "92%", "95%", "98%", "100% (полностью чёрный)"]);
              if (oc >= 0) { config.oledCurtainOpacity = ops[oc]; Storage.syncActiveConfig(); }
          } },
        { cat: "SCREEN", kw: "приглушать панель прозрачность старт выгорание", label: () => "🌫 Приглушать панель при работе: " + (config.hudDimEnabled ? "ВКЛ (" + config.hudDimOpacity + "%)" : "ВЫКЛ"),
          action: (bc) => {
              let sub = dialogs.select(bc + " › Затемнение панели", [
                  "Приглушать при старте: " + (config.hudDimEnabled ? "ВКЛ" : "ВЫКЛ"),
                  "Видимость в работе: " + config.hudDimOpacity + "%",
                  "⬅ Назад"
              ]);
              if (sub === 0) toggleKey("hudDimEnabled");
              else if (sub === 1) {
                  let vals = [15, 25, 30, 40, 60];
                  let vc = dialogs.select(bc + " › Видимость панели", ["15% (едва заметна)", "25%", "30%", "40%", "60%"]);
                  if (vc >= 0) { config.hudDimOpacity = vals[vc]; Storage.syncActiveConfig(); }
              }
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
        { cat: "SCREEN", kw: "сон таймер sleep выключение профиль действие", label: () => "🌙 Таймер сна: " + (config.sleepTimerMinutes > 0 ? config.sleepTimerMinutes + " мин → " + sleepActionLabel() : "ВЫКЛ"),
          action: (bc) => {
              let sub = dialogs.select(bc + " › Таймер сна", [
                  "⏱ Время (мин, 0 = выкл): " + config.sleepTimerMinutes,
                  "🎯 Действие: " + sleepActionLabel(),
                  "⬅ Назад"
              ]);
              if (sub === 0) {
                  if (promptInt(bc, "Минут до срабатывания (0 = выкл)", "sleepTimerMinutes", 0)) state.sleepElapsedMs = 0;
              } else if (sub === 1) {
                  let ac = dialogs.select(bc + " › Действие по таймеру", [
                      "⏸ Поставить на паузу",
                      "✖ Закрыть скрипт",
                      "🔄 Переключить профиль..."
                  ]);
                  if (ac === 0) { config.sleepAction = "PAUSE"; Storage.syncActiveConfig(); }
                  else if (ac === 1) { config.sleepAction = "EXIT"; Storage.syncActiveConfig(); }
                  else if (ac === 2) {
                      let list = Storage.getProfiles(), names = [];
                      for (let i = 0; i < list.length; i++) names.push(list[i].name);
                      let pc = dialogs.select(bc + " › Профиль после таймера", names);
                      if (pc >= 0) {
                          config.sleepAction = "PROFILE";
                          config.sleepTargetProfileId = list[pc].id;
                          Storage.syncActiveConfig();
                      }
                  }
                  Hud.updateTelemetry();
              }
          } },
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

    function openDeviceMenu() {
        let bc = "⚙ Настройки › 📱 Устройство и калибровка";
        while (true) {
            let info = Device.getDeviceLabel() + " | " + Device.getWidth() + "×" + Device.getHeight() +
                " | Калибровок: " + Device.getCalibratedCount();
            let c = dialogs.select(bc + "\n" + info, [
                "🎯 Быстрая калибровка (8 основных точек)",
                "🛠 Полная калибровка (19 точек)",
                "📍 Точечная калибровка (выбрать 1 кнопку)",
                "📋 Показать текущие координаты",
                "♻ Сбросить калибровку к авторасчёту",
                "⬅ Назад в «Настройки»"
            ]);
            if (c === -1 || c === 5) break;
            if (c === 0) {
                Calibration.startQuick();
                return;
            } else if (c === 1) {
                Calibration.startFull();
                return;
            } else if (c === 2) {
                let keys = Calibration.getAllKeys();
                let labels = [];
                for (let i = 0; i < keys.length; i++) {
                    let k = keys[i];
                    let p = Device.getCoord(k);
                    labels.push((Device.isPointCalibrated(k) ? "★ " : "") + Calibration.getLabel(k) + " (" + p.x + ", " + p.y + ")");
                }
                let kc = dialogs.select(bc + " › Выберите точку", labels);
                if (kc >= 0) {
                    Calibration.startSingle(keys[kc]);
                    return;
                }
            } else if (c === 3) {
                let keys = Calibration.getAllKeys();
                let lines = [
                    "📱 " + Device.getDeviceLabel(),
                    "🗂 " + Device.getPresetName(),
                    "📐 Масштаб: " + Device.getScale().toFixed(3),
                    ""
                ];
                for (let i = 0; i < keys.length; i++) {
                    let k = keys[i];
                    let p = Device.getCoord(k);
                    lines.push(k + ": " + p.x + ", " + p.y + (Device.isPointCalibrated(k) ? " [своя]" : " [авто]"));
                }
                dialogs.alert(bc + " › Координаты", lines.join("\n"));
            } else if (c === 4 && dialogs.confirm(bc, "Сбросить все ручные точки на этом устройстве?")) {
                Device.resetCalibration();
                toast("Калибровка сброшена к авторасчёту");
            }
        }
    }

    function openDebugMenu() {
        let bc = "⚙ Настройки › 🧪 Отладка и тест зон";
        while (true) {
            let c = dialogs.select(bc, [
                "👁 Визуальный слой зон и кликов: " + (state.debugOverlayEnabled ? "ВКЛ" : "ВЫКЛ"),
                "🚫 Тест без реальных кликов (Dry Run): " + (state.debugDryRun ? "ВКЛ" : "ВЫКЛ"),
                "📷 Разовая проверка экрана (снимок + отчёт)",
                "⬅ Назад в «Настройки»"
            ]);
            if (c === -1 || c === 3) break;
            if (c === 0) {
                state.debugOverlayEnabled = !state.debugOverlayEnabled;
                if (!state.debugOverlayEnabled) state.debugDryRun = false;
                DebugOverlay.sync();
                Hud.updateTelemetry();
            } else if (c === 1) {
                state.debugDryRun = !state.debugDryRun;
                if (state.debugDryRun && !state.debugOverlayEnabled) {
                    state.debugOverlayEnabled = true;
                    DebugOverlay.sync();
                }
                Hud.updateTelemetry();
            } else if (c === 2) {
                let rep = Runners.runOneShotDiagnostic();
                dialogs.alert(bc + " › Результат снимка", rep);
            }
        }
    }

    function statsReport() {
        let s = state.stats, l = lifetimeStats;
        let rateBlock = "";
        if (s.activeMs >= 5000) {
            let h = s.activeMs / 3600000;
            let r = (n) => Math.round(n / h);
            rateBlock = "\n\n--- Скорость (в час) ---\n💣" + r(s.farmThrows) + "/ч (⛏" + r(s.farmFinished) + "/ч) ⚡" + r(s.chargeCycles) + "/ч" +
                "\n🎄" + r(s.eventOres) + "/ч | ✋" + r(s.holdCycles) + "/ч | 🪲" + r(s.lootbugs) + "/ч 🎁" + r(s.freebies) + "/ч";
        }
        return "📌 Профиль: " + Storage.getActiveProfile().name +
            "\n\n--- Текущая сессия ---\n⏱ " + formatDuration(s.activeMs / 1000) +
            " | 💣" + s.farmThrows + " (⛏" + s.farmFinished + ") ⚡" + s.chargeCycles +
            "\n🎄" + s.eventOres + " | ✋" + s.holdCycles + " | 🪲" + s.lootbugs + " 🎁" + s.freebies +
            rateBlock +
            "\n\n--- За всё время ---\n⏱ " + formatDuration(l.totalMs / 1000) +
            " | 💣" + l.farmThrows + " (⛏" + l.farmFinished + ") ⚡" + l.chargeCycles +
            "\n🎄" + l.eventOres + " | ✋" + l.holdCycles + " | 🪲" + l.lootbugs + " 🎁" + l.freebies;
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
                let modes = ["FARM", "CHARGE", "AUTO", "EVENT", "HOLD"];
                let mc = dialogs.select(bc + " › Стартовый режим", ["💣 Фарм", "⚡ Зарядка", "🔄 Авто-цикл", "🎄 Ивент", "✋ Удержание"]);
                if (mc >= 0) {
                    prof.mode = modes[mc];
                    Storage.saveProfiles();
                    if (prof.id === Storage.getActiveId()) Engine.switchMode(prof.mode, true);
                }
            } else if (c === 2) {
                if (prof.id !== Storage.getActiveId()) activateProfile(prof);
                openRootBody();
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
                        settings: Storage.cloneSettings(prof.settings)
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

    function openProfilesBody(fromSettings) {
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
                    let np = { id: "prof_" + Date.now(), name: n.trim(), mode: state.currentMode, settings: Storage.cloneSettings(config) };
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
                "📈 Показать сводку (Сессия + Темп + Всего)",
                "🔄 Сбросить статистику сессии",
                "🗑 Сбросить общую статистику",
                "📍 Вернуть все позиции панелей по умолчанию",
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
                Hud.updateTelemetry();
                toast("Очищено");
            } else if (s === 3) {
                Storage.resetAllHudPos();
                Hud.applyLayout();
                toast("Позиции панелей сброшены");
            } else if (s === 4 && dialogs.confirm(bc, "Сбросить настройки профиля по умолчанию?")) {
                Storage.resetActiveConfig();
                Hud.updateCurtainBtn();
                Hud.updateTelemetry();
                toast("Сброшено");
            }
        }
    }

    function openRootBody() {
        const rootBc = "⚙ Настройки (" + C.APP_VERSION + ")";
        while (true) {
            let items = [
                "🔍 Быстрый поиск настройки...",
                "🎛 Профили (сейчас: " + Storage.getActiveProfile().name + ")",
                "💣 Фарм (скорость и кирка)",
                "⚡ Зарядка и Авто-цикл",
                "✋ Режим удержания (" + holdTargetLabel() + ")",
                "🎄 Ивент (руды)",
                "🎁 Freebies и Жуки",
                "🛡 Экран, OLED, Разброс и Сон",
                "📱 Устройство и калибровка (" + Device.getCalibratedCount() + ")",
                "🧪 Отладка и тест зон" + (state.debugOverlayEnabled ? " [ВКЛ]" : ""),
                "📊 Статистика и Сброс"
            ];
            let ownerIdx = -1;
            if (ownerMenuEntry && typeof ownerMenuEntry.open === "function") {
                ownerIdx = items.length;
                items.push(ownerMenuEntry.title || "⭐ Эксклюзив");
            }
            let closeIdx = items.length;
            items.push("✅ Закрыть");

            let c = dialogs.select(rootBc, items);
            if (c === -1 || c === closeIdx) break;
            if (c === 0) openSearch();
            else if (c === 1) openProfilesBody(true);
            else if (c === 2) openCategory("FARM", "⚙ Настройки › 💣 Фарм", "Настройки");
            else if (c === 3) openCategory("CHARGE", "⚙ Настройки › ⚡ Зарядка и Авто", "Настройки");
            else if (c === 4) openCategory("HOLD", "⚙ Настройки › ✋ Режим удержания", "Настройки");
            else if (c === 5) openCategory("EVENT", "⚙ Настройки › 🎄 Ивент", "Настройки");
            else if (c === 6) openCategory("SMART", "⚙ Настройки › 🎁 Freebies и Жуки", "Настройки");
            else if (c === 7) openCategory("SCREEN", "⚙ Настройки › 🛡 Экран, OLED и Разброс", "Настройки");
            else if (c === 8) openDeviceMenu();
            else if (c === 9) openDebugMenu();
            else if (c === 10) openStats();
            else if (ownerIdx >= 0 && c === ownerIdx) ownerMenuEntry.open();
        }
    }

    function withMenuLock(fn) {
        if (state.isMenuOpen) return;
        state.isMenuOpen = true;
        Engine.setPaused(true);
        threads.start(function() {
            try { fn(); }
            catch (e) { console.error(e); }
            finally { state.isMenuOpen = false; }
        });
    }

    return {
        setOwnerMenu: function(title, openFn) {
            ownerMenuEntry = (typeof openFn === "function") ? { title: title, open: openFn } : null;
        },
        openRoot: () => withMenuLock(openRootBody),
        openProfiles: () => withMenuLock(() => openProfilesBody(false)),
        openExitConfirm: () => withMenuLock(() => {
            if (state.stats.activeMs <= 5000 || dialogs.confirm("Итоги сессии — Выйти?", statsReport() + "\n\nЗакрыть?")) {
                Engine.exitApp();
            }
        }),
        statsReport: statsReport
    };
})();

module.exports = Menus;