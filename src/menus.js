// Тёмное карточное меню v3.1.1 (выбор бомб для Фарма + компактная высота + бэкап + Notices + Wiggle + Menus.ui)

const C = require("./constants.js");
const state = require("./state.js");
const StorageMod = require("./storage.js");
const Storage = StorageMod.Storage;
const config = StorageMod.config;
const lifetimeStats = StorageMod.lifetimeStats;
const utils = require("./utils.js");
const dp = utils.dp;
const formatDuration = utils.formatDuration;
const getBatteryInfo = utils.getBatteryInfo;
const setRoundedBg = utils.setRoundedBg;
const Backup = require("./backup.js");
const DebugOverlay = require("./debug.js");
const Hud = require("./hud.js");
const Runners = require("./runners.js");
const Engine = require("./engine.js");
const Device = require("./device.js");
const Calibration = require("./calibration.js");

const Menus = (function() {
    let ownerMenuEntry = null;
    let win = null;
    let navStack = [];
    let actionBusy = false;

    const LL = android.widget.LinearLayout;
    const TV = android.widget.TextView;
    const ViewCls = android.view.View;
    const LP = LL.LayoutParams;
    const Gravity = android.view.Gravity;
    const TruncateAt = android.text.TextUtils.TruncateAt;
    const Typeface = android.graphics.Typeface;

    const MODE_META = {
        FARM:   { label: "💣 Фарм",      color: "#60A5FA", bg: "#172554", stroke: "#2563EB" },
        CHARGE: { label: "⚡ Зарядка",   color: "#C4B5FD", bg: "#2E1065", stroke: "#7C3AED" },
        AUTO:   { label: "🔄 Авто-цикл", color: "#5EEAD4", bg: "#042F2E", stroke: "#0D9488" },
        EVENT:  { label: "🎄 Ивент",     color: "#F9A8D4", bg: "#500724", stroke: "#BE185D" },
        HOLD:   { label: "✋ Удержание", color: "#FDBA74", bg: "#431407", stroke: "#EA580C" }
    };

    const ALL_BOMBS_LIST = [
        { row: 1, key: "gemBomb",         label: "💎 Gem Bomb",         sub: "1-й ряд · 1-я" },
        { row: 1, key: "cherryBomb",      label: "🍒 Cherry Bomb",      sub: "1-й ряд · 2-я" },
        { row: 1, key: "batteryBomb",     label: "🔋 Battery Bomb",     sub: "1-й ряд · 3-я" },
        { row: 1, key: "d20Bomb",         label: "🎲 D20 Bomb",         sub: "1-й ряд · 4-я" },
        { row: 1, key: "veinmorpherBomb", label: "⛏ Veinmorpher Bomb", sub: "1-й ряд · 5-я" },
        { row: 2, key: "normalBomb",      label: "💣 Обычная бомба",    sub: "2-й ряд · 1-я" },
        { row: 2, key: "chainBomb",       label: "⛓ Chain Bomb",       sub: "2-й ряд · 2-я" },
        { row: 2, key: "bombOfPlenty",    label: "🎆 Bomb of Plenty",   sub: "2-й ряд · 3-я" },
        { row: 2, key: "expBomb",         label: "⭐ EXP Bomb",         sub: "2-й ряд · 4-я" },
        { row: 2, key: "megaBomb",        label: "💥 Mega Bomb",        sub: "2-й ряд · 5-я" },
        { row: 2, key: "infinityBomb",    label: "♾ Infinity Bomb",    sub: "2-й ряд · 6-я" },
        { row: 2, key: "transmuterBomb",  label: "🔮 Transmuter Bomb",  sub: "2-й ряд · 7-я" }
    ];

    const cherryLabel = (t) => ({ GEM: "Gem", D20: "D20", BATTERY: "Battery" }[t || config.cherryTarget] || "Battery");
    const holdTargetLabel = () => ({ MINE: "Центр шахты", FIRE: "Кнопка огня", CUSTOM: config.holdCustomX + ", " + config.holdCustomY }[config.holdTarget] || "Центр шахты");
    const sleepActionLabel = () => {
        if (config.sleepAction === "EXIT") return "Выход";
        if (config.sleepAction === "PROFILE") {
            let p = Storage.findProfile(config.sleepTargetProfileId);
            return p ? p.name : "не выбран";
        }
        return "Пауза";
    };

    function ensureWindow() {
        if (win) return;
        let cardW = Math.min(C.SCREEN_W - dp(24), dp(370));
        let topSafe = Math.max(dp(48), Math.round(C.SCREEN_H * 0.08));
        let botSafe = Math.max(dp(40), Math.round(C.SCREEN_H * 0.06));
        let maxCardH = Math.max(dp(240), C.SCREEN_H - topSafe - botSafe);
        let scrollH = Math.min(Math.round(C.SCREEN_H * 0.42), dp(320), Math.max(dp(160), maxCardH - dp(84)));
        let approxCardH = scrollH + dp(70);
        let posX = Math.max(0, Math.round((C.SCREEN_W - cardW) / 2));
        let posY = Math.max(topSafe, Math.round((C.SCREEN_H - approxCardH) / 2));

        win = floaty.rawWindow(
            <vertical id="mCard" w="*" padding="10dp">
                <horizontal w="*" gravity="center_vertical" marginBottom="4dp">
                    <button id="mBtnBack" text="‹" textSize="16sp" textColor="#E2E8F0" gravity="center" w="32dp" h="30dp" padding="0dp" marginRight="6dp"/>
                    <vertical layout_weight="1">
                        <text id="mTitle" text="Настройки" textSize="13sp" textColor="#F8FAFC" textStyle="bold" maxLines="1" ellipsize="end"/>
                        <text id="mCrumb" text="" textSize="9sp" textColor="#64748B" maxLines="1" ellipsize="end"/>
                    </vertical>
                    <button id="mBtnClose" text="✖" textSize="11sp" textColor="#FECACA" gravity="center" w="30dp" h="30dp" padding="0dp" marginLeft="6dp"/>
                </horizontal>
                <view w="*" h="1dp" bg="#1E293B" marginBottom="6dp"/>
                <scroll id="mScroll" w="*" h="280dp">
                    <vertical id="mList" w="*" paddingBottom="4dp"/>
                </scroll>
            </vertical>
        );

        win.setSize(cardW, -2);
        win.setPosition(posX, posY);
        win.setTouchable(true);

        ui.run(() => {
            try {
                let scrLp = win.mScroll.getLayoutParams();
                scrLp.height = scrollH;
                win.mScroll.setLayoutParams(scrLp);

                setRoundedBg(win.mCard, "#F20B1220", 15, "#38BDF8", 1.2);
                setRoundedBg(win.mBtnBack, "#1E293B", 8, "#334155");
                setRoundedBg(win.mBtnClose, "#7F1D1D", 8, "#B91C1C");
            } catch (e) {}
        });

        win.mBtnBack.click(() => {
            if (actionBusy) return;
            if (navStack.length > 1) {
                navStack.pop();
                renderTop();
            } else {
                closeMenu();
            }
        });

        win.mBtnClose.click(() => {
            if (actionBusy) return;
            closeMenu();
        });
    }

    function closeMenu() {
        navStack = [];
        actionBusy = false;
        if (win) {
            try { win.close(); } catch (e) {}
            win = null;
        }
        state.isMenuOpen = false;
    }

    function setCardVisible(show) {
        if (!win) return;
        win.setTouchable(!!show);
        ui.run(() => {
            try { win.mCard.setVisibility(show ? 0 : 8); } catch (e) {}
        });
    }

    function withNativeDialog(fn) {
        setCardVisible(false);
        sleep(90);
        try {
            return fn();
        } finally {
            if (win) setCardVisible(true);
        }
    }

    function runAction(fn, skipRerender) {
        if (actionBusy) return;
        actionBusy = true;
        threads.start(function() {
            try {
                fn();
            } catch (e) {
                console.error(e);
                toast("Ошибка меню: " + e);
            } finally {
                actionBusy = false;
                if (!skipRerender && win && navStack.length > 0) {
                    renderTop();
                }
            }
        });
    }

    function pushScreen(spec) {
        navStack.push(spec);
        renderTop();
    }

    function replaceTop(spec) {
        if (navStack.length > 0) navStack[navStack.length - 1] = spec;
        else navStack.push(spec);
        renderTop();
    }

    function renderTop() {
        if (!win || navStack.length === 0) return;
        let top = navStack[navStack.length - 1];
        ui.run(() => {
            try {
                win.mTitle.setText(top.title || "Настройки");
                win.mCrumb.setText(top.crumb || (C.APP_VERSION + " · " + Device.getWidth() + "×" + Device.getHeight()));
                win.mBtnBack.setVisibility(navStack.length > 1 ? 0 : 4);
                win.mList.removeAllViews();
                top.render(win.mList);
                try { win.mScroll.scrollTo(0, 0); } catch (e) {}
            } catch (e) {
                console.error(e);
            }
        });
    }

    function makeText(txt, sizeSp, colorHex, bold, maxLines) {
        let tv = new TV(context);
        tv.setText(String(txt));
        tv.setTextSize(sizeSp);
        tv.setTextColor(colors.parseColor(colorHex));
        if (bold) tv.setTypeface(Typeface.DEFAULT_BOLD);
        if (maxLines) {
            tv.setMaxLines(maxLines);
            tv.setEllipsize(TruncateAt.END);
        }
        return tv;
    }

    function makePill(txt, fgHex, bgHex, strokeHex) {
        let tv = makeText(txt, 10, fgHex, true, 1);
        tv.setGravity(Gravity.CENTER);
        tv.setPadding(dp(8), dp(3), dp(8), dp(3));
        setRoundedBg(tv, bgHex, 8, strokeHex, 0.9);
        return tv;
    }

    function addSection(parent, title) {
        let tv = makeText(title.toUpperCase(), 9, "#64748B", true, 1);
        let lp = new LP(LP.MATCH_PARENT, LP.WRAP_CONTENT);
        lp.setMargins(dp(4), dp(8), dp(4), dp(4));
        tv.setLayoutParams(lp);
        parent.addView(tv);
    }

    function addDivider(parent) {
        let v = new ViewCls(context);
        let lp = new LP(LP.MATCH_PARENT, dp(1));
        lp.setMargins(dp(2), dp(5), dp(2), dp(5));
        v.setLayoutParams(lp);
        v.setBackgroundColor(colors.parseColor("#1E293B"));
        parent.addView(v);
    }

    function addCardRow(parent, opts) {
        let row = new LL(context);
        row.setOrientation(LL.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(dp(10), dp(8), dp(10), dp(8));
        setRoundedBg(row, opts.bg || "#131C2E", 10, opts.stroke || "#243044", 0.9);

        let lp = new LP(LP.MATCH_PARENT, LP.WRAP_CONTENT);
        lp.setMargins(0, 0, 0, dp(5));
        row.setLayoutParams(lp);

        if (opts.icon) {
            let ic = makeText(opts.icon, 15, "#F8FAFC", false, 1);
            ic.setGravity(Gravity.CENTER);
            let icLp = new LP(dp(28), LP.WRAP_CONTENT);
            icLp.setMargins(0, 0, dp(6), 0);
            ic.setLayoutParams(icLp);
            row.addView(ic);
        }

        let col = new LL(context);
        col.setOrientation(LL.VERTICAL);
        col.setLayoutParams(new LP(0, LP.WRAP_CONTENT, 1));

        col.addView(makeText(opts.title || "", 12, opts.titleColor || "#F1F5F9", true, 2));

        if (opts.subtitle) {
            let sView = makeText(opts.subtitle, 9.5, "#94A3B8", false, 2);
            let sLp = new LP(LP.MATCH_PARENT, LP.WRAP_CONTENT);
            sLp.setMargins(0, dp(1), 0, 0);
            sView.setLayoutParams(sLp);
            col.addView(sView);
        }
        row.addView(col);

        if (opts.badgeText !== undefined && opts.badgeText !== null && opts.badgeText !== "") {
            let pill = makePill(opts.badgeText, opts.badgeFg || "#E2E8F0", opts.badgeBg || "#1E293B", opts.badgeStroke || "#334155");
            let pLp = new LP(LP.WRAP_CONTENT, LP.WRAP_CONTENT);
            pLp.setMargins(dp(8), 0, 0, 0);
            pill.setLayoutParams(pLp);
            row.addView(pill);
        } else if (opts.arrow !== false) {
            let ar = makeText("›", 16, "#475569", true, 1);
            let aLp = new LP(LP.WRAP_CONTENT, LP.WRAP_CONTENT);
            aLp.setMargins(dp(6), 0, dp(2), 0);
            ar.setLayoutParams(aLp);
            row.addView(ar);
        }

        if (opts.onClick) {
            row.setClickable(true);
            row.setOnClickListener(opts.onClick);
        }
        parent.addView(row);
        return row;
    }

    function addToggleRow(parent, icon, title, subtitle, isOn, onToggle) {
        addCardRow(parent, {
            icon: icon,
            title: title,
            subtitle: subtitle,
            badgeText: isOn ? "ВКЛ" : "ВЫКЛ",
            badgeFg: isOn ? "#6EE7B7" : "#94A3B8",
            badgeBg: isOn ? "#064E3B" : "#1E293B",
            badgeStroke: isOn ? "#10B981" : "#334155",
            stroke: isOn ? "#14532D" : "#243044",
            onClick: () => runAction(onToggle)
        });
    }

    function addValueRow(parent, icon, title, subtitle, valText, accentHex, onClick) {
        addCardRow(parent, {
            icon: icon,
            title: title,
            subtitle: subtitle,
            badgeText: valText,
            badgeFg: accentHex || "#93C5FD",
            badgeBg: "#0F172A",
            badgeStroke: accentHex || "#334155",
            onClick: () => runAction(onClick)
        });
    }

    function addInfoBox(parent, lines, bgHex, strokeHex) {
        let box = new LL(context);
        box.setOrientation(LL.VERTICAL);
        box.setPadding(dp(10), dp(8), dp(10), dp(8));
        setRoundedBg(box, bgHex || "#0F172A", 11, strokeHex || "#1E293B", 1);
        let lp = new LP(LP.MATCH_PARENT, LP.WRAP_CONTENT);
        lp.setMargins(0, 0, 0, dp(6));
        box.setLayoutParams(lp);
        for (let i = 0; i < lines.length; i++) {
            let item = lines[i];
            let tv = makeText(item.text, item.size || 10.5, item.color || "#CBD5E1", !!item.bold, 0);
            if (i > 0) {
                let tLp = new LP(LP.MATCH_PARENT, LP.WRAP_CONTENT);
                tLp.setMargins(0, dp(2), 0, 0);
                tv.setLayoutParams(tLp);
            }
            box.addView(tv);
        }
        parent.addView(box);
    }

    function addButtonPair(parent, left, right) {
        let bar = new LL(context);
        bar.setOrientation(LL.HORIZONTAL);
        let lp = new LP(LP.MATCH_PARENT, LP.WRAP_CONTENT);
        lp.setMargins(0, dp(2), 0, dp(6));
        bar.setLayoutParams(lp);

        function makeBtn(cfg, marginRight) {
            let tv = makeText(cfg.text, 11.5, cfg.fg || "#FFFFFF", true, 1);
            tv.setGravity(Gravity.CENTER);
            tv.setPadding(dp(8), dp(9), dp(8), dp(9));
            setRoundedBg(tv, cfg.bg || "#1E293B", 9, cfg.stroke || "#334155", 1);
            let bLp = new LP(0, LP.WRAP_CONTENT, 1);
            if (marginRight) bLp.setMargins(0, 0, dp(6), 0);
            tv.setLayoutParams(bLp);
            tv.setClickable(true);
            tv.setOnClickListener(cfg.onClick);
            return tv;
        }

        bar.addView(makeBtn(left, true));
        bar.addView(makeBtn(right, false));
        parent.addView(bar);
    }

    function addTileGrid(parent, items) {
        for (let i = 0; i < items.length; i += 2) {
            let row = new LL(context);
            row.setOrientation(LL.HORIZONTAL);
            let rLp = new LP(LP.MATCH_PARENT, LP.WRAP_CONTENT);
            rLp.setMargins(0, 0, 0, dp(6));
            row.setLayoutParams(rLp);

            for (let j = 0; j < 2; j++) {
                let it = items[i + j];
                if (!it) {
                    let spacer = new ViewCls(context);
                    spacer.setLayoutParams(new LP(0, 1, 1));
                    row.addView(spacer);
                    continue;
                }
                let card = new LL(context);
                card.setOrientation(LL.VERTICAL);
                card.setPadding(dp(10), dp(9), dp(10), dp(9));
                setRoundedBg(card, it.bg || "#131C2E", 11, it.stroke || "#243044", 1);
                let cLp = new LP(0, LP.WRAP_CONTENT, 1);
                if (j === 0) cLp.setMargins(0, 0, dp(6), 0);
                card.setLayoutParams(cLp);

                let head = new LL(context);
                head.setOrientation(LL.HORIZONTAL);
                head.setGravity(Gravity.CENTER_VERTICAL);
                head.addView(makeText(it.icon || "•", 15, "#F8FAFC", false, 1));
                let sp = new ViewCls(context);
                sp.setLayoutParams(new LP(0, 1, 1));
                head.addView(sp);
                if (it.badge) {
                    head.addView(makePill(it.badge, it.badgeFg || "#CBD5E1", it.badgeBg || "#0F172A", it.badgeStroke || "#334155"));
                }
                card.addView(head);

                let ttl = makeText(it.title, 11.5, "#F1F5F9", true, 1);
                let tLp = new LP(LP.MATCH_PARENT, LP.WRAP_CONTENT);
                tLp.setMargins(0, dp(5), 0, 0);
                ttl.setLayoutParams(tLp);
                card.addView(ttl);

                if (it.sub) {
                    card.addView(makeText(it.sub, 9, "#94A3B8", false, 1));
                }

                card.setClickable(true);
                card.setOnClickListener(it.onClick);
                row.addView(card);
            }
            parent.addView(row);
        }
    }

    function promptInt(title, key, minVal, maxVal) {
        let val = withNativeDialog(() => dialogs.rawInput(title, String(config[key])));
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

    function promptText(title, defVal) {
        return withNativeDialog(() => dialogs.rawInput(title, defVal || ""));
    }

    function confirmMsg(title, body) {
        return withNativeDialog(() => dialogs.confirm(title, body));
    }

    function toggleKey(key) {
        config[key] = !config[key];
        Storage.syncActiveConfig();
        Hud.updateTelemetry();
    }

    function pickOption(title, options, currentVal) {
        let labels = [];
        for (let i = 0; i < options.length; i++) {
            let o = options[i];
            labels.push((o.value === currentVal ? "● " : "○ ") + o.label);
        }
        let idx = withNativeDialog(() => dialogs.select(title, labels));
        return idx >= 0 ? options[idx].value : null;
    }

    function toggleFarmBombKey(key) {
        if (!Array.isArray(config.farmCustomBombs)) config.farmCustomBombs = ["bombOfPlenty"];
        let idx = config.farmCustomBombs.indexOf(key);
        if (idx >= 0) {
            if (config.farmCustomBombs.length <= 1) {
                toast("Должна быть выбрана хотя бы 1 бомба!");
                return;
            }
            config.farmCustomBombs.splice(idx, 1);
        } else {
            config.farmCustomBombs.push(key);
        }
        config.farmBombMode = "CUSTOM";
        Storage.syncActiveConfig();
        Hud.updateTelemetry();
    }

    const ALL_SETTINGS = [
        { cat: "FARM", kw: "бомба выбор конкретная набор custom режим огня выстрелы", render: (p) => addCardRow(p, {
            icon: "🎯", title: "Бомбы для Фарма",
            subtitle: config.farmBombMode === "CUSTOM"
                ? ("Выбрано: " + (config.farmCustomBombs || []).length + " шт. · Fire " + (config.farmFireMode || "SLOW"))
                : "Классика: Transmuter + Plenty",
            badgeText: config.farmBombMode === "CUSTOM" ? "СВОИ" : "T+P",
            badgeFg: "#93C5FD", badgeStroke: "#2563EB",
            onClick: () => pushScreen(screenFarmBombs())
        }) },
        { cat: "FARM", kw: "нажатие тап press скорость фарм ускорить", render: (p) => addValueRow(p, "⚡", "Нажатие в Фарме", "0 = обычный click()", config.farmTapHoldMs > 0 ? (config.farmTapHoldMs + " мс") : "click", "#60A5FA", () => promptInt("Длительность нажатия в Фарме (0–150 мс)", "farmTapHoldMs", 0, 150)) },
        { cat: "FARM", kw: "задержка переключение трансмут изобилие бомб", render: (p) => addValueRow(p, "⏱", "Пауза между бомбами", "Transmuter → Plenty / список", config.farmSwitchDelayMs + " мс", "#60A5FA", () => promptInt("Пауза между бомбами (0–200 мс)", "farmSwitchDelayMs", 0, 200)) },
        { cat: "FARM", kw: "пауза этажа возрождение", render: (p) => addValueRow(p, "⏳", "Пауза этажа", "Ожидание после броска", config.floorRespawnDelay + " мс", "#60A5FA", () => promptInt("Пауза этажа (мс, от 0)", "floorRespawnDelay", 0)) },
        { cat: "FARM", kw: "кирка добивать руду", render: (p) => addToggleRow(p, "⛏", "Добивать руду киркой", "В центр шахты после бомб", config.farmFinishOresEnabled, () => toggleKey("farmFinishOresEnabled")) },
        { cat: "FARM", kw: "способ добивания удержание удары кирка", render: (p) => addCardRow(p, {
            icon: "✋", title: "Параметры добивания",
            subtitle: config.farmFinishMode === "HOLD" ? "Удержание кирки" : "Серия ударов по центру",
            badgeText: config.farmFinishMode === "HOLD" ? (config.farmFinishHoldMs + " мс") : (config.farmFinishFixedTaps + "×" + config.farmFinishTapDelayMs),
            badgeFg: "#93C5FD", badgeStroke: "#3B82F6",
            onClick: () => pushScreen(screenFarmFinish())
        }) },

        { cat: "CHARGE", kw: "черри цель battery gem d20", render: (p) => addValueRow(p, "🍒", "Цель Cherry Bomb", "Куда направлять усиление", cherryLabel(), "#C4B5FD", () => {
            let v = pickOption("Цель Cherry Bomb", [
                { value: "BATTERY", label: "🔋 Battery (кап бомб)" },
                { value: "GEM", label: "💎 Gem (гемы)" },
                { value: "D20", label: "🎲 D20" }
            ], config.cherryTarget);
            if (v) { config.cherryTarget = v; Storage.syncActiveConfig(); }
        }) },
        { cat: "CHARGE", kw: "комбо повторов связка", render: (p) => addValueRow(p, "🔁", "Повторов комбо", "Связка Cherry → Цель → D20", config.comboRepeats + "×", "#C4B5FD", () => promptInt("Повторов комбо (от 1)", "comboRepeats", 1)) },
        { cat: "CHARGE", kw: "конструктор состав бомб gem infinity d20 магнит зажатие огонь", render: (p) => addCardRow(p, {
            icon: "🧩", title: "Конструктор бомб и магнита",
            subtitle: "Выбор бомб, Magnet и зажатие Огня",
            badgeText: "Mag: " + config.magnetClicks,
            badgeFg: "#C4B5FD", badgeStroke: "#7C3AED",
            onClick: () => pushScreen(screenChargeConstructor())
        }) },
        { cat: "CHARGE", kw: "выстрелов задержка кликов темп", render: (p) => addValueRow(p, "🎯", "Выстрелов на бомбу", "Если выкл. зажатие Огня", config.shotsPerBomb + " шт.", "#C4B5FD", () => promptInt("Выстрелов на бомбу (от 1)", "shotsPerBomb", 1)) },
        { cat: "CHARGE", kw: "задержка кликов темп", render: (p) => addValueRow(p, "⚡", "Задержка между кликами", "Общий темп Зарядки", config.clickDelay + " мс", "#C4B5FD", () => promptInt("Задержка кликов (от 20 мс)", "clickDelay", 20)) },
        { cat: "CHARGE", kw: "авто цикл минут фарма сброс", render: (p) => addValueRow(p, "🔄", "Авто-цикл: Фарм (мин)", "Затем Зарядка ×" + config.autoChargeCycles, config.autoFarmMinutes + " мин", "#5EEAD4", () => {
            if (promptInt("Минут Фарма до сброса (от 1)", "autoFarmMinutes", 1)) {
                promptInt("Циклов Зарядки за сброс (от 1)", "autoChargeCycles", 1);
            }
        }) },

        { cat: "HOLD", kw: "удержание цель шахта кирка огонь своя точка престиж", render: (p) => addValueRow(p, "🎯", "Цель удержания", "Куда держать/кликать", holdTargetLabel(), "#FDBA74", () => {
            let v = pickOption("Цель удержания", [
                { value: "MINE", label: "⛏ Центр шахты" },
                { value: "FIRE", label: "🔥 Кнопка огня" },
                { value: "CUSTOM", label: "📍 Своя точка (X, Y)" }
            ], config.holdTarget);
            if (v) {
                config.holdTarget = v;
                Storage.syncActiveConfig();
                if (v === "CUSTOM" && promptInt("Координата X (0–" + C.SCREEN_W + ")", "holdCustomX", 0, C.SCREEN_W)) {
                    promptInt("Координата Y (0–" + C.SCREEN_H + ")", "holdCustomY", 0, C.SCREEN_H);
                }
                Hud.updateTelemetry();
            }
        }) },
        { cat: "HOLD", kw: "удержание способ зажатие серия клики", render: (p) => addValueRow(p, "👆", "Способ", "Нажми, чтобы переключить", config.holdMethod === "HOLD" ? "Зажатие" : "Клики", "#FDBA74", () => {
            config.holdMethod = (config.holdMethod === "HOLD") ? "TAPS" : "HOLD";
            Storage.syncActiveConfig();
            Hud.updateTelemetry();
        }) },
        { cat: "HOLD", kw: "удержание длительность мс", render: (p) => addValueRow(p, "⏳", "Длительность зажатия", "Для способа «Зажатие»", config.holdDurationMs + " мс", "#FDBA74", () => promptInt("Сколько держать (100–10000 мс)", "holdDurationMs", 100, 10000)) },
        { cat: "HOLD", kw: "удержание пауза интервал между", render: (p) => addValueRow(p, "⏱", "Пауза между повторами", "Между удержаниями/тапами", config.holdGapMs + " мс", "#FDBA74", () => promptInt("Пауза (0–3000 мс)", "holdGapMs", 0, 3000)) },
        { cat: "HOLD", kw: "покачивание wiggle движение палец", render: (p) => addToggleRow(p, "〰", "Hold & Wiggle", "Лёгкое покачивание пальцем", config.holdWiggleEnabled, () => toggleKey("holdWiggleEnabled")) },
        { cat: "HOLD", kw: "радиус покачивание wiggle", render: (p) => addValueRow(p, "↔", "Радиус Wiggle", "Амплитуда сдвига", config.holdWiggleRadiusPx + " px", "#FDBA74", () => promptInt("Радиус покачивания (4–60 px)", "holdWiggleRadiusPx", 4, 60)) },

        { cat: "EVENT", kw: "ивент руды собирать", render: (p) => addToggleRow(p, "⛏", "Собирать руды на поле", "Автодобыча в Fight", config.eventCollectOres, () => toggleKey("eventCollectOres")) },
        { cat: "EVENT", kw: "ивент способ свайп тап", render: (p) => addValueRow(p, "👆", "Способ добычи", "Нажми, чтобы переключить", config.eventOreSwipeMode ? "Свайп" : "Умный тап", "#F9A8D4", () => toggleKey("eventOreSwipeMode")) },
        { cat: "EVENT", kw: "ивент удержание зажатие руда", render: (p) => addValueRow(p, "✋", "Удержание на руде", "Для умного тапа", config.eventOreHoldMs + " мс", "#F9A8D4", () => promptInt("Удержание на руде (40–300 мс)", "eventOreHoldMs", 40, 300)) },
        { cat: "EVENT", kw: "ивент seasonal сворачивать", render: (p) => addToggleRow(p, "📌", "Сворачивать Seasonal", "Автозакрытие верхнего списка", config.eventAutoCollapseSeasonal, () => toggleKey("eventAutoCollapseSeasonal")) },
        { cat: "EVENT", kw: "ивент гибрид бомбы минут", render: (p) => addValueRow(p, "💣", "Гибрид с бомбами", "0 = Ивент 24/7", config.eventHybridBombMinutes > 0 ? (config.eventHybridBombMinutes + " мин") : "ВЫКЛ", "#F9A8D4", () => {
            if (promptInt("Выход на бомбы раз в (мин, 0 = выкл)", "eventHybridBombMinutes", 0)) state.eventElapsedMs = 0;
        }) },
        { cat: "EVENT", kw: "ивент задержка пауза поля", render: (p) => addValueRow(p, "⏱", "Пауза скана поля", "Цикл Ивента", config.eventLoopDelayMs + " мс", "#F9A8D4", () => promptInt("Пауза цикла Ивента (от 100 мс)", "eventLoopDelayMs", 100)) },

        { cat: "SMART", kw: "фриби подарки магазин freebies", render: (p) => addToggleRow(p, "🎁", "Авто-сбор Freebies", "Полоска снизу магазина", config.autoFreebiesEnabled, () => toggleKey("autoFreebiesEnabled")) },
        { cat: "SMART", kw: "фриби интервал магазин сек", render: (p) => addValueRow(p, "⏱", "Интервал Freebies (после Claim)", "3:40 = 220 сек", config.freebieCheckIntervalSec + " сек", "#2DD4BF", () => promptInt("Интервал после сбора (от 5 сек)", "freebieCheckIntervalSec", 5)) },
        { cat: "SMART", kw: "фриби повтор retry интервал", render: (p) => addValueRow(p, "🔁", "Повтор Freebies (не готово)", "Если полоски ещё нет", config.freebieRetryIntervalSec + " сек", "#2DD4BF", () => promptInt("Интервал повтора (от 5 сек)", "freebieRetryIntervalSec", 5)) },
        { cat: "SMART", kw: "жуки lootbug охота", render: (p) => addToggleRow(p, "🪲", "Охота на жуков", "Lootbug спавн-точка", config.autoLootbugEnabled, () => toggleKey("autoLootbugEnabled")) },
        { cat: "SMART", kw: "жуки интервал сек", render: (p) => addValueRow(p, "⏱", "Интервал жуков", "Как часто проверять", config.lootbugCheckIntervalSec + " сек", "#A3E635", () => promptInt("Интервал проверки жука (от 5 сек)", "lootbugCheckIntervalSec", 5)) },
        { cat: "SMART", kw: "жуки buy checked гемы покупка", render: (p) => addToggleRow(p, "💎", "Buy Checked у жука", "Автопокупка выбранного", config.lootbugBuyChecked, () => toggleKey("lootbugBuyChecked")) },
        { cat: "SMART", kw: "жуки попытки перекрытие", render: (p) => addValueRow(p, "🔁", "Попыток Buy Checked", "При перекрытии окна", config.lootbugBuyRetries + " поп.", "#A3E635", () => promptInt("Попыток Buy Checked (1–5)", "lootbugBuyRetries", 1, 5)) },

        { cat: "SCREEN", kw: "вид интерфейс панель боковая верхняя вырез", render: (p) => addValueRow(p, "🪟", "Стиль панели HUD", "Нажми, чтобы сменить", state.hudStyle === "SIDE" ? "Боковая" : "Верхняя", "#93C5FD", () => Hud.setHudStyle(state.hudStyle === "SIDE" ? "TOP" : "SIDE")) },
        { cat: "SCREEN", kw: "шторка олед затемнение oled", render: (p) => addToggleRow(p, "🌑", "OLED-шторка", "Защита от выгорания", config.oledCurtainEnabled, () => { toggleKey("oledCurtainEnabled"); Hud.updateCurtainBtn(); }) },
        { cat: "SCREEN", kw: "плотность прозрачность шторки", render: (p) => addValueRow(p, "🌗", "Плотность шторки", "85–100%", config.oledCurtainOpacity + "%", "#818CF8", () => {
            let v = pickOption("Плотность OLED-шторки", [
                { value: 85, label: "85%" }, { value: 92, label: "92%" }, { value: 95, label: "95%" },
                { value: 98, label: "98%" }, { value: 100, label: "100% (чёрный)" }
            ], config.oledCurtainOpacity);
            if (v !== null) { config.oledCurtainOpacity = v; Storage.syncActiveConfig(); }
        }) },
        { cat: "SCREEN", kw: "приглушать панель прозрачность старт выгорание", render: (p) => addToggleRow(p, "🌫", "Приглушать панель", "Прозрачность в работе", config.hudDimEnabled, () => toggleKey("hudDimEnabled")) },
        { cat: "SCREEN", kw: "видимость панели прозрачность", render: (p) => addValueRow(p, "👁", "Видимость панели", "При приглушении", config.hudDimOpacity + "%", "#818CF8", () => {
            let v = pickOption("Видимость панели в работе", [
                { value: 15, label: "15% (едва видна)" }, { value: 25, label: "25%" },
                { value: 30, label: "30%" }, { value: 40, label: "40%" }, { value: 60, label: "60%" }
            ], config.hudDimOpacity);
            if (v !== null) { config.hudDimOpacity = v; Storage.syncActiveConfig(); }
        }) },
        { cat: "SCREEN", kw: "яркость подсветка экран 1/255", render: (p) => addToggleRow(p, "🔅", "Яркость 1/255", "Нужно право «Измен. настроек»", config.dimScreenEnabled, () => toggleKey("dimScreenEnabled")) },
        { cat: "SCREEN", kw: "сворачивать панель статистика старт", render: (p) => addToggleRow(p, "📊", "Скрывать статы при старте", "Компактный HUD в работе", config.autoCollapseOnStart, () => toggleKey("autoCollapseOnStart")) },
        { cat: "SCREEN", kw: "треугольный разброс антидетект живой клик нажатие", render: (p) => addCardRow(p, {
            icon: "🎲", title: "Живой разброс кликов",
            subtitle: config.humanizeEnabled ? ("±" + config.humanizeVariancePct + "% · press " + config.tapHoldMs + "мс · ±" + config.tapJitterPx + "px") : "Отключено",
            badgeText: config.humanizeEnabled ? "ВКЛ" : "ВЫКЛ",
            badgeFg: config.humanizeEnabled ? "#6EE7B7" : "#94A3B8",
            badgeBg: config.humanizeEnabled ? "#064E3B" : "#1E293B",
            badgeStroke: config.humanizeEnabled ? "#10B981" : "#334155",
            onClick: () => pushScreen(screenHumanize())
        }) },
        { cat: "SCREEN", kw: "батарея заряд battery guard", render: (p) => addValueRow(p, "🔋", "Battery Guard", config.batteryGuardEnabled ? "Пауза на батарее ≤ порога" : "Отключено", config.batteryGuardEnabled ? ("≤ " + config.batteryMinPercent + "%") : "ВЫКЛ", "#34D399", () => {
            toggleKey("batteryGuardEnabled");
            if (config.batteryGuardEnabled) promptInt("Порог заряда батареи (5–95%)", "batteryMinPercent", 5, 95);
        }) },
        { cat: "SCREEN", kw: "сон таймер sleep выключение профиль действие", render: (p) => addCardRow(p, {
            icon: "🌙", title: "Таймер сна",
            subtitle: config.sleepTimerMinutes > 0 ? ("Действие: " + sleepActionLabel()) : "Не задан",
            badgeText: config.sleepTimerMinutes > 0 ? (config.sleepTimerMinutes + " м") : "ВЫКЛ",
            badgeFg: config.sleepTimerMinutes > 0 ? "#FDE68A" : "#94A3B8",
            badgeBg: config.sleepTimerMinutes > 0 ? "#451A03" : "#1E293B",
            badgeStroke: config.sleepTimerMinutes > 0 ? "#F59E0B" : "#334155",
            onClick: () => pushScreen(screenSleep())
        }) },
        { cat: "SCREEN", kw: "watchdog сторож вне игры защита", render: (p) => addCardRow(p, {
            icon: "🛡", title: "Watchdog и безопасность",
            subtitle: "Закрытие лишних окон и автопауза",
            badgeText: (config.watchdogEnabled ? "WD" : "—") + "/" + (config.safetyCheckEnabled ? "FG" : "—"),
            badgeFg: "#93C5FD", badgeStroke: "#3B82F6",
            onClick: () => pushScreen(screenSafety())
        }) },
        { cat: "SCREEN", kw: "уведомления notices скриншот inbox", render: (p) => addToggleRow(p, "📨", "Notices Inbox", "Скринить неизвестные окна (до 20)", config.noticesInboxEnabled, () => toggleKey("noticesInboxEnabled")) }
    ];

   function getBombMeta(key) {
        for (let i = 0; i < ALL_BOMBS_LIST.length; i++) {
            if (ALL_BOMBS_LIST[i].key === key) return ALL_BOMBS_LIST[i];
        }
        return { key: key, label: key, sub: "" };
    }

    function moveFarmBomb(index, delta) {
        if (!Array.isArray(config.farmCustomBombs)) return;
        let to = index + delta;
        if (to < 0 || to >= config.farmCustomBombs.length) return;
        let tmp = config.farmCustomBombs[index];
        config.farmCustomBombs[index] = config.farmCustomBombs[to];
        config.farmCustomBombs[to] = tmp;
        Storage.syncActiveConfig();
        Hud.updateTelemetry();
    }

    function addBombOrderRow(parent, idx, total, key) {
        let meta = getBombMeta(key);
        let row = new LL(context);
        row.setOrientation(LL.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(dp(8), dp(6), dp(8), dp(6));
        setRoundedBg(row, "#0C211C", 9, "#10B981", 0.9);
        let lp = new LP(LP.MATCH_PARENT, LP.WRAP_CONTENT);
        lp.setMargins(0, 0, 0, dp(4));
        row.setLayoutParams(lp);

        let num = makePill("#" + (idx + 1), "#6EE7B7", "#064E3B", "#10B981");
        let nLp = new LP(LP.WRAP_CONTENT, LP.WRAP_CONTENT);
        nLp.setMargins(0, 0, dp(7), 0);
        num.setLayoutParams(nLp);
        row.addView(num);

        let name = makeText(meta.label, 11, "#F1F5F9", true, 1);
        name.setLayoutParams(new LP(0, LP.WRAP_CONTENT, 1));
        row.addView(name);

        function addMiniBtn(txt, fg, bg, stroke, onClick, mr) {
            let b = makeText(txt, 11, fg, true, 1);
            b.setGravity(Gravity.CENTER);
            b.setPadding(dp(8), dp(3), dp(8), dp(3));
            setRoundedBg(b, bg, 6, stroke, 0.8);
            let bLp = new LP(LP.WRAP_CONTENT, LP.WRAP_CONTENT);
            bLp.setMargins(dp(4), 0, mr ? dp(2) : 0, 0);
            b.setLayoutParams(bLp);
            b.setClickable(true);
            b.setOnClickListener(() => runAction(onClick));
            row.addView(b);
        }

        if (idx > 0) addMiniBtn("↑", "#E2E8F0", "#1E293B", "#475569", () => moveFarmBomb(idx, -1), false);
        if (idx < total - 1) addMiniBtn("↓", "#E2E8F0", "#1E293B", "#475569", () => moveFarmBomb(idx, 1), false);
        addMiniBtn("✖", "#FCA5A5", "#3B1219", "#991B1B", () => toggleFarmBombKey(key), false);

        parent.addView(row);
    }

    function addBombPickRow(parent, b, orderIdx) {
        let on = (orderIdx >= 0);
        addCardRow(parent, {
            title: b.label,
            subtitle: b.sub,
            badgeText: on ? ("#" + (orderIdx + 1)) : "ВЫКЛ",
            badgeFg: on ? "#6EE7B7" : "#94A3B8",
            badgeBg: on ? "#064E3B" : "#1E293B",
            badgeStroke: on ? "#10B981" : "#334155",
            bg: on ? "#0C211C" : "#131C2E",
            stroke: on ? "#10B981" : "#243044",
            onClick: () => runAction(() => toggleFarmBombKey(b.key))
        });
    }

    function screenFarmBombs() {
        return {
            title: "Бомбы для Фарма",
            crumb: "Настройки › Фарм › Выбор бомб",
            render: (list) => {
                let isCustom = (config.farmBombMode === "CUSTOM");
                addValueRow(list, "🧩", "Режим выбора", "Нажми, чтобы переключить", isCustom ? "Свои бомбы" : "T + P", "#60A5FA", () => {
                    config.farmBombMode = isCustom ? "COMBO_TP" : "CUSTOM";
                    if (config.farmBombMode === "CUSTOM" && (!Array.isArray(config.farmCustomBombs) || !config.farmCustomBombs.length)) {
                        config.farmCustomBombs = ["bombOfPlenty"];
                    }
                    Storage.syncActiveConfig();
                    Hud.updateTelemetry();
                });
                addValueRow(list, "🔥", "Режим огня в Фарме", "Автосинхронизация кнопки огня", config.farmFireMode || "SLOW", "#FBBF24", () => {
                    let v = pickOption("Режим огня для Фарма", [
                        { value: "SLOW", label: "🐢 Slow" },
                        { value: "ALL", label: "🍄 All" },
                        { value: "NORMAL", label: "🐇 Normal" }
                    ], config.farmFireMode || "SLOW");
                    if (v) {
                        config.farmFireMode = v;
                        state.lastFireSyncCheck = 0;
                        Storage.syncActiveConfig();
                        Hud.updateTelemetry();
                    }
                });
                if (isCustom) {
                    if (!Array.isArray(config.farmCustomBombs) || !config.farmCustomBombs.length) {
                        config.farmCustomBombs = ["bombOfPlenty"];
                    }
                    addValueRow(list, "🎯", "Выстрелов на каждую бомбу", "Сколько раз жать FIRE", (config.farmShotsPerBomb || 1) + " шт.", "#93C5FD", () => promptInt("Выстрелов на бомбу (1–20)", "farmShotsPerBomb", 1, 20));

                    addSection(list, "Порядок запуска (" + config.farmCustomBombs.length + ")");
                    for (let k = 0; k < config.farmCustomBombs.length; k++) {
                        addBombOrderRow(list, k, config.farmCustomBombs.length, config.farmCustomBombs[k]);
                    }

                    addSection(list, "1-й ряд бомб");
                    for (let i = 0; i < ALL_BOMBS_LIST.length; i++) {
                        let b = ALL_BOMBS_LIST[i];
                        if (b.row === 1) addBombPickRow(list, b, config.farmCustomBombs.indexOf(b.key));
                    }
                    addSection(list, "2-й ряд бомб");
                    for (let i = 0; i < ALL_BOMBS_LIST.length; i++) {
                        let b = ALL_BOMBS_LIST[i];
                        if (b.row === 2) addBombPickRow(list, b, config.farmCustomBombs.indexOf(b.key));
                    }
                } else {
                    addInfoBox(list, [
                        { text: "Сейчас работает классическая быстрая связка: 1. Transmuter → 2. Bomb of Plenty → добивание киркой (если включено).", color: "#94A3B8", size: 9.5 },
                        { text: "Переключи «Режим выбора» выше на «Свои бомбы», чтобы выбрать 1 конкретную бомбу или задать свой порядок.", color: "#93C5FD", size: 9.5 }
                    ]);
                }
            }
        };
    }

    function screenFarmFinish() {
        return {
            title: "Добивание киркой",
            crumb: "Настройки › Фарм › Кирка",
            render: (list) => {
                addValueRow(list, "✋", "Способ добивания", "HOLD быстрее, TAPS классика", config.farmFinishMode === "HOLD" ? "HOLD" : "TAPS", "#60A5FA", () => {
                    config.farmFinishMode = (config.farmFinishMode === "HOLD") ? "TAPS" : "HOLD";
                    Storage.syncActiveConfig();
                });
                addValueRow(list, "⏳", "Удержание кирки", "Для способа HOLD", config.farmFinishHoldMs + " мс", "#60A5FA", () => promptInt("Удержание кирки (50–1500 мс)", "farmFinishHoldMs", 50, 1500));
                addValueRow(list, "🔨", "Число ударов", "Для способа TAPS", config.farmFinishFixedTaps + " шт.", "#60A5FA", () => promptInt("Сколько ударов (1–30)", "farmFinishFixedTaps", 1, 30));
                addValueRow(list, "⚡", "Пауза между ударами", "Для способа TAPS", config.farmFinishTapDelayMs + " мс", "#60A5FA", () => promptInt("Пауза (0–300 мс)", "farmFinishTapDelayMs", 0, 300));
            }
        };
    }

    function screenChargeConstructor() {
        return {
            title: "Конструктор бомб",
            crumb: "Настройки › Зарядка › Состав",
            render: (list) => {
                addSection(list, "Старт цикла");
                addToggleRow(list, "💎", "Gem в начале", "Перед комбо", config.chargeStartGem, () => toggleKey("chargeStartGem"));
                addToggleRow(list, "♾", "Infinity в начале", "Перед комбо", config.chargeStartInfinity, () => toggleKey("chargeStartInfinity"));
                addSection(list, "Внутри комбо");
                addToggleRow(list, "🎲", "Использовать D20", "Внутри каждого повтора", config.chargeUseD20, () => toggleKey("chargeUseD20"));
                addSection(list, "Конец цикла и Огонь");
                addToggleRow(list, "💎", "Gem в конце", "Перед магнитами", config.chargeEndGem, () => toggleKey("chargeEndGem"));
                addToggleRow(list, "♾", "Infinity в конце", "Перед магнитами", config.chargeEndInfinity, () => toggleKey("chargeEndInfinity"));
                addValueRow(list, "🧲", "Кликов по магниту", "0 = не открывать Items", config.magnetClicks + " шт.", "#C4B5FD", () => promptInt("Кликов Charge Magnet (0 = пропуск)", "magnetClicks", 0));
                addToggleRow(list, "🔥", "Зажимать Огонь", "Вместо серии тапов", config.chargeFireHoldEnabled, () => toggleKey("chargeFireHoldEnabled"));
                if (config.chargeFireHoldEnabled) {
                    addValueRow(list, "⏳", "Длительность зажатия Огня", "В режиме Зарядки", config.chargeFireHoldMs + " мс", "#FB923C", () => promptInt("Зажатие Огня (100–5000 мс)", "chargeFireHoldMs", 100, 5000));
                }
            }
        };
    }

    function screenHumanize() {
        return {
            title: "Живой разброс кликов",
            crumb: "Настройки › Экран › Разброс",
            render: (list) => {
                addToggleRow(list, "🎲", "Треугольный разброс", "Неравномерные паузы/точки", config.humanizeEnabled, () => toggleKey("humanizeEnabled"));
                addValueRow(list, "📊", "Разброс времени", "От базы ±%", "±" + config.humanizeVariancePct + "%", "#818CF8", () => promptInt("Разброс времени (0–60%)", "humanizeVariancePct", 0, 60));
                addValueRow(list, "👆", "Базовое удержание", "0 = обычный click()", config.tapHoldMs + " мс", "#818CF8", () => promptInt("Удержание обычного тапа (0–200 мс)", "tapHoldMs", 0, 200));
                addValueRow(list, "📍", "Разброс координат", "Смещение от центра", "±" + config.tapJitterPx + " px", "#818CF8", () => promptInt("Разброс координат (0–12 px)", "tapJitterPx", 0, 12));
            }
        };
    }

    function screenSleep() {
        return {
            title: "Таймер сна",
            crumb: "Настройки › Экран › Таймер сна",
            render: (list) => {
                addValueRow(list, "⏱", "Время до срабатывания", "0 = выключить", config.sleepTimerMinutes + " мин", "#FBBF24", () => {
                    if (promptInt("Минут до срабатывания (0 = выкл)", "sleepTimerMinutes", 0)) state.sleepElapsedMs = 0;
                });
                addValueRow(list, "🎯", "Действие по таймеру", "Пауза / Выход / Профиль", sleepActionLabel(), "#FBBF24", () => {
                    let act = pickOption("Действие по таймеру", [
                        { value: "PAUSE", label: "⏸ Поставить на паузу" },
                        { value: "EXIT", label: "✖ Закрыть скрипт" },
                        { value: "PROFILE", label: "🔄 Переключить профиль..." }
                    ], config.sleepAction);
                    if (act === "PAUSE" || act === "EXIT") {
                        config.sleepAction = act;
                        Storage.syncActiveConfig();
                    } else if (act === "PROFILE") {
                        let profs = Storage.getProfiles();
                        let opts = [];
                        for (let i = 0; i < profs.length; i++) opts.push({ value: profs[i].id, label: profs[i].name });
                        let pid = pickOption("Профиль после таймера", opts, config.sleepTargetProfileId);
                        if (pid) {
                            config.sleepAction = "PROFILE";
                            config.sleepTargetProfileId = pid;
                            Storage.syncActiveConfig();
                        }
                    }
                    Hud.updateTelemetry();
                });
            }
        };
    }

    function screenSafety() {
        return {
            title: "Watchdog и защита",
            crumb: "Настройки › Экран › Защита",
            render: (list) => {
                addToggleRow(list, "🛡", "Watchdog", "Закрывает случайные окна", config.watchdogEnabled, () => toggleKey("watchdogEnabled"));
                addValueRow(list, "🔁", "Попыток до автопаузы", "Счётчик ошибок Watchdog", config.watchdogMaxRetries + " шт.", "#93C5FD", () => promptInt("Попыток Watchdog (от 1)", "watchdogMaxRetries", 1));
                addToggleRow(list, "📱", "Пауза вне игры", "При сворачивании", config.safetyCheckEnabled, () => toggleKey("safetyCheckEnabled"));
            }
        };
    }

    function screenCategory(catId, title) {
        return {
            title: title,
            crumb: "Настройки › " + title,
            render: (list) => {
                for (let i = 0; i < ALL_SETTINGS.length; i++) {
                    if (ALL_SETTINGS[i].cat === catId) ALL_SETTINGS[i].render(list);
                }
            }
        };
    }

    function screenSearchResults(query) {
        let q = query.trim().toLowerCase();
        let found = [];
        for (let i = 0; i < ALL_SETTINGS.length; i++) {
            let item = ALL_SETTINGS[i];
            if (item.kw.indexOf(q) >= 0 || item.cat.toLowerCase().indexOf(q) >= 0) found.push(item);
        }
        return {
            title: "Поиск: «" + query + "»",
            crumb: "Найдено пунктов: " + found.length,
            render: (list) => {
                if (!found.length) {
                    addInfoBox(list, [{ text: "Ничего не найдено. Попробуй: бомба, кирка, олед, магнит, жуки, сон, удержание, разброс, wiggle, notices.", color: "#94A3B8" }]);
                    return;
                }
                for (let i = 0; i < found.length; i++) found[i].render(list);
            }
        };
    }

    function screenDevice() {
        return {
            title: "Устройство и калибровка",
            crumb: "Настройки › Экран и точки",
            render: (list) => {
                addInfoBox(list, [
                    { text: "📱 " + Device.getDeviceLabel(), bold: true, color: "#F8FAFC", size: 11.5 },
                    { text: "🗂 " + Device.getPresetName(), color: "#93C5FD", size: 10 },
                    { text: "📐 " + Device.getWidth() + "×" + Device.getHeight() + "  ·  Масштаб: " + Device.getScale().toFixed(3) + "  ·  Своих точек: " + Device.getCalibratedCount(), color: "#94A3B8", size: 9.5 }
                ], "#0F172A", "#2563EB");

                addSection(list, "Калибровка");
                addCardRow(list, {
                    icon: "🎯", title: "Быстрая калибровка (8 точек)",
                    subtitle: "Основные кнопки Фарма и Магазина",
                    bg: "#0F2942", stroke: "#0EA5E9",
                    onClick: () => { closeMenu(); Calibration.startQuick(); }
                });
                addCardRow(list, {
                    icon: "🛠", title: "Полная калибровка (19 точек)",
                    subtitle: "Все бомбы, вкладки, магазин и жук",
                    onClick: () => { closeMenu(); Calibration.startFull(); }
                });
                addCardRow(list, {
                    icon: "📍", title: "Точечная калибровка",
                    subtitle: "Поправить любую 1 кнопку",
                    onClick: () => pushScreen(screenSingleCalPicker())
                });
                addSection(list, "Диагностика и сброс");
                addCardRow(list, {
                    icon: "📋", title: "Показать все координаты",
                    subtitle: "Список текущих [своя] / [авто] точек",
                    onClick: () => pushScreen(screenCoordsList())
                });
                addCardRow(list, {
                    icon: "♻", title: "Сбросить к авторасчёту",
                    subtitle: "Удалить ручные точки этого устройства",
                    titleColor: "#FCA5A5", stroke: "#7F1D1D",
                    onClick: () => runAction(() => {
                        if (confirmMsg("Сброс калибровки", "Сбросить все ручные точки на этом устройстве?")) {
                            Device.resetCalibration();
                            toast("Калибровка сброшена");
                        }
                    })
                });
            }
        };
    }

    function screenSingleCalPicker() {
        return {
            title: "Выбор точки",
            crumb: "Устройство › Точечная калибровка",
            render: (list) => {
                let keys = Calibration.getAllKeys();
                for (let i = 0; i < keys.length; i++) {
                    let k = keys[i];
                    let pt = Device.getCoord(k);
                    let custom = Device.isPointCalibrated(k);
                    addCardRow(list, {
                        icon: custom ? "★" : "•",
                        title: Calibration.getLabel(k),
                        subtitle: k + " → " + pt.x + ", " + pt.y,
                        badgeText: custom ? "своя" : "авто",
                        badgeFg: custom ? "#FDE68A" : "#94A3B8",
                        badgeStroke: custom ? "#F59E0B" : "#334155",
                        onClick: () => { closeMenu(); Calibration.startSingle(k); }
                    });
                }
            }
        };
    }

    function screenCoordsList() {
        return {
            title: "Текущие координаты",
            crumb: Device.getDeviceLabel() + " · " + Device.getWidth() + "×" + Device.getHeight(),
            render: (list) => {
                let keys = Calibration.getAllKeys();
                let lines = [];
                for (let i = 0; i < keys.length; i++) {
                    let k = keys[i];
                    let p = Device.getCoord(k);
                    let tag = Device.isPointCalibrated(k) ? " ★" : "";
                    lines.push({ text: k + ": " + p.x + ", " + p.y + tag, color: tag ? "#FDE68A" : "#CBD5E1", size: 10 });
                }
                addInfoBox(list, lines, "#0F172A", "#1E293B");
            }
        };
    }

    function screenNotices() {
        return {
            title: "Notices Inbox",
            crumb: "Скрины неизвестных окон (макс. 20)",
            render: (list) => {
                let arr = Runners.listNotices();
                addInfoBox(list, [
                    { text: "Сохранено скриншотов: " + arr.length + " шт.", color: "#CBD5E1", size: 10 },
                    { text: "Записываются перед закрытием Watchdog (кроме Магазина, Жука и Ивента).", color: "#94A3B8", size: 9 }
                ]);
                if (arr.length > 0) {
                    addCardRow(list, {
                        icon: "🗑", title: "Очистить все скриншоты",
                        titleColor: "#FCA5A5", stroke: "#7F1D1D",
                        onClick: () => runAction(() => {
                            if (confirmMsg("Очистка", "Удалить все файлы из notices/?")) {
                                let n = Runners.clearNotices();
                                toast("Удалено: " + n);
                            }
                        })
                    });
                }
                for (let i = 0; i < arr.length; i++) {
                    let fn = arr[i];
                    addCardRow(list, {
                        icon: "🖼", title: fn,
                        subtitle: "Нажми, чтобы открыть",
                        onClick: () => runAction(() => {
                            let full = files.join(Runners.getNoticesDir(), fn);
                            try { app.viewFile(full); } catch (e) { toast("Не удалось открыть: " + e); }
                        }, true)
                    });
                }
            }
        };
    }

    function screenDebug() {
        return {
            title: "Отладка и тест зон",
            crumb: "Настройки › Диагностика",
            render: (list) => {
                addToggleRow(list, "👁", "Визуальный слой зон", "Точки, рамки и клики поверх игры", state.debugOverlayEnabled, () => {
                    state.debugOverlayEnabled = !state.debugOverlayEnabled;
                    if (!state.debugOverlayEnabled) state.debugDryRun = false;
                    DebugOverlay.sync();
                    Hud.setPausedUI(state.isPaused);
                    Hud.updateTelemetry();
                });
                addToggleRow(list, "🚫", "Режим Dry Run", "Тест логики без реальных кликов", state.debugDryRun, () => {
                    state.debugDryRun = !state.debugDryRun;
                    if (state.debugDryRun && !state.debugOverlayEnabled) {
                        state.debugOverlayEnabled = true;
                        DebugOverlay.sync();
                    }
                    Hud.setPausedUI(state.isPaused);
                    Hud.updateTelemetry();
                });
                addCardRow(list, {
                    icon: "📷", title: "Разовая проверка экрана",
                    subtitle: "Снимок + отчёт по всем детекторам",
                    bg: "#0F2942", stroke: "#0EA5E9",
                    onClick: () => runAction(() => {
                        withNativeDialog(() => {
                            dialogs.alert("Результат снимка", Runners.runOneShotDiagnostic());
                        });
                    }, true)
                });
                addCardRow(list, {
                    icon: "📨", title: "Notices Inbox",
                    subtitle: "Скрины неизвестных окон (" + Runners.listNotices().length + " шт.)",
                    onClick: () => pushScreen(screenNotices())
                });
            }
        };
    }

    function screenBackup() {
        return {
            title: "Бэкап и импорт (JSON)",
            crumb: "Настройки › Статистика › Бэкап",
            render: (list) => {
                addInfoBox(list, [
                    { text: "Сохраняет профили, настройки, статистику, позиции HUD и калибровку текущего экрана.", color: "#94A3B8", size: 9.5 }
                ]);
                addCardRow(list, {
                    icon: "💾", title: "Сохранить в файл",
                    subtitle: "auto_bombs/backups/backup_*.json",
                    bg: "#064E3B", stroke: "#10B981",
                    onClick: () => runAction(() => {
                        let p = Backup.exportToFile();
                        toast("Сохранено: " + p);
                    })
                });
                addCardRow(list, {
                    icon: "📋", title: "Копировать JSON в буфер",
                    subtitle: "Для переноса в мессенджер/заметки",
                    onClick: () => runAction(() => {
                        try {
                            setClip(Backup.exportToString());
                            toast("Бэкап скопирован в буфер");
                        } catch (e) {
                            toast("Не удалось скопировать: " + e);
                        }
                    })
                });
                addCardRow(list, {
                    icon: "📥", title: "Импорт из буфера обмена",
                    subtitle: "Восстановить из скопированного JSON",
                    onClick: () => runAction(() => {
                        let raw = "";
                        try { raw = getClip(); } catch (e) {}
                        if (!raw) return toast("Буфер обмена пуст");
                        if (!confirmMsg("Импорт", "Заменить текущие профили и статистику?")) return;
                        let res = Backup.applyJsonString(raw);
                        if (!res.ok) return toast(res.error);
                        Hud.updateCurtainBtn();
                        Hud.applyLayout();
                        Hud.updateTelemetry();
                        toast("Импортировано профилей: " + res.profiles + (res.calApplied ? " + калибровка" : ""));
                    })
                });
                addSection(list, "Файлы в backups/");
                let filesArr = Backup.listBackupFiles();
                if (!filesArr.length) {
                    addInfoBox(list, [{ text: "Пока нет сохранённых файлов.", color: "#64748B", size: 9.5 }]);
                }
                for (let i = 0; i < Math.min(8, filesArr.length); i++) {
                    let fn = filesArr[i];
                    addCardRow(list, {
                        icon: "📄", title: fn,
                        subtitle: "Нажми для восстановления",
                        onClick: () => runAction(() => {
                            if (!confirmMsg("Восстановление", "Загрузить «" + fn + "»?")) return;
                            let res = Backup.importFromFile(fn);
                            if (!res.ok) return toast(res.error);
                            Hud.updateCurtainBtn();
                            Hud.applyLayout();
                            Hud.updateTelemetry();
                            toast("Восстановлено профилей: " + res.profiles);
                        })
                    });
                }
            }
        };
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

    function screenStats() {
        return {
            title: "Статистика и сброс",
            crumb: "Настройки › Сводка",
            render: (list) => {
                let s = state.stats, l = lifetimeStats;
                addInfoBox(list, [
                    { text: "ТЕКУЩАЯ СЕССИЯ · " + formatDuration(s.activeMs / 1000), bold: true, color: "#38BDF8", size: 10 },
                    { text: "💣 " + s.farmThrows + "  (⛏ " + s.farmFinished + ")   ⚡ " + s.chargeCycles + "   ✋ " + s.holdCycles, color: "#F1F5F9", size: 11 },
                    { text: "🎄 " + s.eventOres + "   🪲 " + s.lootbugs + "   🎁 " + s.freebies, color: "#CBD5E1", size: 10.5 }
                ], "#0F172A", "#0284C7");

                if (s.activeMs >= 5000) {
                    let h = s.activeMs / 3600000;
                    let r = (n) => Math.round(n / h);
                    addInfoBox(list, [
                        { text: "ТЕМП В ЧАС", bold: true, color: "#A78BFA", size: 10 },
                        { text: "💣 " + r(s.farmThrows) + "/ч  (⛏ " + r(s.farmFinished) + "/ч)   ⚡ " + r(s.chargeCycles) + "/ч", color: "#F1F5F9", size: 10.5 },
                        { text: "🎄 " + r(s.eventOres) + "/ч   ✋ " + r(s.holdCycles) + "/ч   🪲 " + r(s.lootbugs) + "/ч   🎁 " + r(s.freebies) + "/ч", color: "#CBD5E1", size: 10 }
                    ], "#0F172A", "#7C3AED");
                }

                addInfoBox(list, [
                    { text: "ЗА ВСЁ ВРЕМЯ · " + formatDuration(l.totalMs / 1000), bold: true, color: "#34D399", size: 10 },
                    { text: "💣 " + l.farmThrows + "  (⛏ " + l.farmFinished + ")   ⚡ " + l.chargeCycles + "   ✋ " + l.holdCycles, color: "#F1F5F9", size: 11 },
                    { text: "🎄 " + l.eventOres + "   🪲 " + l.lootbugs + "   🎁 " + l.freebies, color: "#CBD5E1", size: 10.5 }
                ], "#0F172A", "#059669");

                addCardRow(list, {
                    icon: "💾", title: "Бэкап и импорт (JSON)",
                    subtitle: "Профили, настройки, статистика, калибровка",
                    bg: "#0F2942", stroke: "#0EA5E9",
                    onClick: () => pushScreen(screenBackup())
                });

                addSection(list, "Сброс");
                addButtonPair(list,
                    { text: "🔄 Сброс сессии", bg: "#1E293B", stroke: "#475569", onClick: () => runAction(() => {
                        for (let k in state.stats) state.stats[k] = 0;
                        state.autoFarmElapsedMs = state.eventElapsedMs = state.sleepElapsedMs = 0;
                        Hud.updateTelemetry();
                        toast("Сессия обнулена");
                    }) },
                    { text: "📍 Позиции HUD", bg: "#1E293B", stroke: "#475569", onClick: () => runAction(() => {
                        Storage.resetAllHudPos();
                        Hud.applyLayout();
                        toast("Позиции панелей сброшены");
                    }) }
                );
                addCardRow(list, {
                    icon: "♻", title: "Сбросить настройки профиля",
                    subtitle: "«" + Storage.getActiveProfile().name + "» к заводским",
                    onClick: () => runAction(() => {
                        if (confirmMsg("Сброс профиля", "Сбросить настройки профиля по умолчанию?")) {
                            Storage.resetActiveConfig();
                            Hud.updateCurtainBtn();
                            Hud.updateTelemetry();
                            toast("Сброшено");
                        }
                    })
                });
                addCardRow(list, {
                    icon: "🗑", title: "Очистить статистику за всё время",
                    subtitle: "Необратимо обнуляет общие счётчики",
                    titleColor: "#FCA5A5", stroke: "#7F1D1D",
                    onClick: () => runAction(() => {
                        if (confirmMsg("Очистка", "Очистить общую статистику за всё время?")) {
                            Storage.resetLifetime();
                            Hud.updateTelemetry();
                            toast("Очищено");
                        }
                    })
                });
            }
        };
    }

    function activateProfile(prof) {
        Storage.setActiveProfile(prof);
        state.sleepElapsedMs = 0;
        Hud.updateCurtainBtn();
        Engine.switchMode(prof.mode || "AUTO", true);
        toast("Профиль: " + prof.name);
    }

    function screenEditProfile(prof) {
        return {
            title: prof.name,
            crumb: "Профили › Управление",
            render: (list) => {
                let mm = MODE_META[prof.mode] || MODE_META.AUTO;
                let isActive = (prof.id === Storage.getActiveId());
                addInfoBox(list, [
                    { text: (isActive ? "✅ Активный профиль" : "▫ Неактивный профиль"), bold: true, color: isActive ? "#34D399" : "#94A3B8", size: 10.5 },
                    { text: "Стартовый режим: " + mm.label, color: mm.color, size: 10.5 }
                ], "#0F172A", isActive ? "#10B981" : "#334155");

                if (!isActive) {
                    addCardRow(list, {
                        icon: "▶", title: "Активировать профиль", bg: "#064E3B", stroke: "#10B981",
                        onClick: () => runAction(() => { activateProfile(prof); })
                    });
                }
                addValueRow(list, "🎮", "Стартовый режим", "Включается при активации", mm.label, mm.color, () => {
                    let v = pickOption("Стартовый режим", [
                        { value: "FARM", label: "💣 Фарм" },
                        { value: "CHARGE", label: "⚡ Зарядка" },
                        { value: "AUTO", label: "🔄 Авто-цикл" },
                        { value: "EVENT", label: "🎄 Ивент" },
                        { value: "HOLD", label: "✋ Удержание" }
                    ], prof.mode);
                    if (v) {
                        prof.mode = v;
                        Storage.saveProfiles();
                        if (prof.id === Storage.getActiveId()) Engine.switchMode(prof.mode, true);
                    }
                });
                addCardRow(list, {
                    icon: "⚙", title: "Настроить параметры",
                    onClick: () => {
                        if (prof.id !== Storage.getActiveId()) activateProfile(prof);
                        pushScreen(screenRoot());
                    }
                });
                addCardRow(list, {
                    icon: "💾", title: "Сохранить текущие настройки сюда",
                    onClick: () => runAction(() => {
                        if (confirmMsg(prof.name, "Перезаписать профиль текущими настройками?")) {
                            prof.settings = Storage.cloneSettings(config);
                            prof.mode = state.currentMode;
                            Storage.saveProfiles();
                            toast("Обновлено");
                        }
                    })
                });
                addButtonPair(list,
                    { text: "🏷 Переименовать", bg: "#1E293B", onClick: () => runAction(() => {
                        let n = promptText("Новое название", prof.name);
                        if (n && n.trim()) {
                            prof.name = n.trim();
                            Storage.saveProfiles();
                            Hud.updateTelemetry();
                            replaceTop(screenEditProfile(prof));
                        }
                    }, true) },
                    { text: "📋 Дублировать", bg: "#1E293B", onClick: () => runAction(() => {
                        let cn = promptText("Название копии", prof.name + " (копия)");
                        if (cn && cn.trim()) {
                            Storage.getProfiles().push({
                                id: "prof_" + Date.now(), name: cn.trim(), mode: prof.mode,
                                settings: Storage.cloneSettings(prof.settings)
                            });
                            Storage.saveProfiles();
                            toast("Создана копия");
                        }
                    }) }
                );
                addCardRow(list, {
                    icon: "🗑", title: "Удалить профиль",
                    titleColor: "#FCA5A5", stroke: "#7F1D1D",
                    onClick: () => runAction(() => {
                        let all = Storage.getProfiles();
                        if (all.length <= 1) return toast("Нельзя удалить последний профиль!");
                        if (confirmMsg("Удаление", "Удалить «" + prof.name + "»?")) {
                            all.splice(all.indexOf(prof), 1);
                            if (prof.id === Storage.getActiveId()) activateProfile(all[0]);
                            else Storage.saveProfiles();
                            navStack.pop();
                        }
                    })
                });
            }
        };
    }

    function screenProfiles() {
        return {
            title: "Профили",
            crumb: "Активен: " + Storage.getActiveProfile().name,
            render: (list) => {
                let all = Storage.getProfiles();
                for (let i = 0; i < all.length; i++) {
                    let p = all[i];
                    let isAct = (p.id === Storage.getActiveId());
                    let mm = MODE_META[p.mode] || MODE_META.AUTO;
                    addCardRow(list, {
                        icon: isAct ? "✅" : "▫",
                        title: p.name,
                        subtitle: isAct ? "Используется сейчас" : "Нажми, чтобы открыть",
                        badgeText: mm.label,
                        badgeFg: mm.color,
                        badgeBg: mm.bg,
                        badgeStroke: mm.stroke,
                        bg: isAct ? "#0C211C" : "#131C2E",
                        stroke: isAct ? "#10B981" : "#243044",
                        onClick: () => pushScreen(screenEditProfile(p))
                    });
                }
                addDivider(list);
                addButtonPair(list,
                    { text: "➕ Создать", bg: "#064E3B", stroke: "#10B981", onClick: () => runAction(() => {
                        let n = promptText("Новый профиль", "⭐ Мой профиль");
                        if (n && n.trim()) {
                            let np = { id: "prof_" + Date.now(), name: n.trim(), mode: state.currentMode, settings: Storage.cloneSettings(config) };
                            Storage.getProfiles().push(np);
                            activateProfile(np);
                        }
                    }) },
                    { text: "♻ 4 шаблона", bg: "#1E293B", stroke: "#475569", onClick: () => runAction(() => {
                        if (confirmMsg("Шаблоны", "Добавить 4 стартовых профиля?")) {
                            let st = Storage.createStarters();
                            let arr = Storage.getProfiles();
                            for (let i = 0; i < st.length; i++) {
                                st[i].id = "prof_" + Date.now() + "_" + i;
                                arr.push(st[i]);
                            }
                            Storage.saveProfiles();
                        }
                    }) }
                );
            }
        };
    }

    function screenRoot() {
        return {
            title: "авто бомбы " + C.APP_VERSION,
            crumb: Device.getDeviceLabel() + " · " + Device.getWidth() + "×" + Device.getHeight(),
            render: (list) => {
                let b = getBatteryInfo();
                let batTxt = b.known ? ((b.charging ? "⚡" : "🔋") + b.pct + "%") : "";
                let mm = MODE_META[state.currentMode] || MODE_META.AUTO;

                addInfoBox(list, [
                    { text: "📌 " + Storage.getActiveProfile().name + "   " + mm.label + (batTxt ? ("   " + batTxt) : ""), bold: true, color: "#F8FAFC", size: 11 },
                    { text: "⏱ " + formatDuration(state.stats.activeMs / 1000) + "   💣" + state.stats.farmThrows + "  ⚡" + state.stats.chargeCycles + "  🪲" + state.stats.lootbugs + "  🎁" + state.stats.freebies, color: "#94A3B8", size: 9.5 }
                ], "#0F172A", "#334155");

                addCardRow(list, {
                    icon: "🔍", title: "Быстрый поиск настройки",
                    subtitle: "Например: бомба, кирка, олед, жуки, сон, wiggle...",
                    bg: "#0F1B2D", stroke: "#334155",
                    onClick: () => runAction(() => {
                        let q = promptText("Поиск по настройкам", "");
                        if (q && q.trim()) {
                            ui.run(() => pushScreen(screenSearchResults(q)));
                        }
                    }, true)
                });

                addSection(list, "Режимы работы");
                addTileGrid(list, [
                    { icon: "💣", title: "Фарм", sub: "Бомбы и кирка", badge: config.farmBombMode === "CUSTOM" ? "СВОИ" : "T+P", bg: "#0D1A33", stroke: "#1D4ED8", badgeFg: "#93C5FD", onClick: () => pushScreen(screenCategory("FARM", "Фарм")) },
                    { icon: "⚡", title: "Зарядка и Авто", sub: "Комбо и магниты", badge: config.autoFarmMinutes + "м", bg: "#1B1233", stroke: "#6D28D9", badgeFg: "#C4B5FD", onClick: () => pushScreen(screenCategory("CHARGE", "Зарядка и Авто")) },
                    { icon: "✋", title: "Удержание", sub: holdTargetLabel(), badge: config.holdWiggleEnabled ? "WIGGLE" : config.holdMethod, bg: "#271409", stroke: "#C2410C", badgeFg: "#FDBA74", onClick: () => pushScreen(screenCategory("HOLD", "Удержание")) },
                    { icon: "🎄", title: "Ивент", sub: "Руды и гибрид", badge: config.eventHybridBombMinutes > 0 ? (config.eventHybridBombMinutes + "м") : "24/7", bg: "#2B0C1B", stroke: "#9D174D", badgeFg: "#F9A8D4", onClick: () => pushScreen(screenCategory("EVENT", "Ивент")) }
                ]);

                addSection(list, "Система и автоматизация");
                addTileGrid(list, [
                    { icon: "🎁", title: "Freebies и Жуки", sub: "Магазин и Lootbug", badge: config.freebieCheckIntervalSec + "с", bg: "#0A2220", stroke: "#0F766E", badgeFg: "#5EEAD4", onClick: () => pushScreen(screenCategory("SMART", "Freebies и Жуки")) },
                    { icon: "🛡", title: "Экран и OLED", sub: "Шторка, разброс, сон", badge: config.oledCurtainEnabled ? (config.oledCurtainOpacity + "%") : "ВЫКЛ", bg: "#15172E", stroke: "#4338CA", badgeFg: "#A5B4FC", onClick: () => pushScreen(screenCategory("SCREEN", "Экран и OLED")) },
                    { icon: "🎛", title: "Профили", sub: Storage.getActiveProfile().name, badge: Storage.getProfiles().length + " шт.", onClick: () => pushScreen(screenProfiles()) },
                    { icon: "📱", title: "Устройство", sub: Device.getWidth() + "×" + Device.getHeight(), badge: Device.getCalibratedCount() + " тч.", onClick: () => pushScreen(screenDevice()) },
                    { icon: "🧪", title: "Отладка", sub: state.debugDryRun ? "Dry Run ВКЛ" : "Зоны и Notices", badge: state.debugOverlayEnabled ? "ВКЛ" : "ВЫКЛ", badgeFg: state.debugOverlayEnabled ? "#FBBF24" : "#94A3B8", onClick: () => pushScreen(screenDebug()) },
                    { icon: "📊", title: "Статистика", sub: "Сводка и бэкап JSON", badge: formatDuration(state.stats.activeMs / 1000).substring(0, 5), onClick: () => pushScreen(screenStats()) }
                ]);

                if (ownerMenuEntry) {
                    addSection(list, "Эксклюзив владельца");
                    addCardRow(list, {
                        icon: "⭐", title: ownerMenuEntry.title || "Мои эксклюзивы",
                        subtitle: "Приватный модуль private/owner.js",
                        bg: "#261B06", stroke: "#D97706", titleColor: "#FDE68A",
                        onClick: () => {
                            if (typeof ownerMenuEntry.screen === "function") {
                                pushScreen(ownerMenuEntry.screen());
                            } else if (typeof ownerMenuEntry.open === "function") {
                                runAction(() => { withNativeDialog(() => ownerMenuEntry.open()); });
                            }
                        }
                    });
                }
            }
        };
    }

    function screenExitConfirm() {
        return {
            title: "Выход из скрипта",
            crumb: "Итоги текущей сессии",
            render: (list) => {
                let s = state.stats, l = lifetimeStats;
                addInfoBox(list, [
                    { text: "📌 " + Storage.getActiveProfile().name + " · ⏱ " + formatDuration(s.activeMs / 1000), bold: true, color: "#F8FAFC", size: 11 },
                    { text: "Сессия: 💣" + s.farmThrows + " (⛏" + s.farmFinished + ") · ⚡" + s.chargeCycles + " · ✋" + s.holdCycles + " · 🪲" + s.lootbugs + " · 🎁" + s.freebies, color: "#CBD5E1", size: 10 },
                    { text: "Всего: ⏱ " + formatDuration(l.totalMs / 1000) + " · 💣" + l.farmThrows + " · ⚡" + l.chargeCycles + " · 🪲" + l.lootbugs + " · 🎁" + l.freebies, color: "#94A3B8", size: 9.5 }
                ], "#0F172A", "#334155");

                addButtonPair(list,
                    { text: "Остаться", bg: "#1E293B", stroke: "#475569", onClick: () => closeMenu() },
                    { text: "✖ Выйти", bg: "#7F1D1D", stroke: "#DC2626", onClick: () => { closeMenu(); Engine.exitApp(); } }
                );
            }
        };
    }

    function openWithScreen(screenFn) {
        if (state.isMenuOpen) return;
        state.isMenuOpen = true;
        Engine.setPaused(true);
        ensureWindow();
        navStack = [];
        pushScreen(screenFn());
    }

    return {
        setOwnerMenu: function(title, openFn) {
            ownerMenuEntry = (typeof openFn === "function") ? { title: title, open: openFn } : null;
        },
        setOwnerScreen: function(title, screenFn) {
            ownerMenuEntry = (typeof screenFn === "function") ? { title: title, screen: screenFn } : null;
        },
        ui: {
            addSection: addSection,
            addDivider: addDivider,
            addCardRow: addCardRow,
            addToggleRow: addToggleRow,
            addValueRow: addValueRow,
            addInfoBox: addInfoBox,
            addButtonPair: addButtonPair,
            pushScreen: pushScreen,
            runAction: runAction,
            withNativeDialog: withNativeDialog,
            confirmMsg: confirmMsg,
            promptText: promptText
        },
        openRoot: () => openWithScreen(screenRoot),
        openProfiles: () => openWithScreen(screenProfiles),
        openExitConfirm: () => {
            if (state.stats.activeMs <= 5000) {
                Engine.exitApp();
                return;
            }
            openWithScreen(screenExitConfirm);
        },
        statsReport: statsReport
    };
})();

module.exports = Menus;