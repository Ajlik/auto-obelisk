// Управление яркостью, полноэкранной OLED-шторкой и захватом экрана (Screen)

const C = require("./constants.js");
const state = require("./state.js");
const config = require("./storage.js").config;
const applyFullscreenWindowFlags = require("./utils.js").applyFullscreenWindowFlags;
const DebugOverlay = require("./debug.js");

const Screen = (function() {
    let curtain = floaty.rawWindow(<frame id="oledCurtain" w="*" h="*" bg="#F2000000" visibility="gone"/>);
    curtain.setSize(C.SCREEN_W, C.SCREEN_H);
    curtain.setPosition(0, 0);
    curtain.setTouchable(false);
    applyFullscreenWindowFlags(curtain.oledCurtain);

    let isDimmed = false;
    let brightnessWarned = false;
    let savedBrightness = 128;
    let savedBrightnessMode = 1;
    try { savedBrightness = device.getBrightness(); } catch (e) {}
    try { savedBrightnessMode = device.getBrightnessMode(); } catch (e) {}

    let tempHideDepth = 0;
    let lastOpacityPct = -1;
    let lastVisible = false;
    let lastWinW = C.SCREEN_W;
    let lastWinH = C.SCREEN_H;

    function opacityToHex(pct) {
        let a = Math.round(Math.max(50, Math.min(100, pct)) * 2.55).toString(16).toUpperCase();
        return "#" + (a.length < 2 ? "0" + a : a) + "000000";
    }

    function setCurtainVisible(show) {
        let curPct = config.oledCurtainOpacity;
        let needBg = show && (curPct !== lastOpacityPct);
        let needVis = (show !== lastVisible);
        let devW = device.width || C.SCREEN_W;
        let devH = device.height || C.SCREEN_H;
        let needFlags = show && (devW !== lastWinW || devH !== lastWinH);

        if (!needBg && !needVis && !needFlags) return;

        lastVisible = show;
        if (needBg) lastOpacityPct = curPct;
        if (needFlags) {
            lastWinW = devW;
            lastWinH = devH;
        }

        ui.run(() => {
            if (needBg) {
                curtain.oledCurtain.setBackgroundColor(colors.parseColor(opacityToHex(curPct)));
            }
            if (needVis) {
                curtain.oledCurtain.setVisibility(show ? 0 : 8);
            }
            if (needFlags) {
                applyFullscreenWindowFlags(curtain.oledCurtain);
            }
        });
    }

    function syncCurtain() {
        setCurtainVisible(!state.isPaused && !state.isCalibrating && config.oledCurtainEnabled && tempHideDepth === 0);
    }

    // Не вызываем img.recycle() — в AutoJs6 буфер captureScreen() управляется движком
    function rawCapture() {
        try {
            let img = captureScreen();
            if (!img) return null;
            let w = img.getWidth();
            let h = img.getHeight();
            if (w < 480 || h <= w) return null;
            return img;
        } catch (e) {
            return null;
        }
    }

    return {
        syncCurtain: syncCurtain,
        dim: function() {
            if (!isDimmed) {
                try { savedBrightness = device.getBrightness(); } catch (e) {}
                try { savedBrightnessMode = device.getBrightnessMode(); } catch (e) {}
            }
            try { device.keepScreenOn(); } catch (e) {}
            if (config.dimScreenEnabled) {
                try {
                    device.setBrightnessMode(0);
                    device.setBrightness(1);
                    isDimmed = true;
                } catch (e) {
                    if (!brightnessWarned) {
                        brightnessWarned = true;
                        toast("Нет права на яркость — работает только OLED-шторка");
                    }
                }
            }
            syncCurtain();
        },
        restore: function() {
            setCurtainVisible(false);
            try { device.cancelKeepingAwake(); } catch (e) {}
            if (isDimmed) {
                try { device.setBrightness(savedBrightness); } catch (e) {}
                try { device.setBrightnessMode(savedBrightnessMode); } catch (e) {}
                isDimmed = false;
            }
        },
        close: function() {
            this.restore();
            DebugOverlay.close();
            try { curtain.close(); } catch (e) {}
        },
        withCurtainHidden: function(fn) {
            let curtainWasOn = (!state.isPaused && !state.isCalibrating && config.oledCurtainEnabled);
            let dbgWasOn = DebugOverlay.isVisibleNow();
            tempHideDepth++;
            if (tempHideDepth === 1 && (curtainWasOn || dbgWasOn)) {
                if (curtainWasOn) setCurtainVisible(false);
                if (dbgWasOn) DebugOverlay.setTempHidden(true);
                sleep(160);
            }
            try {
                return fn(rawCapture);
            } finally {
                tempHideDepth--;
                if (tempHideDepth === 0) {
                    if (dbgWasOn) DebugOverlay.setTempHidden(false);
                    syncCurtain();
                }
            }
        },
        captureClean: function() {
            return this.withCurtainHidden(function(raw) {
                return raw();
            });
        }
    };
})();

module.exports = Screen;