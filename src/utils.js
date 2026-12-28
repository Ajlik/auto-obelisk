// Вспомогательные функции: рандомизация, форматирование, UI-хэлперы

const C = require("./constants.js");

function dp(val) {
    return Math.round(val * C.DENSITY);
}

function randTri(minVal, maxVal, modeVal) {
    if (maxVal <= minVal) return minVal;
    let u = Math.random();
    let c = (modeVal - minVal) / (maxVal - minVal);
    if (c <= 0) c = 0.0001;
    if (c >= 1) c = 0.9999;
    if (u < c) return minVal + Math.sqrt(u * (maxVal - minVal) * (modeVal - minVal));
    return maxVal - Math.sqrt((1 - u) * (maxVal - minVal) * (maxVal - modeVal));
}

function createHumanizer(config) {
    return {
        ms: function(baseMs, minFloor) {
            let floor = (minFloor !== undefined) ? minFloor : 0;
            if (baseMs <= floor) return floor;
            if (!config.humanizeEnabled || config.humanizeVariancePct <= 0) return Math.round(baseMs);
            let v = Math.min(80, Math.max(0, config.humanizeVariancePct)) / 100;
            let lo = Math.max(floor, baseMs * (1 - v));
            let hi = baseMs * (1 + v);
            return Math.round(randTri(lo, hi, baseMs));
        },
        coord: function(val, radius) {
            let r = Math.max(0, (radius !== undefined) ? radius : config.tapJitterPx);
            if (r === 0) return Math.round(val);
            if (!config.humanizeEnabled) return Math.round(val + random(-r, r));
            return Math.round(randTri(val - r, val + r, val));
        }
    };
}

function formatDuration(secFloat) {
    let s = Math.max(0, Math.floor(secFloat));
    let h = Math.floor(s / 3600);
    let m = Math.floor((s % 3600) / 60);
    let sec = s % 60;
    return (h < 10 ? "0" + h : h) + ":" + (m < 10 ? "0" + m : m) + ":" + (sec < 10 ? "0" + sec : sec);
}

function formatMMSS(secFloat) {
    let s = Math.max(0, Math.floor(secFloat));
    let m = Math.floor(s / 60);
    let sec = s % 60;
    return (m < 10 ? "0" + m : m) + ":" + (sec < 10 ? "0" + sec : sec);
}

function getBatteryInfo() {
    try {
        let pct = device.getBattery();
        let chg = device.isCharging();
        return { pct: (pct >= 0 ? Math.round(pct) : -1), charging: !!chg, known: pct >= 0 };
    } catch (e) {
        return { pct: -1, charging: false, known: false };
    }
}

function setRoundedBg(view, colorHex, radiusDp, strokeHex, strokeDp) {
    let gd = new android.graphics.drawable.GradientDrawable();
    gd.setColor(colors.parseColor(colorHex));
    gd.setCornerRadius((radiusDp || 10) * C.DENSITY);
    if (strokeHex) {
        let sw = Math.max(1, Math.round((strokeDp || 1) * C.DENSITY));
        gd.setStroke(sw, colors.parseColor(strokeHex));
    }
    view.setBackground(gd);
}

function applyFullscreenWindowFlags(view) {
    try {
        view.post(function() {
            try {
                let WM = android.view.WindowManager.LayoutParams;
                let root = view.getRootView();
                let lp = root.getLayoutParams();
                if (lp) {
                    lp.flags = lp.flags | WM.FLAG_LAYOUT_IN_SCREEN | WM.FLAG_LAYOUT_NO_LIMITS;
                    if (android.os.Build.VERSION.SDK_INT >= 28) {
                        lp.layoutInDisplayCutoutMode = (android.os.Build.VERSION.SDK_INT >= 30) ? 3 : 1;
                    }
                    lp.x = 0;
                    lp.y = 0;
                    lp.width = device.width || C.SCREEN_W;
                    lp.height = device.height || C.SCREEN_H;
                    context.getSystemService(android.content.Context.WINDOW_SERVICE).updateViewLayout(root, lp);
                }
            } catch (e) {}
        });
    } catch (e) {}
}

module.exports = {
    dp: dp,
    randTri: randTri,
    createHumanizer: createHumanizer,
    formatDuration: formatDuration,
    formatMMSS: formatMMSS,
    getBatteryInfo: getBatteryInfo,
    setRoundedBg: setRoundedBg,
    applyFullscreenWindowFlags: applyFullscreenWindowFlags
};