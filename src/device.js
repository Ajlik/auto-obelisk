// Адаптация координат под любые экраны и хранение пользовательской калибровки (Device)

const C = require("./constants.js");

const Device = (function() {
    const db = storages.create(C.DEVICE_CAL_STORAGE);

    function safeModel() {
        let m = String(device.model || "android").replace(/[^a-zA-Z0-9_-]/g, "_");
        return m.length > 0 ? m : "android";
    }

    const screenW = C.SCREEN_W;
    const screenH = C.SCREEN_H;
    const scale = screenW / C.BASE_W;
    const calKey = "cal_" + safeModel() + "_" + screenW + "x" + screenH;
    const isExactBase = (screenW === C.BASE_W && screenH === C.BASE_H);

    function clampX(x) {
        return Math.max(0, Math.min(screenW - 1, Math.round(x)));
    }
    function clampY(y) {
        return Math.max(0, Math.min(screenH - 1, Math.round(y)));
    }

    function mapX(baseX) {
        if (isExactBase) return baseX;
        return clampX(baseX * scale);
    }

    function mapY(baseY, anchor) {
        if (isExactBase) return baseY;
        if (anchor === "TOP") return clampY(baseY * scale);
        if (anchor === "CENTER") return clampY((screenH / 2) + (baseY - C.BASE_H / 2) * scale);
        // По умолчанию "BOTTOM"
        return clampY(screenH - (C.BASE_H - baseY) * scale);
    }

    function mapPoint(baseX, baseY, anchor) {
        return { x: mapX(baseX), y: mapY(baseY, anchor) };
    }

    function loadCalMap() {
        let saved = db.get(calKey, {});
        let out = {};
        if (saved && typeof saved === "object") {
            for (let k in saved) {
                if (saved[k] && typeof saved[k].x === "number" && typeof saved[k].y === "number") {
                    out[k] = { x: clampX(saved[k].x), y: clampY(saved[k].y) };
                }
            }
        }
        return out;
    }

    let calMap = loadCalMap();
    let resolvedCoords = {};

    function rebuildCoords() {
        for (let k in C.BASE_COORDS) {
            if (calMap[k]) {
                resolvedCoords[k] = { x: calMap[k].x, y: calMap[k].y };
            } else {
                let b = C.BASE_COORDS[k];
                resolvedCoords[k] = mapPoint(b.x, b.y, b.anchor);
            }
        }
    }

    function saveCalMap() {
        db.put(calKey, calMap);
        rebuildCoords();
    }

    function getPresetName() {
        if (isExactBase) return "Google Pixel 7 Pro (эталон 1440×3120)";
        if (screenW === 1080 && screenH === 2400) return "1080×2400 (20:9, Realme 7 Pro и др.)";
        if (screenW === 1080 && screenH === 2340) return "1080×2340 (19.5:9)";
        return "Адаптивный (" + screenW + "×" + screenH + ")";
    }

    function getCalibratedCount() {
        let n = 0;
        for (let k in calMap) n++;
        return n;
    }

    rebuildCoords();

    return {
        getWidth: () => screenW,
        getHeight: () => screenH,
        getScale: () => scale,
        scaleLen: (px) => Math.max(1, Math.round(px * scale)),
        mapX: mapX,
        mapY: mapY,
        mapPoint: mapPoint,
        getCoords: () => resolvedCoords,
        getCoord: (key) => resolvedCoords[key] || { x: Math.round(screenW / 2), y: Math.round(screenH / 2) },
        getCalKey: () => calKey,
        getDeviceLabel: () => (device.brand ? device.brand + " " : "") + (device.model || "Android"),
        getPresetName: getPresetName,
        isExactBase: () => isExactBase,
        getCalibratedCount: getCalibratedCount,
        isPointCalibrated: (key) => !!calMap[key],
        getCalibrationMap: () => calMap,
        setPoint: function(key, x, y) {
            if (!C.BASE_COORDS[key]) return false;
            calMap[key] = { x: clampX(x), y: clampY(y) };
            saveCalMap();
            return true;
        },
        clearPoint: function(key) {
            if (calMap[key]) {
                delete calMap[key];
                saveCalMap();
            }
        },
        resetCalibration: function() {
            calMap = {};
            saveCalMap();
        }
    };
})();

module.exports = Device;