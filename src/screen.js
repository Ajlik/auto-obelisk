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
    let savedBrightness = device.getBrightness();
    let savedBrightnessMode = device.getBrightnessMode();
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
        setCurtainVisible(!state.isPaused && config.oledCurtainEnabled && tempHideDepth === 0);
    }

    // Не вызываем img.recycle() — в AutoJs6 буфер captureScreen() управляется движком
    function rawCapture() {
        try {
            let img = captureScreen();
            if (!img || img.getWidth() < 1400 || img.getHeight() < 3060) return null;
            return img;
        } catch (e) {
            return null;
        }
    }

    return {
        syncCurtain: syncCurtain,
        dim: function() {
            if (!isDimmed) {
                savedBrightness = device.getBrightness();
                savedBrightnessMode = device.getBrightnessMode();
            }
            device.keepScreenOn();
            if (config.dimScreenEnabled) {
                device.setBrightnessMode(0);
                device.setBrightness(1);
                isDimmed = true;
            }
            syncCurtain();
        },
        restore: function() {
            setCurtainVisible(false);
            device.cancelKeepingAwake();
            if (isDimmed) {
                device.setBrightness(savedBrightness);
                device.setBrightnessMode(savedBrightnessMode);
                isDimmed = false;
            }
        },
        close: function() {
            this.restore();
            DebugOverlay.close();
            try { curtain.close(); } catch (e) {}
        },
        withCurtainHidden: function(fn) {
            let curtainWasOn = (!state.isPaused && config.oledCurtainEnabled);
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
