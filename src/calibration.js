// Интерактивный мастер калибровки точек касания (Calibration)

const C = require("./constants.js");
const state = require("./state.js");
const applyFullscreenWindowFlags = require("./utils.js").applyFullscreenWindowFlags;
const setRoundedBg = require("./utils.js").setRoundedBg;
const Device = require("./device.js");

const Calibration = (function() {
    const POINT_LABELS = {
        tabBombs:            "Вкладка бомб (справа от панели)",
        tabItems:            "Вкладка предметов (справа ниже)",
        fireModeToggle:      "Иконка режима огня (черепаха/гриб/кролик)",
        actionButton:        "Кнопка FIRE (выстрел)",
        mineCenter:          "Центр шахты (удар кирки)",
        transmuterBomb:      "Transmuter Bomb (7-я во 2-м ряду)",
        veinmorpherBomb:     "Veinmorpher Bomb (5-я в 1-м ряду)",
        normalBomb:          "Обычная бомба (1-я во 2-м ряду)",
        chainBomb:           "Chain Bomb / цепная (2-я во 2-м ряду)",
        expBomb:             "EXP Bomb / опыта (4-я во 2-м ряду)",
        megaBomb:            "Mega Bomb / мега (5-я во 2-м ряду)",
        bombOfPlenty:        { text: "Bomb of Plenty (3-я во 2-м ряду)" },
        gemBomb:             "Gem Bomb (1-я в 1-м ряду)",
        cherryBomb:          "Cherry Bomb (2-я в 1-м ряду)",
        batteryBomb:         "Battery Bomb (3-я в 1-м ряду)",
        d20Bomb:             "D20 Bomb (4-я в 1-м ряду)",
        infinityBomb:        "Infinity Bomb (6-я во 2-м ряду)",
        chargeMagnet:        "Charge Magnet (во вкладке предметов)",
        shopButton:          "Кнопка Магазина (внизу справа)",
        shopCloseX:          "Крестик X закрытия Магазина",
        lootbugSpot:         "Место появления жука (Lootbug)",
        lootbugBuyChecked:   "Кнопка Buy Checked (в окне жука)",
        lootbugCloseBotX:    "Нижний X закрытия окна жука",
        lootbugCloseTopX:    "Верхний X закрытия окна жука",
        eventButton:         "Кнопка входа в Ивент",
        eventCloseX:         "Крестик X закрытия Ивента",
        eventTabFight:       "Вкладка Fight в Ивенте",
        eventSeasonalToggle: "Стрелка сворачивания Seasonal"
    };

    const QUICK_KEYS = [
        "tabBombs", "fireModeToggle", "actionButton", "mineCenter",
        "transmuterBomb", "bombOfPlenty", "shopButton", "shopCloseX"
    ];

    const FULL_KEYS = [
        "tabBombs", "tabItems", "fireModeToggle", "actionButton", "mineCenter",
        "gemBomb", "cherryBomb", "batteryBomb", "d20Bomb",
        "bombOfPlenty", "infinityBomb", "transmuterBomb", "chargeMagnet",
        "shopButton", "shopCloseX",
        "lootbugSpot", "lootbugBuyChecked", "lootbugCloseBotX", "lootbugCloseTopX"
    ];

    function getLabel(key) {
        let v = POINT_LABELS[key];
        if (!v) return key;
        return (typeof v === "string") ? v : v.text;
    }

    let activeWin = null;

    function closeActive() {
        if (activeWin) {
            try { activeWin.close(); } catch (e) {}
            activeWin = null;
        }
        state.isCalibrating = false;
    }

    function runSequence(keys, onDone) {
        if (state.isCalibrating || !keys || !keys.length) return;
        state.isCalibrating = true;

        let idx = 0;
        let savedCount = 0;
        let finished = false;
        let tapMarker = null;

        let pCross = new android.graphics.Paint();
        pCross.setAntiAlias(true);
        pCross.setStyle(android.graphics.Paint.Style.STROKE);
        pCross.setStrokeWidth(4);
        pCross.setColor(colors.parseColor("#38BDF8"));

        let pCur = new android.graphics.Paint();
        pCur.setAntiAlias(true);
        pCur.setStyle(android.graphics.Paint.Style.STROKE);
        pCur.setStrokeWidth(3);
        pCur.setColor(colors.parseColor("#FACC15"));

        let pText = new android.graphics.Paint();
        pText.setAntiAlias(true);
        pText.setTextSize(26);
        pText.setFakeBoldText(true);
        pText.setColor(colors.parseColor("#FACC15"));

        let locArr = java.lang.reflect.Array.newInstance(java.lang.Integer.TYPE, 2);

        let win = floaty.rawWindow(
            <frame id="calRoot" w="*" h="*" bg="#33000000">
                <canvas id="calCanvas" w="*" h="*"/>
                <vertical id="calPanel" w="*" padding="10dp" marginTop="36dp" marginLeft="10dp" marginRight="10dp" layout_gravity="top">
                    <text id="calTitle" text="Калибровка" textSize="14sp" textColor="#FFFFFF" textStyle="bold"/>
                    <text id="calDesc" text="Нажмите точно на нужную кнопку игры" textSize="12sp" textColor="#CBD5E1" marginTop="2dp" marginBottom="6dp"/>
                    <horizontal w="*" gravity="center_vertical">
                        <button id="calSkip" text="Пропустить" textSize="11sp" textColor="#FFFFFF" layout_weight="1" h="34dp" marginRight="4dp"/>
                        <button id="calResetPt" text="Авто-точка" textSize="11sp" textColor="#FFFFFF" layout_weight="1" h="34dp" marginRight="4dp"/>
                        <button id="calDone" text="Готово" textSize="11sp" textColor="#FFFFFF" layout_weight="1" h="34dp"/>
                    </horizontal>
                </vertical>
            </frame>
        );
        activeWin = win;
        win.setSize(C.SCREEN_W, C.SCREEN_H);
        win.setPosition(0, 0);
        win.setTouchable(true);
        applyFullscreenWindowFlags(win.calRoot);

        function finish() {
            if (finished) return;
            finished = true;
            closeActive();
            toast("Калибровка завершена (сохранено: " + savedCount + ")");
            if (typeof onDone === "function") {
                try { onDone(savedCount); } catch (e) {}
            }
        }

        function updateHeader() {
            let key = keys[idx];
            let cur = Device.getCoord(key);
            let mark = Device.isPointCalibrated(key) ? " [своя]" : " [авто]";
            ui.run(() => {
                try {
                    win.calTitle.setText("🎯 " + (idx + 1) + "/" + keys.length + ": " + getLabel(key));
                    win.calDesc.setText("Текущая точка: " + cur.x + ", " + cur.y + mark + " — тапни по кнопке ниже");
                } catch (e) {}
            });
        }

        ui.run(() => {
            try {
                setRoundedBg(win.calPanel, "#E60F172A", 12, "#38BDF8");
                setRoundedBg(win.calSkip, "#334155", 8);
                setRoundedBg(win.calResetPt, "#475569", 8);
                setRoundedBg(win.calDone, "#059669", 8);

                win.calCanvas.setMaxFps(15);
                win.calCanvas.on("draw", function(canvas) {
                    try {
                        canvas.drawColor(0, android.graphics.PorterDuff.Mode.CLEAR);
                        if (idx >= keys.length) return;
                        win.calCanvas.getLocationOnScreen(locArr);
                        let ox = locArr[0] || 0;
                        let oy = locArr[1] || 0;
                        let cur = Device.getCoord(keys[idx]);
                        let cx = cur.x - ox;
                        let cy = cur.y - oy;
                        canvas.drawCircle(cx, cy, 26, pCur);
                        canvas.drawLine(cx - 40, cy, cx + 40, cy, pCur);
                        canvas.drawLine(cx, cy - 40, cx, cy + 40, pCur);
                        canvas.drawText("авто", cx + 32, cy - 16, pText);

                        if (tapMarker && (Date.now() - tapMarker.at < 450)) {
                            let mx = tapMarker.x - ox;
                            let my = tapMarker.y - oy;
                            canvas.drawCircle(mx, my, 32, pCross);
                            canvas.drawLine(mx - 48, my, mx + 48, my, pCross);
                            canvas.drawLine(mx, my - 48, mx, my + 48, pCross);
                        }
                    } catch (e) {}
                });
            } catch (e) {}
        });

        win.calSkip.click(() => {
            idx++;
            if (idx >= keys.length) finish();
            else updateHeader();
        });

        win.calResetPt.click(() => {
            Device.clearPoint(keys[idx]);
            toast("Точка возвращена на авторасчёт");
            updateHeader();
        });

        win.calDone.click(() => finish());

        win.calCanvas.setOnTouchListener((v, ev) => {
            if (ev.getAction() === ev.ACTION_UP && idx < keys.length) {
                let rx = Math.round(ev.getRawX());
                let ry = Math.round(ev.getRawY());
                let key = keys[idx];
                Device.setPoint(key, rx, ry);
                savedCount++;
                tapMarker = { x: rx, y: ry, at: Date.now() };
                toast(key + " → " + rx + ", " + ry);
                idx++;
                if (idx >= keys.length) {
                    setTimeout(finish, 300);
                } else {
                    updateHeader();
                }
            }
            return true;
        });

        updateHeader();
    }

    return {
        getAllKeys: () => Object.keys(C.BASE_COORDS),
        getLabel: getLabel,
        startQuick: (onDone) => runSequence(QUICK_KEYS, onDone),
        startFull: (onDone) => runSequence(FULL_KEYS, onDone),
        startSingle: (key, onDone) => runSequence([key], onDone),
        close: closeActive
    };
})();

module.exports = Calibration;