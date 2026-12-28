// Визуальный слой отладки поверх экрана (DebugOverlay) — оптимизирован под минимум аллокаций

const C = require("./constants.js");
const state = require("./state.js");
const config = require("./storage.js").config;
const applyFullscreenWindowFlags = require("./utils.js").applyFullscreenWindowFlags;

const DebugOverlay = (function() {
    let win = null;
    let tempHidden = false;
    let lastClick = null;
    let detectedOreMap = {};
    let statusLine = "Ожидание проверки экрана...";

    const CLR = {
        badgeBg:     colors.parseColor("#CC0F172A"),
        badgeStroke: colors.parseColor("#38BDF8"),
        amber:       colors.parseColor("#FBBF24"),
        sky:         colors.parseColor("#38BDF8"),
        pink:        colors.parseColor("#EC4899"),
        pinkLight:   colors.parseColor("#F472B6"),
        red:         colors.parseColor("#F87171"),
        redHot:      colors.parseColor("#EF4444"),
        orange:      colors.parseColor("#FB923C"),
        purple:      colors.parseColor("#A855F7"),
        purpleLight: colors.parseColor("#C084FC"),
        green:       colors.parseColor("#22C55E"),
        greenLight:  colors.parseColor("#4ADE80"),
        slate:       colors.parseColor("#64748B"),
        slateLight:  colors.parseColor("#94A3B8"),
        blue:        colors.parseColor("#60A5FA"),
        yellow:      colors.parseColor("#FACC15"),
        fuchsia:     colors.parseColor("#E879F9"),
        teal:        colors.parseColor("#2DD4BF"),
        lime:        colors.parseColor("#A3E635")
    };

    const COORDS = C.COORDS;
    const EVENT_POINTS = [
        { pt: COORDS.eventButton,         label: "Event",    clr: CLR.pink },
        { pt: COORDS.eventCloseX,         label: "CloseX",   clr: CLR.red },
        { pt: COORDS.eventTabFight,       label: "Fight",    clr: CLR.pinkLight },
        { pt: COORDS.eventSeasonalToggle, label: "Seasonal", clr: CLR.orange }
    ];
    const EVENT_BOXES = [
        { x1: 115, y1: 2740, x2: 175, y2: 2795, label: "FightZone",    clr: CLR.purple },
        { x1: 480, y1: 740,  x2: 920, y2: 1120, label: "SeasonalBody", clr: CLR.orange }
    ];
    const HOLD_POINTS = [
        { pt: COORDS.mineCenter,   label: "Кирка",   clr: CLR.sky },
        { pt: COORDS.actionButton, label: "FIRE!",   clr: CLR.red },
        { pt: COORDS.lootbugSpot,  label: "Жук",     clr: CLR.lime },
        { pt: COORDS.shopButton,   label: "Магазин", clr: CLR.teal }
    ];
    const MAIN_POINTS = [
        { pt: COORDS.mineCenter,     label: "Кирка",      clr: CLR.sky },
        { pt: COORDS.transmuterBomb, label: "Transmuter", clr: CLR.blue },
        { pt: COORDS.bombOfPlenty,   label: "Plenty",     clr: CLR.blue },
        { pt: COORDS.gemBomb,        label: "Gem",        clr: CLR.purpleLight },
        { pt: COORDS.cherryBomb,     label: "Cherry",     clr: CLR.pinkLight },
        { pt: COORDS.batteryBomb,    label: "Battery",    clr: CLR.greenLight },
        { pt: COORDS.d20Bomb,        label: "D20",        clr: CLR.amber },
        { pt: COORDS.infinityBomb,   label: "Infinity",   clr: CLR.fuchsia },
        { pt: COORDS.chargeMagnet,   label: "Magnet",     clr: CLR.teal },
        { pt: COORDS.tabBombs,       label: "TabBombs",   clr: CLR.slateLight },
        { pt: COORDS.tabItems,       label: "TabItems",   clr: CLR.slateLight },
        { pt: COORDS.fireModeToggle, label: "FireToggle", clr: CLR.yellow },
        { pt: COORDS.actionButton,   label: "FIRE!",      clr: CLR.red },
        { pt: COORDS.lootbugSpot,    label: "Жук",        clr: CLR.lime },
        { pt: COORDS.shopButton,     label: "Магазин",    clr: CLR.teal }
    ];
    const MAIN_BOXES = [
        { x1: 1050, y1: 2635, x2: 1105, y2: 2675, label: "FireIcon",  clr: CLR.yellow },
        { x1: 1018, y1: 2648, x2: 1128, y2: 2664, label: "BombTab",   clr: CLR.red },
        { x1: 1170, y1: 3015, x2: 1250, y2: 3035, label: "Freebie",   clr: CLR.teal },
        { x1: 1135, y1: 420,  x2: 1315, y2: 2730, label: "ClaimScan", clr: CLR.green }
    ];
    const EVENT_COLS = [360, 1080];

    let pCircle = new android.graphics.Paint();
    pCircle.setAntiAlias(true);
    pCircle.setStyle(android.graphics.Paint.Style.STROKE);
    pCircle.setStrokeWidth(3);

    let pFill = new android.graphics.Paint();
    pFill.setAntiAlias(true);
    pFill.setStyle(android.graphics.Paint.Style.FILL);

    let pText = new android.graphics.Paint();
    pText.setAntiAlias(true);
    pText.setTextSize(26);
    pText.setFakeBoldText(true);

    let pBadge = new android.graphics.Paint();
    pBadge.setAntiAlias(true);
    pBadge.setStyle(android.graphics.Paint.Style.FILL);
    pBadge.setColor(CLR.badgeBg);

    let pBadgeStroke = new android.graphics.Paint();
    pBadgeStroke.setAntiAlias(true);
    pBadgeStroke.setStyle(android.graphics.Paint.Style.STROKE);
    pBadgeStroke.setStrokeWidth(2);
    pBadgeStroke.setColor(CLR.badgeStroke);

    let badgeRect = new android.graphics.RectF();
    let locArr = java.lang.reflect.Array.newInstance(java.lang.Integer.TYPE, 2);
    let customPt = { x: 0, y: 0 };

    function drawPoint(canvas, ox, oy, pt, label, colorInt) {
        let x = pt.x - ox, y = pt.y - oy;
        pCircle.setColor(colorInt);
        canvas.drawCircle(x, y, 16, pCircle);
        pFill.setColor(colorInt);
        canvas.drawCircle(x, y, 5, pFill);
        if (label) {
            pText.setColor(colorInt);
            pText.setTextSize(22);
            canvas.drawText(label, x + 20, y + 8, pText);
        }
    }

    function drawBox(canvas, ox, oy, x1, y1, x2, y2, label, colorInt) {
        pCircle.setColor(colorInt);
        canvas.drawRect(x1 - ox, y1 - oy, x2 - ox, y2 - oy, pCircle);
        if (label) {
            pText.setColor(colorInt);
            pText.setTextSize(22);
            canvas.drawText(label, x1 - ox + 6, y1 - oy - 8, pText);
        }
    }

    function createWin() {
        if (win) return;
        win = floaty.rawWindow(<frame id="dbgWrap" w="*" h="*"><canvas id="dbgCanvas" w="*" h="*"/></frame>);
        win.setSize(C.SCREEN_W, C.SCREEN_H);
        win.setPosition(0, 0);
        win.setTouchable(false);
        applyFullscreenWindowFlags(win.dbgWrap);

        ui.run(() => {
            try {
                win.dbgCanvas.setMaxFps(10);
                win.dbgCanvas.on("draw", function(canvas) {
                    try {
                        canvas.drawColor(0, android.graphics.PorterDuff.Mode.CLEAR);
                        if (!state.debugOverlayEnabled || tempHidden) return;

                        win.dbgCanvas.getLocationOnScreen(locArr);
                        let ox = locArr[0] || 0;
                        let oy = locArr[1] || 0;

                        let bx1 = 40 - ox, by1 = 155 - oy, bx2 = 1400 - ox, by2 = 235 - oy;
                        badgeRect.set(bx1, by1, bx2, by2);
                        canvas.drawRoundRect(badgeRect, 14, 14, pBadge);
                        canvas.drawRoundRect(badgeRect, 14, 14, pBadgeStroke);
                        pText.setColor(state.debugDryRun ? CLR.amber : CLR.sky);
                        pText.setTextSize(26);
                        canvas.drawText((state.debugDryRun ? "[ТЕСТ БЕЗ КЛИКОВ] " : "[ОТЛАДКА] ") + statusLine,
                            bx1 + 18, by1 + 50, pText);

                        if (state.currentMode === "EVENT") {
                            for (let i = 0; i < EVENT_POINTS.length; i++) {
                                let p = EVENT_POINTS[i];
                                drawPoint(canvas, ox, oy, p.pt, p.label, p.clr);
                            }
                            for (let i = 0; i < EVENT_BOXES.length; i++) {
                                let b = EVENT_BOXES[i];
                                drawBox(canvas, ox, oy, b.x1, b.y1, b.x2, b.y2, b.label, b.clr);
                            }
                            for (let ci = 0; ci < EVENT_COLS.length; ci++) {
                                let cx = EVENT_COLS[ci];
                                for (let r = 0; r < 11; r++) {
                                    let cy = 862 + r * 138;
                                    let isOre = !!detectedOreMap[cx + "_" + cy];
                                    drawBox(canvas, ox, oy, cx - 30, cy - 30, cx + 30, cy + 30,
                                        isOre ? "РУДА" : "", isOre ? CLR.green : CLR.slate);
                                }
                            }
                        } else if (state.currentMode === "HOLD") {
                            for (let i = 0; i < HOLD_POINTS.length; i++) {
                                let p = HOLD_POINTS[i];
                                drawPoint(canvas, ox, oy, p.pt, p.label, p.clr);
                            }
                            if (config.holdTarget === "CUSTOM") {
                                customPt.x = config.holdCustomX;
                                customPt.y = config.holdCustomY;
                                drawPoint(canvas, ox, oy, customPt, "HoldTarget", CLR.orange);
                            }
                        } else {
                            for (let i = 0; i < MAIN_POINTS.length; i++) {
                                let p = MAIN_POINTS[i];
                                drawPoint(canvas, ox, oy, p.pt, p.label, p.clr);
                            }
                            for (let i = 0; i < MAIN_BOXES.length; i++) {
                                let b = MAIN_BOXES[i];
                                drawBox(canvas, ox, oy, b.x1, b.y1, b.x2, b.y2, b.label, b.clr);
                            }
                        }

                        if (lastClick) {
                            let elapsed = Date.now() - lastClick.at;
                            if (elapsed < 750) {
                                let r = 18 + Math.round((elapsed / 750) * 34);
                                let clr = lastClick.dry ? CLR.amber : CLR.redHot;
                                pCircle.setColor(clr);
                                canvas.drawCircle(lastClick.x - ox, lastClick.y - oy, r, pCircle);
                                pText.setColor(clr);
                                pText.setTextSize(26);
                                canvas.drawText((lastClick.dry ? "◎ " : "⚡ ") + (lastClick.label || "Клик"),
                                    lastClick.x - ox + 26, lastClick.y - oy - 14, pText);
                            }
                        }
                    } catch (e) {}
                });
            } catch (e) {}
        });
    }

    function destroyWin() {
        if (!win) return;
        try { win.close(); } catch (e) {}
        win = null;
    }

    return {
        sync: function() {
            if (state.debugOverlayEnabled) createWin();
            else destroyWin();
        },
        isVisibleNow: function() {
            return !!win && state.debugOverlayEnabled && !tempHidden;
        },
        setTempHidden: function(hide) {
            tempHidden = hide;
            if (!win) return;
            ui.run(() => {
                try { win.dbgCanvas.setVisibility(hide ? 8 : 0); } catch (e) {}
            });
        },
        recordClick: function(x, y, label, dry) {
            if (!state.debugOverlayEnabled) return;
            lastClick = { x: x, y: y, label: label, at: Date.now(), dry: !!dry };
        },
        setStatus: function(txt) {
            statusLine = txt;
        },
        setDetectedOres: function(list) {
            let map = {};
            if (list) {
                for (let i = 0; i < list.length; i++) {
                    map[list[i].x + "_" + list[i].y] = true;
                }
            }
            detectedOreMap = map;
        },
        close: destroyWin
    };
})();

module.exports = DebugOverlay;
