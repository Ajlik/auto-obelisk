// Компьютерное зрение (Vision) — адаптивное под любые экраны + Bitmap.getPixels

const state = require("./state.js");
const DebugOverlay = require("./debug.js");
const Device = require("./device.js");

const Vision = (function() {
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
    function isFreebiePixel(c) {
        let r = (c >>> 16) & 0xFF, g = (c >>> 8) & 0xFF, b = c & 0xFF;
        // Бирюзовый (Pixel 7 Pro) ИЛИ ярко-зелёный (Realme 7 Pro / v2.2.84)
        return (r < 55 && (g - r) > 20 && (b - r) > 20) ||
               (r < 65 && g > 110 && (g - r) > 40);
    }

    let claimBuf = null;
    let stripBuf = null;

    function safePx(img, x, y) {
        let w = img.getWidth(), h = img.getHeight();
        let cx = Math.max(0, Math.min(w - 1, Math.round(x)));
        let cy = Math.max(0, Math.min(h - 1, Math.round(y)));
        return images.pixel(img, cx, cy);
    }

    function getBitmapSafe(img) {
        try {
            let bmp = img && img.getBitmap ? img.getBitmap() : null;
            if (bmp && !bmp.isRecycled()) return bmp;
        } catch (e) {}
        return null;
    }

    function isBombTabOpen(img) {
        if (!img) return false;
        let fm = Device.getCoord("fireModeToggle");
        let s = Device.getScale();
        return isRed(safePx(img, fm.x - 49 * s, fm.y - 15 * s)) ||
               isRed(safePx(img, fm.x + 46 * s, fm.y - 15 * s));
    }

    function detectFireMode(img) {
        if (!isBombTabOpen(img)) return "UNKNOWN";
        let fm = Device.getCoord("fireModeToggle");
        let s = Device.getScale();
        let w = img.getWidth(), h = img.getHeight();
        let white = 0, yGreen = 0, dGreen = 0;
        let bmp = getBitmapSafe(img);

        for (let dy = -35; dy <= 5; dy += 2) {
            let py = Math.max(0, Math.min(h - 1, Math.round(fm.y + dy * s)));
            for (let dx = -24; dx <= 31; dx += 2) {
                let px = Math.max(0, Math.min(w - 1, Math.round(fm.x + dx * s)));
                let c = bmp ? bmp.getPixel(px, py) : images.pixel(img, px, py);
                let r = (c >>> 16) & 0xFF, g = (c >>> 8) & 0xFF, b = c & 0xFF;
                if (r > 230 && g > 230 && b > 230) white++;
                else if (g > 160 && r > 140 && b < 210) yGreen++;
                else if ((g - r) > 12 && g < 165 && g > 25) dGreen++;
            }
        }
        if (white > 25) return "NORMAL";
        if (yGreen > 55) return "ALL";
        if (dGreen >= 12) return "SLOW";
        return "UNKNOWN";
    }

    function isEventOpen(img) {
        if (!img) return false;
        let s = Device.getScale();
        let ex = Device.getCoord("eventCloseX");
        if (!isWhite(safePx(img, ex.x, ex.y)) || !isRed(safePx(img, ex.x - 47 * s, ex.y))) {
            return false;
        }
        if (!isRed(safePx(img, Device.mapX(720), Device.mapY(2770, "BOTTOM")))) return false;

        const baseTabXs = [80, 368, 656, 944, 1232];
        let tabY = Device.mapY(2830, "BOTTOM");
        let darkTabs = 0;
        for (let i = 0; i < baseTabXs.length; i++) {
            if (isDark(safePx(img, Device.mapX(baseTabXs[i]), tabY))) darkTabs++;
        }
        return darkTabs >= 4;
    }

    function isEventFightOpen(img) {
        if (!img) return false;
        let s = Device.getScale();
        let baseX = Device.mapX(144);
        let baseY = Device.mapY(2770, "BOTTOM");
        let maxVal = 0;
        for (let dy = -30; dy <= 25; dy += 11) {
            for (let dx = -29; dx <= 31; dx += 12) {
                let c = safePx(img, baseX + dx * s, baseY + dy * s);
                let r = (c >>> 16) & 0xFF, g = (c >>> 8) & 0xFF, b = c & 0xFF;
                let m = r > g ? (r > b ? r : b) : (g > b ? g : b);
                if (m > maxVal) maxVal = m;
            }
        }
        return maxVal <= 165;
    }

    function isEventSeasonalExpanded(img) {
        if (!isEventOpen(img) || !isEventFightOpen(img)) return false;
        if (!isRed(safePx(img, Device.mapX(1220), Device.mapY(628, "TOP")))) return false;
        const pts = [[600, 755], [800, 755], [500, 1100], [720, 1100], [900, 1100]];
        for (let i = 0; i < pts.length; i++) {
            if (!isCharcoal(safePx(img, Device.mapX(pts[i][0]), Device.mapY(pts[i][1], "TOP")))) return false;
        }
        return true;
    }

    function isLootbugOpen(img) {
        if (!img) return false;
        let s = Device.getScale();
        let botX = Device.getCoord("lootbugCloseBotX");
        let topX = Device.getCoord("lootbugCloseTopX");
        return isWhite(safePx(img, botX.x, botX.y)) &&
               isRed(safePx(img, botX.x - 59 * s, botX.y)) &&
               isWhite(safePx(img, topX.x, topX.y)) &&
               isRed(safePx(img, topX.x - 37 * s, topX.y));
    }

    function isBuyCheckedActive(img) {
        if (!img) return false;
        let s = Device.getScale();
        let bc = Device.getCoord("lootbugBuyChecked");
        return isRed(safePx(img, bc.x - 91 * s, bc.y + 25 * s));
    }

    function isShopOpen(img) {
        if (!img || isEventOpen(img)) return false;
        if (isRed(safePx(img, Device.mapX(720), Device.mapY(2770, "BOTTOM")))) return false;
        let s = Device.getScale();
        let sx = Device.getCoord("shopCloseX");
        return isWhite(safePx(img, sx.x, sx.y)) &&
               isRed(safePx(img, sx.x - 47 * s, sx.y));
    }

    function isCloseXWithReader(getPx, cx, cy, d15, d18, d28, d32) {
        if (!isWhite(getPx(cx, cy))) return false;
        if (isWhite(getPx(cx, cy - d18)) ||
            isWhite(getPx(cx - d18, cy)) ||
            isWhite(getPx(cx + d18, cy))) return false;
        return isWhite(getPx(cx - d15, cy - d15)) &&
               isWhite(getPx(cx + d15, cy - d15)) &&
               isWhite(getPx(cx - d15, cy + d15)) &&
               isWhite(getPx(cx + d15, cy + d15)) &&
               isRed(getPx(cx, cy - d28)) &&
               isRed(getPx(cx, cy + d28)) &&
               isRed(getPx(cx - d32, cy)) &&
               isRed(getPx(cx + d32, cy));
    }

    function findAnyCloseX(img) {
        if (!img) return null;
        let d15 = Device.scaleLen(15);
        let d18 = Device.scaleLen(18);
        let d28 = Device.scaleLen(28);
        let d32 = Device.scaleLen(32);
        let w = img.getWidth(), h = img.getHeight();
        let coords = Device.getCoords();

        function checkPt(cx, cy) {
            if (cx < d32 || cy < d28 || cx + d32 >= w || cy + d28 >= h) return false;
            return isCloseXWithReader((px, py) => images.pixel(img, px, py), cx, cy, d15, d18, d28, d32);
        }

        const quick = [
            coords.shopCloseX, coords.lootbugCloseBotX, coords.lootbugCloseTopX,
            Device.mapPoint(720, 2944, "BOTTOM"),
            Device.mapPoint(720, 2964, "BOTTOM"),
            Device.mapPoint(1237, 693, "CENTER")
        ];
        for (let i = 0; i < quick.length; i++) {
            let p = quick[i];
            if (p && checkPt(p.x, p.y)) return { x: p.x, y: p.y };
        }

        let step = Math.max(4, Device.scaleLen(8));
        let xLeft = Math.max(0, Device.mapX(60) - d32);
        let xScanStart = Math.max(d32, Device.mapX(60));
        let xScanEnd = Math.min(w - 1 - d32, Device.mapX(1380));
        let xRight = Math.min(w - 1, xScanEnd + d32);
        let sw = xRight - xLeft + 1;
        let skipX = Device.mapX(950);
        let skipY = Device.mapY(2580, "BOTTOM");
        let yStartAll = Math.max(d28, Device.mapY(360, "TOP"));
        let yEndAll = Math.min(h - 1 - d28, Device.mapY(3030, "BOTTOM"));

        let bmp = getBitmapSafe(img);
        if (bmp && sw > 0 && yEndAll > yStartAll) {
            try {
                let stripStep = Math.max(120, Math.floor(320 / step) * step);
                let maxStripH = stripStep + d28 * 2 + 16;
                if (!stripBuf || stripBuf.length < sw * maxStripH) {
                    stripBuf = java.lang.reflect.Array.newInstance(java.lang.Integer.TYPE, sw * maxStripH);
                }
                for (let baseY = yStartAll; baseY <= yEndAll; baseY += stripStep) {
                    let scanEndY = Math.min(yEndAll, baseY + stripStep - 1);
                    let yTop = Math.max(0, baseY - d28);
                    let yBot = Math.min(h - 1, scanEndY + d28);
                    let sh = yBot - yTop + 1;
                    bmp.getPixels(stripBuf, 0, sw, xLeft, yTop, sw, sh);

                    for (let y = baseY; y <= scanEndY; y += step) {
                        let rowOff = (y - yTop) * sw;
                        for (let x = xScanStart; x <= xScanEnd; x += step) {
                            if (x >= skipX && y >= skipY) continue;
                            if (!isWhite(stripBuf[rowOff + (x - xLeft)])) continue;
                            let hit = isCloseXWithReader(
                                (px, py) => stripBuf[(py - yTop) * sw + (px - xLeft)],
                                x, y, d15, d18, d28, d32
                            );
                            if (hit) return { x: x, y: y };
                        }
                    }
                }
                return null;
            } catch (e) {}
        }

        for (let y = yStartAll; y <= yEndAll; y += step) {
            for (let x = xScanStart; x <= xScanEnd; x += step) {
                if (x >= skipX && y >= skipY) continue;
                if (checkPt(x, y)) return { x: x, y: y };
            }
        }
        return null;
    }

    function hasFreebieBadge(img) {
        if (!img) return false;
        let s = Device.getScale();
        let sh = Device.getCoord("shopButton");
        let y = sh.y + 61 * s;
        let dxs = [-29, 1, 31];
        let hits = 0;
        for (let i = 0; i < dxs.length; i++) {
            if (isFreebiePixel(safePx(img, sh.x + dxs[i] * s, y))) hits++;
        }
        return hits >= 2;
    }

    function findClaimButton(img) {
        if (!img) return null;
        let w = img.getWidth(), h = img.getHeight();
        let d15 = Device.scaleLen(15);
        let d40 = Device.scaleLen(40);
        let d70 = Device.scaleLen(70);
        let step = Math.max(6, Device.scaleLen(12));

        let x0 = Device.mapX(1135);
        let x1 = Math.min(w - 1 - d15, Device.mapX(1315));
        let y0 = Device.mapY(420, "TOP");
        let y1 = Math.min(h - 1 - d40, Device.mapY(2730, "BOTTOM"));
        let rw = (x1 + d15) - x0 + 1;
        let rh = (y1 + d40) - y0 + 1;

        if (rw <= d15 || rh <= d40) return null;

        let bmp = getBitmapSafe(img);
        if (bmp) {
            try {
                let needLen = rw * rh;
                if (!claimBuf || claimBuf.length < needLen) {
                    claimBuf = java.lang.reflect.Array.newInstance(java.lang.Integer.TYPE, needLen);
                }
                bmp.getPixels(claimBuf, 0, rw, x0, y0, rw, rh);
                for (let y = y0; y <= y1; y += step) {
                    let ry = y - y0;
                    let r0 = ry * rw;
                    let r15 = (ry + d15) * rw;
                    let r40 = (ry + d40) * rw;
                    for (let x = x0; x <= x1; x += step) {
                        let rx = x - x0;
                        if (isClaimGreen(claimBuf[r0 + rx]) &&
                            isClaimGreen(claimBuf[r15 + rx + d15]) &&
                            isClaimGreen(claimBuf[r40 + rx + d15])) {
                            return { x: Math.min(w - 20, x + d70), y: Math.min(h - 20, y + d40) };
                        }
                    }
                }
                return null;
            } catch (e) {}
        }

        for (let y = y0; y <= y1; y += step) {
            for (let x = x0; x <= x1; x += step) {
                if (isClaimGreen(images.pixel(img, x, y)) &&
                    isClaimGreen(images.pixel(img, x + d15, y + d15)) &&
                    isClaimGreen(images.pixel(img, x + d15, y + d40))) {
                    return { x: Math.min(w - 20, x + d70), y: Math.min(h - 20, y + d40) };
                }
            }
        }
        return null;
    }

    function hasEventOreAt(img, cx, cy) {
        let s = Device.getScale();
        let w = img.getWidth(), h = img.getHeight();
        let blk = 0;
        let bmp = getBitmapSafe(img);
        for (let dy = -30; dy <= 30; dy += 10) {
            let py = Math.max(0, Math.min(h - 1, Math.round(cy + dy * s)));
            for (let dx = -30; dx <= 30; dx += 10) {
                let px = Math.max(0, Math.min(w - 1, Math.round(cx + dx * s)));
                let c = bmp ? bmp.getPixel(px, py) : images.pixel(img, px, py);
                if (isDark(c) && ++blk >= 3) return true;
            }
        }
        return false;
    }

    function scanEventOres(img) {
        let ores = [];
        if (!img) return ores;
        let s = Device.getScale();
        const cols = [Device.mapX(360), Device.mapX(1080)];
        let rowStart = Device.mapY(862, "TOP");
        let rowStep = Math.round(138 * s);
        for (let ci = 0; ci < cols.length; ci++) {
            for (let r = 0; r < 11; r++) {
                let cy = rowStart + r * rowStep;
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

// Поиск левых уведомлений (Polychrome Shard / Pet Level и т.п.) без X.
    // Проверяем x: 0.16..0.31*W, чтобы не задевать узкую панель бафов слева (0..0.14*W).
    function findSideNotices(img) {
        let hits = [];
        if (!img || !isBombTabOpen(img)) return hits;
        let w = img.getWidth(), h = img.getHeight();
        let x0 = Math.round(w * 0.16);
        let x1 = Math.round(w * 0.31);
        let stepX = Math.max(8, Math.round(w * 0.02));
        let dyOff = Math.round(h * 0.018);
        let stepY = Math.max(6, Math.round(h * 0.006));
        let centersY = [Math.round(h * 0.67), Math.round(h * 0.58), Math.round(h * 0.49)];
        let bmp = getBitmapSafe(img);

        for (let ci = 0; ci < centersY.length; ci++) {
            let cy = centersY[ci];
            let total = 0, darkBg = 0, brightTxt = 0;
            for (let y = cy - dyOff; y <= cy + dyOff; y += stepY) {
                for (let x = x0; x <= x1; x += stepX) {
                    let c = bmp ? bmp.getPixel(x, y) : images.pixel(img, x, y);
                    let r = (c >>> 16) & 0xFF, g = (c >>> 8) & 0xFF, b = c & 0xFF;
                    total++;
                    if (r < 62 && g < 62 && b < 72) darkBg++;
                    else if (r > 180 && g > 180 && b > 185) brightTxt++;
                }
            }
            if (total > 0 && (darkBg / total) >= 0.45 && brightTxt >= 3) {
                hits.push({ x: Math.round(w * 0.21), y: cy });
            }
        }
        return hits; // порядок снизу вверх — не сбивает координаты верхних карточек
    }

    return {
        isBombTabOpen: isBombTabOpen,
        detectFireMode: detectFireMode,
        isEventOpen: isEventOpen,
        isEventFightOpen: isEventFightOpen,
        isEventSeasonalExpanded: isEventSeasonalExpanded,
        isLootbugOpen: isLootbugOpen,
        isBuyCheckedActive: isBuyCheckedActive,
        isShopOpen: isShopOpen,
        findAnyCloseX: findAnyCloseX,
        hasFreebieBadge: hasFreebieBadge,
        findClaimButton: findClaimButton,
        hasEventOreAt: hasEventOreAt,
        scanEventOres: scanEventOres,
        updateDebugFromImage: updateDebugFromImage,
        findSideNotices: findSideNotices
    };
})();

module.exports = Vision;