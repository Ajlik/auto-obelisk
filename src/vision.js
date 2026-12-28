// Компьютерное зрение (Vision) — оптимизировано через Bitmap.getPixels для крупных зон

const C = require("./constants.js");
const state = require("./state.js");
const DebugOverlay = require("./debug.js");

const Vision = (function() {
    const COORDS = C.COORDS;

    function isRed(c) {
        return ((c >>> 16) & 0xFF) > 130 && ((c >>> 8) & 0xFF) < 55 && (c & 0xFF) < 65;
    }
    function isWhite(c) {
        return ((c >>> 16) & 0xFF) > 195 && ((c >>> 8) & 0xFF) > 205 && (c & 0xFF) > 215;
    }
    function isDark(c) {
        return ((c >>> 16) & 0xFF) < 35 && ((c >>> 8) & 0xFF) < 35 && (c & 0xFF) < 35;
    }
    function isCharcoal(c) {
        let r = (c >>> 16) & 0xFF, g = (c >>> 8) & 0xFF, b = c & 0xFF;
        return r >= 15 && r <= 45 && g >= 15 && g <= 45 && b >= 20 && b <= 55;
    }
    function isClaimGreen(c) {
        let r = (c >>> 16) & 0xFF, g = (c >>> 8) & 0xFF, b = c & 0xFF;
        return r < 75 && g > 145 && b < 115 && (g - r) > 85;
    }

    // Переиспользуемые буферы int[] для массового чтения пикселей без накладных расходов JS <-> Java
    const CLAIM_X0 = 1135, CLAIM_Y0 = 420, CLAIM_W = 196, CLAIM_H = 2351; // 1135..1330, 420..2770
    const STRIP_X0 = 28,   STRIP_W = 1385, STRIP_STEP = 320, STRIP_MARGIN = 28, STRIP_MAX_H = 384;
    let claimBuf = null;
    let stripBuf = null;

    function getBitmapSafe(img) {
        try {
            let bmp = img && img.getBitmap ? img.getBitmap() : null;
            if (bmp && !bmp.isRecycled()) return bmp;
        } catch (e) {}
        return null;
    }

    function isBombTabOpen(img) {
        if (!img) return false;
        return isRed(images.pixel(img, 1025, 2655)) || isRed(images.pixel(img, 1120, 2655));
    }

    function detectFireMode(img) {
        if (!isBombTabOpen(img)) return "UNKNOWN";
        let white = 0, yGreen = 0, dGreen = 0;
        let bmp = getBitmapSafe(img);
        if (bmp) {
            for (let y = 2635; y <= 2675; y += 2) {
                for (let x = 1050; x <= 1105; x += 2) {
                    let c = bmp.getPixel(x, y);
                    let r = (c >>> 16) & 0xFF, g = (c >>> 8) & 0xFF, b = c & 0xFF;
                    if (r > 230 && g > 230 && b > 230) white++;
                    else if (g > 160 && r > 140 && b < 210) yGreen++;
                    else if ((g - r) > 12 && g < 165 && g > 25) dGreen++;
                }
            }
        } else {
            for (let y = 2635; y <= 2675; y += 2) {
                for (let x = 1050; x <= 1105; x += 2) {
                    let c = images.pixel(img, x, y);
                    let r = (c >>> 16) & 0xFF, g = (c >>> 8) & 0xFF, b = c & 0xFF;
                    if (r > 230 && g > 230 && b > 230) white++;
                    else if (g > 160 && r > 140 && b < 210) yGreen++;
                    else if ((g - r) > 12 && g < 165 && g > 25) dGreen++;
                }
            }
        }
        if (white > 25) return "NORMAL";
        if (yGreen > 55) return "ALL";
        if (dGreen >= 12) return "SLOW";
        return "UNKNOWN";
    }

    function isEventOpen(img) {
        if (!img) return false;
        if (!isWhite(images.pixel(img, COORDS.eventCloseX.x, COORDS.eventCloseX.y)) ||
            !isRed(images.pixel(img, 845, COORDS.eventCloseX.y))) {
            return false;
        }
        if (!isRed(images.pixel(img, 720, 2770))) return false;

        const tabLabelXs = [80, 368, 656, 944, 1232];
        let darkTabs = 0;
        for (let i = 0; i < tabLabelXs.length; i++) {
            if (isDark(images.pixel(img, tabLabelXs[i], 2830))) darkTabs++;
        }
        return darkTabs >= 4;
    }

    function isEventFightOpen(img) {
        if (!img) return false;
        let maxVal = 0;
        for (let y = 2740; y <= 2795; y += 11) {
            for (let x = 115; x <= 175; x += 12) {
                let c = images.pixel(img, x, y);
                let r = (c >>> 16) & 0xFF, g = (c >>> 8) & 0xFF, b = c & 0xFF;
                let m = r > g ? (r > b ? r : b) : (g > b ? g : b);
                if (m > maxVal) maxVal = m;
            }
        }
        return maxVal <= 165;
    }

    function isEventSeasonalExpanded(img) {
        if (!isEventOpen(img) || !isEventFightOpen(img)) return false;
        if (!isRed(images.pixel(img, 1220, 628))) return false;
        const pts = [[600, 755], [800, 755], [500, 1100], [720, 1100], [900, 1100]];
        for (let i = 0; i < pts.length; i++) {
            if (!isCharcoal(images.pixel(img, pts[i][0], pts[i][1]))) return false;
        }
        return true;
    }

    function isLootbugOpen(img) {
        return !!img &&
               isWhite(images.pixel(img, COORDS.lootbugCloseBotX.x, COORDS.lootbugCloseBotX.y)) &&
               isRed(images.pixel(img, 660, COORDS.lootbugCloseBotX.y)) &&
               isWhite(images.pixel(img, COORDS.lootbugCloseTopX.x, COORDS.lootbugCloseTopX.y)) &&
               isRed(images.pixel(img, 1200, COORDS.lootbugCloseTopX.y));
    }

    function isShopOpen(img) {
        if (!img || isEventOpen(img)) return false;
        if (isRed(images.pixel(img, 720, 2770))) return false;
        return isWhite(images.pixel(img, COORDS.shopCloseX.x, COORDS.shopCloseX.y)) &&
               isRed(images.pixel(img, 845, COORDS.shopCloseX.y));
    }

    function isCloseXWithReader(getPx, cx, cy) {
        if (!isWhite(getPx(cx, cy))) return false;
        if (isWhite(getPx(cx, cy - 18)) ||
            isWhite(getPx(cx - 18, cy)) ||
            isWhite(getPx(cx + 18, cy))) return false;
        return isWhite(getPx(cx - 15, cy - 15)) &&
               isWhite(getPx(cx + 15, cy - 15)) &&
               isWhite(getPx(cx - 15, cy + 15)) &&
               isWhite(getPx(cx + 15, cy + 15)) &&
               isRed(getPx(cx, cy - 28)) &&
               isRed(getPx(cx, cy + 28)) &&
               isRed(getPx(cx - 32, cy)) &&
               isRed(getPx(cx + 32, cy));
    }

    function isCloseXAt(img, cx, cy) {
        return isCloseXWithReader((x, y) => images.pixel(img, x, y), cx, cy);
    }

    function findAnyCloseX(img) {
        if (!img) return null;
        const quick = [
            COORDS.shopCloseX, COORDS.lootbugCloseBotX, COORDS.lootbugCloseTopX,
            { x: 720, y: 2944 }, { x: 720, y: 2964 }, { x: 1237, y: 693 }
        ];
        for (let i = 0; i < quick.length; i++) {
            if (isCloseXAt(img, quick[i].x, quick[i].y)) return quick[i];
        }

        let bmp = getBitmapSafe(img);
        if (bmp) {
            try {
                let bmpW = bmp.getWidth();
                let bmpH = bmp.getHeight();
                let sw = Math.min(bmpW - STRIP_X0, STRIP_W);
                if (sw > 0 && bmpH > 300) {
                    if (!stripBuf || stripBuf.length < sw * STRIP_MAX_H) {
                        stripBuf = java.lang.reflect.Array.newInstance(java.lang.Integer.TYPE, sw * STRIP_MAX_H);
                    }
                    let yEndAll = Math.min(3030, bmpH - 1 - STRIP_MARGIN);
                    for (let baseY = 360; baseY <= yEndAll; baseY += STRIP_STEP) {
                        let scanEndY = Math.min(yEndAll, baseY + STRIP_STEP - 1);
                        let yTop = Math.max(0, baseY - STRIP_MARGIN);
                        let yBot = Math.min(bmpH - 1, scanEndY + STRIP_MARGIN);
                        let sh = yBot - yTop + 1;
                        bmp.getPixels(stripBuf, 0, sw, STRIP_X0, yTop, sw, sh);

                        for (let y = baseY; y <= scanEndY; y += 8) {
                            let rowOff = (y - yTop) * sw;
                            for (let x = 60; x <= 1380; x += 8) {
                                if (x >= 950 && y >= 2580) continue;
                                if (!isWhite(stripBuf[rowOff + (x - STRIP_X0)])) continue;
                                let hit = isCloseXWithReader(
                                    (px, py) => stripBuf[(py - yTop) * sw + (px - STRIP_X0)],
                                    x, y
                                );
                                if (hit) return { x: x, y: y };
                            }
                        }
                    }
                    return null;
                }
            } catch (e) {}
        }

        // Резервный медленный вариант (если Bitmap недоступен)
        for (let y = 360; y <= 3030; y += 8) {
            for (let x = 60; x <= 1380; x += 8) {
                if (x >= 950 && y >= 2580) continue;
                if (isCloseXAt(img, x, y)) return { x: x, y: y };
            }
        }
        return null;
    }

    function hasFreebieBadge(img) {
        if (!img) return false;
        let hits = 0;
        const xs = [1180, 1210, 1240];
        for (let i = 0; i < xs.length; i++) {
            let c = images.pixel(img, xs[i], 3025);
            let r = (c >>> 16) & 0xFF, g = (c >>> 8) & 0xFF, b = c & 0xFF;
            if (r < 55 && (g - r) > 20 && (b - r) > 20) hits++;
        }
        return hits >= 2;
    }

    function findClaimButton(img) {
        if (!img) return null;
        let bmp = getBitmapSafe(img);
        if (bmp) {
            try {
                let bmpW = bmp.getWidth();
                let bmpH = bmp.getHeight();
                if (bmpW >= CLAIM_X0 + CLAIM_W && bmpH >= CLAIM_Y0 + CLAIM_H) {
                    if (!claimBuf) {
                        claimBuf = java.lang.reflect.Array.newInstance(java.lang.Integer.TYPE, CLAIM_W * CLAIM_H);
                    }
                    bmp.getPixels(claimBuf, 0, CLAIM_W, CLAIM_X0, CLAIM_Y0, CLAIM_W, CLAIM_H);
                    for (let y = 420; y <= 2730; y += 12) {
                        let ry = y - CLAIM_Y0;
                        let r0 = ry * CLAIM_W;
                        let r15 = (ry + 15) * CLAIM_W;
                        let r40 = (ry + 40) * CLAIM_W;
                        for (let x = 1135; x <= 1315; x += 12) {
                            let rx = x - CLAIM_X0;
                            if (isClaimGreen(claimBuf[r0 + rx]) &&
                                isClaimGreen(claimBuf[r15 + rx + 15]) &&
                                isClaimGreen(claimBuf[r40 + rx + 15])) {
                                return { x: Math.min(1300, x + 70), y: Math.min(2740, y + 40) };
                            }
                        }
                    }
                    return null;
                }
            } catch (e) {}
        }

        // Резервный вариант через images.pixel
        for (let y = 420; y <= 2730; y += 12) {
            for (let x = 1135; x <= 1315; x += 12) {
                if (isClaimGreen(images.pixel(img, x, y)) &&
                    isClaimGreen(images.pixel(img, x + 15, y + 15)) &&
                    isClaimGreen(images.pixel(img, x + 15, y + 40))) {
                    return { x: Math.min(1300, x + 70), y: Math.min(2740, y + 40) };
                }
            }
        }
        return null;
    }

    function hasEventOreAt(img, cx, cy) {
        let blk = 0;
        let bmp = getBitmapSafe(img);
        if (bmp) {
            for (let dy = -30; dy <= 30; dy += 10) {
                for (let dx = -30; dx <= 30; dx += 10) {
                    if (isDark(bmp.getPixel(cx + dx, cy + dy)) && ++blk >= 3) return true;
                }
            }
            return false;
        }
        for (let dy = -30; dy <= 30; dy += 10) {
            for (let dx = -30; dx <= 30; dx += 10) {
                if (isDark(images.pixel(img, cx + dx, cy + dy)) && ++blk >= 3) return true;
            }
        }
        return false;
    }

    function scanEventOres(img) {
        let ores = [];
        if (!img) return ores;
        const cols = [360, 1080];
        for (let ci = 0; ci < cols.length; ci++) {
            for (let r = 0; r < 11; r++) {
                let cy = 862 + r * 138;
                if (hasEventOreAt(img, cols[ci], cy)) ores.push({ x: cols[ci], y: cy });
            }
        }
        return ores;
    }

    function updateDebugFromImage(img) {
        if (!state.debugOverlayEnabled) return;
        if (!img) {
            DebugOverlay.setStatus("Нет кадра экрана");
            return;
        }
        if (state.currentMode === "EVENT") {
            let ev = isEventOpen(img);
            let fg = ev && isEventFightOpen(img);
            let ss = fg && isEventSeasonalExpanded(img);
            let ores = fg ? scanEventOres(img) : [];
            DebugOverlay.setDetectedOres(ores);
            DebugOverlay.setStatus("Ивент:" + (ev ? "ДА" : "НЕТ") +
                " | Fight:" + (fg ? "ДА" : "НЕТ") +
                " | Seas:" + (ss ? "ОТКР" : "СВРН") +
                " | Руд:" + ores.length);
        } else {
            let bt = isBombTabOpen(img);
            let fm = detectFireMode(img);
            let fb = hasFreebieBadge(img);
            let lb = isLootbugOpen(img);
            let sh = isShopOpen(img);
            DebugOverlay.setDetectedOres([]);
            DebugOverlay.setStatus("Бомбы:" + (bt ? "ДА" : "НЕТ") +
                " | Огонь:" + fm +
                " | Freebie:" + (fb ? "ДА" : "НЕТ") +
                " | Жук:" + (lb ? "ДА" : "НЕТ") +
                " | Маг:" + (sh ? "ДА" : "НЕТ"));
        }
    }

    return {
        isBombTabOpen: isBombTabOpen,
        detectFireMode: detectFireMode,
        isEventOpen: isEventOpen,
        isEventFightOpen: isEventFightOpen,
        isEventSeasonalExpanded: isEventSeasonalExpanded,
        isLootbugOpen: isLootbugOpen,
        isBuyCheckedActive: (img) => !!img && isRed(images.pixel(img, 530, 1435)),
        isShopOpen: isShopOpen,
        findAnyCloseX: findAnyCloseX,
        hasFreebieBadge: hasFreebieBadge,
        findClaimButton: findClaimButton,
        hasEventOreAt: hasEventOreAt,
        scanEventOres: scanEventOres,
        updateDebugFromImage: updateDebugFromImage
    };
})();

module.exports = Vision;
