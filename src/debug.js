// Визуальный слой отладки поверх экрана (DebugOverlay) — адаптивный под любые экраны

const C = require("./constants.js");
const state = require("./state.js");
const config = require("./storage.js").config;
const applyFullscreenWindowFlags = require("./utils.js").applyFullscreenWindowFlags;
const Device = require("./device.js");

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

    const EVENT_KEYS = [
        { key: "eventButton",         label: "Event",    clr: CLR.pink },
        { key: "eventCloseX",         label: "CloseX",   clr: CLR.red },
        { key: "eventTabFight",       label: "Fight",    clr: CLR.pinkLight },
        { key: "eventSeasonalToggle", label: "Seasonal", clr: CLR.orange }
    ];
    const HOLD_KEYS = [
        { key: "mineCenter",   label: "Кирка",   clr: CLR.sky },
        { key: "actionButton", label: "FIRE!",   clr: CLR.red },
        { key: "lootbugSpot",  label: "Жук",     clr: CLR.lime },
        { key: "shopButton",   label: "Магазин", clr: CLR.teal }
    ];
    const MAIN_KEYS = [
        { key: "mineCenter",     label: "Кирка",      clr: CLR.sky },
        { key: "transmuterBomb", label: "Transmuter", clr: CLR.blue },
        { key: "bombOfPlenty",   label: "Plenty",     clr: CLR.blue },
        { key: "gemBomb",        label: "Gem",        clr: CLR.purpleLight },
        { key: "cherryBomb",     label: "Cherry",     clr: CLR.pinkLight },
        { key: "batteryBomb",    label: "Battery",    clr: CLR.greenLight },
        { key: "d20Bomb",        label: "D20",        clr: CLR.amber },
        { key: "infinityBomb",   label: "Infinity",   clr: CLR.fuchsia },
        { key: "chargeMagnet",   label: "Magnet",     clr: CLR.teal },
        { key: "tabBombs",       label: "TabBombs",   clr: CLR.slateLight },
        { key: "tabItems",       label: "TabItems",   clr: CLR.slateLight },
        { key: "fireModeToggle", label: "FireToggle", clr: CLR.yellow },
        { key: "actionButton",   label: "FIRE!",      clr: CLR.red },
        { key: "lootbugSpot",    label: "Жук",        clr: CLR.lime },
        { key: "shopButton",     label: "Магазин",    clr: CLR.teal }
    ];

    const EVENT_COLS = [Device.mapX(360), Device.mapX(1080)];
    const EVENT_BOXES = [
        { x1: Device.mapX(115), y1: Device.mapY(2740, "BOTTOM"), x2: Device.mapX(175), y2: Device.mapY(2795, "BOTTOM"), label: "FightZone", clr: CLR.purple },
        { x1: Device.mapX(480), y1: Device.mapY(740, "TOP"),     x2: Device.mapX(920), y2: Device.mapY(1120, "TOP"),    label: "SeasonalBody", clr: CLR.orange }
    ];
    const MAIN_BOXES = [
        { x1: Device.mapX(1135), y1: Device.mapY(420, "TOP"), x2: Device.mapX(1315), y2: Device.mapY(2730, "BOTTOM"), label: "ClaimScan", clr: CLR.green }
    ];

    let pCircle = new android.graphics.Paint();
    pCircle.setAntiAlias(true);
    pCircle.setStyle(android.graphics.Paint.Style.STROKE);
    pCircle.setStrokeWidth(3);

    let pFill = new android.graphics.Paint();
    pFill.setAntiAlias(true);
    pFill.setStyle(android.graphics.Paint.Style.FILL);

    let pText = new android.graphics.Paint();
    pText.setAntiAlias(true);
    pText.setTextSize(Math.max(18, Device.scaleLen(24)));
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

    const ptR = Math.max(10, Device.scaleLen(16));
    const dotR = Math.max(3, Device.scaleLen(5));
    const txtSzPoint = Math.max(15, Device.scaleLen(21));
    const txtSzBadge = Math.max(18, Device.scaleLen(25));
    const oreHalf = Device.scaleLen(30);

    function drawPoint(canvas, ox, oy, pt, label, colorInt) {
        let x = pt.x - ox, y = pt.y - oy;
        pCircle.setColor(colorInt);
        canvas.drawCircle(x, y, ptR, pCircle);
        pFill.setColor(colorInt);
        canvas.drawCircle(x, y, dotR, pFill);
        if (label) {
            pText.setColor(colorInt);
            pText.setTextSize(txtSzPoint);
            canvas.drawText(label, x + ptR + 4, y + 7, pText);
        }
    }

    function drawBox(canvas, ox, oy, x1, y1, x2, y2, label, colorInt) {
        pCircle.setColor(colorInt);
        canvas.drawRect(x1 - ox, y1 - oy, x2 - ox, y2 - oy, pCircle);
        if (label) {
            pText.setColor(colorInt);
            pText.setTextSize(txtSzPoint);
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
                        let coords = Device.getCoords();
                        let s = Device.getScale();

                        let bx1 = Device.mapX(40) - ox;
                        let by1 = Device.mapY(155, "TOP") - oy;
                        let bx2 = Device.mapX(1400) - ox;
                        let by2 = Device.mapY(235, "TOP") - oy;
                        badgeRect.set(bx1, by1, bx2, by2);
                        canvas.drawRoundRect(badgeRect, 14, 14, pBadge);
                        canvas.drawRoundRect(badgeRect, 14, 14, pBadgeStroke);
                        pText.setColor(state.debugDryRun ? CLR.amber : CLR.sky);
                        pText.setTextSize(txtSzBadge);
                        canvas.drawText((state.debugDryRun ? "[ТЕСТ] " : "[ОТЛАДКА] ") + statusLine,
                            bx1 + 14, by1 + Math.round((by2 - by1) * 0.65), pText);

                        if (state.currentMode === "EVENT") {
                            for (let i = 0; i < EVENT_KEYS.length; i++) {
                                let p = EVENT_KEYS[i];
                                drawPoint(canvas, ox, oy, coords[p.key], p.label, p.clr);
                            }
                            for (let i = 0; i < EVENT_BOXES.length; i++) {
                                let b = EVENT_BOXES[i];
                                drawBox(canvas, ox, oy, b.x1, b.y1, b.x2, b.y2, b.label, b.clr);
                            }
                            let rowStart = Device.mapY(862, "TOP");
                            let rowStep = Math.round(138 * s);
                            for (let ci = 0; ci < EVENT_COLS.length; ci++) {
                                let cx = EVENT_COLS[ci];
                                for (let r = 0; r < 11; r++) {
                                    let cy = rowStart + r * rowStep;
                                    let isOre = !!detectedOreMap[cx + "_" + cy];
                                    drawBox(canvas, ox, oy, cx - oreHalf, cy - oreHalf, cx + oreHalf, cy + oreHalf,
                                        isOre ? "РУДА" : "", isOre ? CLR.green : CLR.slate);
                                }
                            }
                        } else if (state.currentMode === "HOLD") {
                            for (let i = 0; i < HOLD_KEYS.length; i++) {
                                let p = HOLD_KEYS[i];
                                drawPoint(canvas, ox, oy, coords[p.key], p.label, p.clr);
                            }
                            if (config.holdTarget === "CUSTOM") {
                                customPt.x = config.holdCustomX;
                                customPt.y = config.holdCustomY;
                                drawPoint(canvas, ox, oy, customPt, "HoldTarget", CLR.orange);
                            }
                        } else {
                            for (let i = 0; i < MAIN_KEYS.length; i++) {
                                let p = MAIN_KEYS[i];
                                drawPoint(canvas, ox, oy, coords[p.key], p.label, p.clr);
                            }
                            for (let i = 0; i < MAIN_BOXES.length; i++) {
                                let b = MAIN_BOXES[i];
                                drawBox(canvas, ox, oy, b.x1, b.y1, b.x2, b.y2, b.label, b.clr);
                            }
                            let fm = coords.fireModeToggle;
                            drawBox(canvas, ox, oy,
                                fm.x - Math.round(24 * s), fm.y - Math.round(35 * s),
                                fm.x + Math.round(31 * s), fm.y + Math.round(5 * s),
                                "FireIcon", CLR.yellow);
                            let sh = coords.shopButton;
                            drawBox(canvas, ox, oy,
                                sh.x - Math.round(39 * s), sh.y + Math.round(51 * s),
                                sh.x + Math.round(41 * s), sh.y + Math.round(71 * s),
                                "Freebie", CLR.teal);
                        }

                        if (lastClick) {
                            let elapsed = Date.now() - lastClick.at;
                            if (elapsed < 750) {
                                let r = ptR + Math.round((elapsed / 750) * Device.scaleLen(32));
                                let clr = lastClick.dry ? CLR.amber : CLR.redHot;
                                pCircle.setColor(clr);
                                canvas.drawCircle(lastClick.x - ox, lastClick.y - oy, r, pCircle);
                                pText.setColor(clr);
                                pText.setTextSize(txtSzBadge);
                                canvas.drawText((lastClick.dry ? "◎ " : "⚡ ") + (lastClick.label || "Клик"),
                                    lastClick.x - ox + ptR + 8, lastClick.y - oy - 12, pText);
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