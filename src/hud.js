// Плавающая панель HUD v3.0.1: улучшенный дизайн и расширенная телеметрия

const C = require("./constants.js");
const state = require("./state.js");
const StorageMod = require("./storage.js");
const Storage = StorageMod.Storage;
const config = StorageMod.config;
const lifetimeStats = StorageMod.lifetimeStats;
const utils = require("./utils.js");
const formatDuration = utils.formatDuration;
const formatMMSS = utils.formatMMSS;
const getBatteryInfo = utils.getBatteryInfo;
const setRoundedBg = utils.setRoundedBg;
const Device = require("./device.js");

const Hud = (function() {
    const WIDTH_SIDE_PX = Math.round(196 * C.DENSITY);
    const WIDTH_TOP_PX  = Math.min(Device.getWidth(), Math.round(365 * C.DENSITY));
    const WIDTH_MINI_PX = Math.round(112 * C.DENSITY);
    let activeWinWidthPx = WIDTH_SIDE_PX;

    let win = floaty.rawWindow(
        <frame id="rootBox">
            <vertical id="sideBox" w="196dp">
                <vertical id="sideMainCard" w="196dp" padding="6dp">
                    <horizontal w="*" h="24dp" gravity="center_vertical" marginBottom="4dp">
                        <text id="sDragHandle" text="⠿" textSize="13sp" textColor="#64748B" gravity="center" w="18dp" h="22dp"/>
                        <text id="sStatusDot" text="● ПАУЗА" textSize="9sp" textColor="#FBBF24" textStyle="bold" paddingLeft="5dp" paddingRight="5dp" paddingTop="1dp" paddingBottom="1dp" marginRight="4dp"/>
                        <text id="sTxtBattery" text="" textSize="8sp" textColor="#94A3B8" layout_weight="1" maxLines="1"/>
                        <button id="sBtnStyle" text="◧" textSize="10sp" textColor="#CBD5E1" gravity="center" w="23dp" h="20dp" padding="0dp" marginRight="2dp"/>
                        <button id="sBtnMin" text="—" textSize="10sp" textColor="#CBD5E1" gravity="center" w="23dp" h="20dp" padding="0dp"/>
                    </horizontal>
                    <horizontal w="*" h="27dp" gravity="center_vertical" marginBottom="4dp">
                        <button id="sBtnToggle" text="▶" textSize="11sp" textColor="#FFFFFF" gravity="center" w="38dp" h="25dp" padding="0dp" marginRight="3dp"/>
                        <button id="sBtnMode" text="🔄 Авто" textSize="9sp" textColor="#FFFFFF" textStyle="bold" gravity="center" layout_weight="1" h="25dp" padding="0dp" marginRight="3dp"/>
                        <button id="sBtnCurtain" text="🌑" textSize="10sp" textColor="#FFFFFF" gravity="center" w="32dp" h="25dp" padding="0dp"/>
                    </horizontal>
                    <horizontal w="*" h="26dp" gravity="center_vertical">
                        <button id="sBtnDrawer" text="📊" textSize="10sp" textColor="#FFFFFF" gravity="center" layout_weight="1" h="24dp" padding="0dp" marginRight="3dp"/>
                        <button id="sBtnProfiles" text="🎛" textSize="10sp" textColor="#FFFFFF" gravity="center" layout_weight="1" h="24dp" padding="0dp" marginRight="3dp"/>
                        <button id="sBtnSettings" text="⚙" textSize="10sp" textColor="#FFFFFF" gravity="center" layout_weight="1" h="24dp" padding="0dp" marginRight="3dp"/>
                        <button id="sBtnExit" text="✖" textSize="10sp" textColor="#FECACA" gravity="center" layout_weight="1" h="24dp" padding="0dp"/>
                    </horizontal>
                    <vertical id="sDrawerCard" w="*" marginTop="5dp" paddingTop="5dp">
                        <view w="*" h="1dp" bg="#1E293B" marginBottom="4dp"/>
                        <horizontal gravity="center_vertical" marginBottom="3dp">
                            <text id="sTxtProfile" text="📌 Профиль" textSize="9sp" textColor="#93C5FD" textStyle="bold" layout_weight="1" maxLines="1" ellipsize="end"/>
                            <text id="sTxtTimer" text="00:00:00" textSize="9sp" textColor="#E2E8F0" textStyle="bold"/>
                        </horizontal>
                        <horizontal gravity="center_vertical" marginBottom="3dp">
                            <text id="sTabBadge" text="СЕС" textSize="7sp" textColor="#38BDF8" textStyle="bold" paddingLeft="4dp" paddingRight="4dp" paddingTop="1dp" paddingBottom="1dp" marginRight="4dp"/>
                            <text id="sTxtStats" text="💣0 ⚡0 🪲0" textSize="9sp" textColor="#E2E8F0" layout_weight="1" maxLines="1" ellipsize="end"/>
                        </horizontal>
                        <horizontal gravity="center_vertical" marginBottom="3dp">
                            <text id="sTxtAutoInfo" text="Режим" textSize="8sp" textColor="#5EEAD4" layout_weight="1" maxLines="1"/>
                            <text id="sTxtPct" text="" textSize="8sp" textColor="#94A3B8"/>
                        </horizontal>
                        <frame id="sProgressBg" w="184dp" h="5dp" marginBottom="4dp">
                            <view id="sProgressFill" w="0dp" h="5dp"/>
                        </frame>
                        <horizontal gravity="center_vertical">
                            <text id="sTxtChecks" text="🎁 —  🪲 —  🛡 —" textSize="8sp" textColor="#94A3B8" layout_weight="1" maxLines="1" ellipsize="end"/>
                            <text id="sTxtSleepInfo" text="" textSize="8sp" textColor="#FBBF24" visibility="gone"/>
                        </horizontal>
                    </vertical>
                </vertical>
            </vertical>

            <horizontal id="miniBox" w="112dp" h="32dp" padding="4dp" gravity="center_vertical" visibility="gone">
                <text id="mDragHandle" text="⠿" textSize="13sp" textColor="#64748B" gravity="center" w="18dp" h="24dp"/>
                <text id="mDot" text="●" textSize="10sp" textColor="#FBBF24" gravity="center" w="14dp" h="24dp"/>
                <button id="mBtnToggle" text="▶" textSize="11sp" textColor="#FFFFFF" gravity="center" w="36dp" h="24dp" padding="0dp" marginRight="3dp"/>
                <button id="mBtnExpand" text="⬜" textSize="10sp" textColor="#E2E8F0" gravity="center" w="34dp" h="24dp" padding="0dp"/>
            </horizontal>

            <vertical id="topBox" w="365dp" visibility="gone">
                <horizontal id="topBar" w="365dp" gravity="center_vertical">
                    <horizontal id="leftWing" w="152dp" h="28dp" padding="3dp" gravity="center_vertical">
                        <text id="tDragHandle" text="⠿" textSize="12sp" textColor="#64748B" gravity="center" w="18dp" h="22dp"/>
                        <button id="tBtnToggle" text="▶" textSize="10sp" textColor="#FFFFFF" gravity="center" w="30dp" h="22dp" padding="0dp" marginRight="2dp"/>
                        <button id="tBtnMode" text="💣 Фарм" textSize="9sp" textColor="#FFFFFF" textStyle="bold" gravity="center" layout_weight="1" h="22dp" padding="0dp" marginRight="2dp"/>
                        <button id="tBtnMin" text="—" textSize="9sp" textColor="#CBD5E1" gravity="center" w="20dp" h="22dp" padding="0dp"/>
                    </horizontal>
                    <view id="camGap" w="64dp" h="28dp"/>
                    <horizontal id="rightWing" w="149dp" h="28dp" padding="3dp" gravity="center_vertical">
                        <button id="tBtnCurtain" text="🌑" textSize="10sp" textColor="#FFFFFF" gravity="center" w="27dp" h="22dp" padding="0dp" marginRight="2dp"/>
                        <button id="tBtnDrawer" text="📊" textSize="10sp" textColor="#FFFFFF" gravity="center" w="27dp" h="22dp" padding="0dp" marginRight="2dp"/>
                        <button id="tBtnProfiles" text="🎛" textSize="10sp" textColor="#FFFFFF" gravity="center" w="27dp" h="22dp" padding="0dp" marginRight="2dp"/>
                        <button id="tBtnSettings" text="⚙" textSize="10sp" textColor="#FFFFFF" gravity="center" w="27dp" h="22dp" padding="0dp" marginRight="2dp"/>
                        <button id="tBtnExit" text="✖" textSize="10sp" textColor="#FECACA" gravity="center" w="27dp" h="22dp" padding="0dp"/>
                    </horizontal>
                </horizontal>
                <vertical id="tDrawerCard" w="365dp" padding="6dp" marginTop="2dp">
                    <horizontal gravity="center_vertical" marginBottom="3dp">
                        <text id="tStatusDot" text="● ПАУЗА" textSize="9sp" textColor="#FBBF24" textStyle="bold" paddingLeft="5dp" paddingRight="5dp" paddingTop="1dp" paddingBottom="1dp" marginRight="6dp"/>
                        <text id="tTxtProfile" text="📌 Профиль" textSize="9sp" textColor="#93C5FD" textStyle="bold" layout_weight="1" maxLines="1" ellipsize="end"/>
                        <text id="tTxtBattery" text="" textSize="8sp" textColor="#94A3B8" marginRight="8dp"/>
                        <text id="tTxtSleepInfo" text="" textSize="8sp" textColor="#FBBF24" visibility="gone" marginRight="8dp"/>
                        <text id="tTxtTimer" text="00:00:00" textSize="9sp" textColor="#E2E8F0" textStyle="bold"/>
                    </horizontal>
                    <horizontal gravity="center_vertical" marginBottom="3dp">
                        <text id="tTabBadge" text="СЕС" textSize="7sp" textColor="#38BDF8" textStyle="bold" paddingLeft="4dp" paddingRight="4dp" paddingTop="1dp" paddingBottom="1dp" marginRight="5dp"/>
                        <text id="tTxtStats" text="💣0 ⚡0 🪲0" textSize="9sp" textColor="#E2E8F0" layout_weight="1" maxLines="1" ellipsize="end"/>
                        <text id="tTxtAutoInfo" text="Режим" textSize="8sp" textColor="#5EEAD4" marginRight="6dp"/>
                        <text id="tTxtPct" text="" textSize="8sp" textColor="#94A3B8"/>
                    </horizontal>
                    <frame id="tProgressBg" w="353dp" h="5dp" marginBottom="3dp">
                        <view id="tProgressFill" w="0dp" h="5dp"/>
                    </frame>
                    <horizontal gravity="center_vertical">
                        <text id="tTxtChecks" text="🎁 —  🪲 —  🛡 —" textSize="8sp" textColor="#94A3B8" layout_weight="1" maxLines="1"/>
                        <text id="tTxtDevice" text="" textSize="8sp" textColor="#64748B"/>
                    </horizontal>
                </vertical>
            </vertical>
        </frame>
    );

    win.setTouchable(true);

    ui.run(() => {
        setRoundedBg(win.sideMainCard, "#EB0B1220", 13, "#334155", 1.2);
        setRoundedBg(win.sStatusDot, "#26F59E0B", 6, "#80F59E0B", 0.8);
        setRoundedBg(win.sTabBadge, "#1E293B", 4, "#0EA5E9", 0.8);
        setRoundedBg(win.sBtnStyle, "#1E293B", 6, "#334155");
        setRoundedBg(win.sBtnMin, "#1E293B", 6, "#334155");
        setRoundedBg(win.sBtnProfiles, "#334155", 7, "#475569");
        setRoundedBg(win.sBtnSettings, "#1E293B", 7, "#475569");
        setRoundedBg(win.sBtnExit, "#7F1D1D", 7, "#B91C1C");
        setRoundedBg(win.sProgressBg, "#1E293B", 3);
        setRoundedBg(win.sProgressFill, "#14B8A6", 3);

        setRoundedBg(win.miniBox, "#EB0B1220", 11, "#334155", 1.2);
        setRoundedBg(win.mBtnExpand, "#1E293B", 7, "#475569");

        setRoundedBg(win.leftWing, "#EB0B1220", 11, "#334155", 1.2);
        setRoundedBg(win.rightWing, "#EB0B1220", 11, "#334155", 1.2);
        setRoundedBg(win.tDrawerCard, "#EB0B1220", 11, "#334155", 1.2);
        setRoundedBg(win.tStatusDot, "#26F59E0B", 6, "#80F59E0B", 0.8);
        setRoundedBg(win.tTabBadge, "#1E293B", 4, "#0EA5E9", 0.8);
        setRoundedBg(win.tBtnMin, "#1E293B", 6, "#334155");
        setRoundedBg(win.tBtnProfiles, "#334155", 7, "#475569");
        setRoundedBg(win.tBtnSettings, "#1E293B", 7, "#475569");
        setRoundedBg(win.tBtnExit, "#7F1D1D", 7, "#B91C1C");
        setRoundedBg(win.tProgressBg, "#1E293B", 3);
        setRoundedBg(win.tProgressFill, "#14B8A6", 3);

        try {
            win.tTxtDevice.setText(Device.getWidth() + "×" + Device.getHeight());
        } catch (e) {}
    });

    const MODE_MAP = {
        FARM:   { text: "💣 Фарм",   bg: "#2563EB", stroke: "#60A5FA" },
        CHARGE: { text: "⚡ Заряд",  bg: "#7C3AED", stroke: "#A78BFA" },
        AUTO:   { text: "🔄 Авто",   bg: "#0D9488", stroke: "#2DD4BF" },
        EVENT:  { text: "🎄 Ивент",  bg: "#BE185D", stroke: "#F472B6" },
        HOLD:   { text: "✋ Удерж.", bg: "#EA580C", stroke: "#FB923C" }
    };

    const TAB_META = [
        { label: "СЕС", color: "#38BDF8", stroke: "#0EA5E9" },
        { label: "/Ч",  color: "#A78BFA", stroke: "#8B5CF6" },
        { label: "ВСЕ", color: "#34D399", stroke: "#10B981" }
    ];

    const telemetryCache = {
        SIDE: { profile: "", timer: "", stats: "", tab: -1, auto: "", pct: "", checks: "", bat: "", batClr: "", sleep: "", sleepVis: -1, fillColor: "", fillW: -1 },
        TOP:  { profile: "", timer: "", stats: "", tab: -1, auto: "", pct: "", checks: "", bat: "", batClr: "", sleep: "", sleepVis: -1, fillColor: "", fillW: -1 }
    };

    const viewsByStyle = {
        SIDE: {
            profile: win.sTxtProfile,
            timer: win.sTxtTimer,
            tab: win.sTabBadge,
            stats: win.sTxtStats,
            auto: win.sTxtAutoInfo,
            pct: win.sTxtPct,
            checks: win.sTxtChecks,
            bat: win.sTxtBattery,
            sleep: win.sTxtSleepInfo,
            progressBg: win.sProgressBg,
            progressFill: win.sProgressFill,
            defaultBarDp: 184
        },
        TOP: {
            profile: win.tTxtProfile,
            timer: win.tTxtTimer,
            tab: win.tTabBadge,
            stats: win.tTxtStats,
            auto: win.tTxtAutoInfo,
            pct: win.tTxtPct,
            checks: win.tTxtChecks,
            bat: win.tTxtBattery,
            sleep: win.tTxtSleepInfo,
            progressBg: win.tProgressBg,
            progressFill: win.tProgressFill,
            defaultBarDp: 353
        }
    };

    function getActivePosKind() {
        return state.isHudMinimized ? "MINI" : state.hudStyle;
    }

    function clampPos(x, y, wPx) {
        let maxX = Math.max(0, Device.getWidth() - wPx);
        let maxY = Math.max(0, Device.getHeight() - Math.round(60 * C.DENSITY));
        return {
            x: Math.max(0, Math.min(maxX, Math.round(x))),
            y: Math.max(0, Math.min(maxY, Math.round(y)))
        };
    }

    function wakeHud() {
        state.hudBrightUntilMs = Date.now() + 3000;
        if (state.isHudCurrentlyDim) {
            state.isHudCurrentlyDim = false;
            ui.run(() => { try { win.rootBox.setAlpha(1.0); } catch (e) {} });
        }
    }

    function attachDrag(handleView) {
        let sx = 0, sy = 0, wx = 0, wy = 0;
        handleView.setOnTouchListener((v, ev) => {
            let act = ev.getAction();
            if (act === ev.ACTION_DOWN) {
                wakeHud();
                sx = ev.getRawX(); sy = ev.getRawY();
                wx = win.getX(); wy = win.getY();
            } else if (act === ev.ACTION_MOVE) {
                let p = clampPos(wx + (ev.getRawX() - sx), wy + (ev.getRawY() - sy), activeWinWidthPx);
                win.setPosition(p.x, p.y);
            } else if (act === ev.ACTION_UP) {
                let p = clampPos(win.getX(), win.getY(), activeWinWidthPx);
                win.setPosition(p.x, p.y);
                Storage.saveHudPos(getActivePosKind(), p.x, p.y);
            }
            return true;
        });
    }

    attachDrag(win.sDragHandle);
    attachDrag(win.mDragHandle);
    attachDrag(win.tDragHandle);

    function applyLayoutState() {
        let kind = getActivePosKind();
        activeWinWidthPx = (kind === "MINI") ? WIDTH_MINI_PX : (kind === "TOP" ? WIDTH_TOP_PX : WIDTH_SIDE_PX);
        let saved = Storage.getHudPos(kind);
        let pos = clampPos(saved.x, saved.y, activeWinWidthPx);

        ui.run(() => {
            win.sideBox.setVisibility((kind === "SIDE") ? 0 : 8);
            win.miniBox.setVisibility((kind === "MINI") ? 0 : 8);
            win.topBox.setVisibility((kind === "TOP") ? 0 : 8);
            win.setSize(activeWinWidthPx, -2);
            win.setPosition(pos.x, pos.y);
        });
    }

    function buildStatsLine() {
        let s = state.stats, l = lifetimeStats;
        let isEventPhase = (state.currentMode === "EVENT" && state.eventHybridPhase === "EVENT");
        let isHold = (state.currentMode === "HOLD");
        if (state.statsTab === 1) {
            if (s.activeMs < 5000) return "расчёт...";
            let h = s.activeMs / 3600000;
            let r = (n) => Math.round(n / h);
            if (isHold) return "✋" + r(s.holdCycles) + "  🪲" + r(s.lootbugs) + "  🎁" + r(s.freebies);
            return isEventPhase
                ? ("🎄" + r(s.eventOres) + "  🪲" + r(s.lootbugs) + "  🎁" + r(s.freebies))
                : ("💣" + r(s.farmThrows) + " ⛏" + r(s.farmFinished) + " ⚡" + r(s.chargeCycles));
        }
        if (state.statsTab === 2) {
            if (isHold) return "✋" + l.holdCycles + "  🪲" + l.lootbugs + "  🎁" + l.freebies;
            return isEventPhase
                ? ("🎄" + l.eventOres + "  🪲" + l.lootbugs + "  🎁" + l.freebies)
                : ("💣" + l.farmThrows + " ⛏" + l.farmFinished + " ⚡" + l.chargeCycles);
        }
        if (isHold) return "✋" + s.holdCycles + "  🪲" + s.lootbugs + "  🎁" + s.freebies;
        return isEventPhase
            ? ("🎄" + s.eventOres + "  🪲" + s.lootbugs + "  🎁" + s.freebies)
            : ("💣" + s.farmThrows + " ⛏" + s.farmFinished + " ⚡" + s.chargeCycles + " 🪲" + s.lootbugs);
    }

    function buildChecksLine(now) {
        let fb;
        if (!config.autoFreebiesEnabled) {
            fb = "🎁—";
        } else {
            let remFb = Math.max(0, Math.ceil((config.freebieCheckIntervalSec * 1000 - (now - state.lastFreebieCheck)) / 1000));
            fb = "🎁" + (state.lastFreebieCheck === 0 ? "…" : (remFb + "с"));
        }

        let lb;
        if (!config.autoLootbugEnabled) {
            lb = "🪲—";
        } else {
            let remLb = Math.max(0, Math.ceil((config.lootbugCheckIntervalSec * 1000 - (now - state.lastLootbugCheck)) / 1000));
            lb = "🪲" + (state.lastLootbugCheck === 0 ? "…" : (remLb + "с"));
        }

        let wd;
        if (!config.watchdogEnabled) {
            wd = "🛡—";
        } else if (state.watchdogMissCount > 0) {
            wd = "🛡" + state.watchdogMissCount + "/" + config.watchdogMaxRetries;
        } else {
            wd = "🛡OK";
        }

        let extras = "";
        if (state.debugDryRun) extras += "  🚫DRY";
        else if (state.debugOverlayEnabled) extras += "  👁DBG";
        return fb + "  " + lb + "  " + wd + extras;
    }

    function updateFrameBorders() {
        let stroke = state.debugDryRun ? "#F59E0B" : (state.isPaused ? "#334155" : "#10B981");
        let sw = state.isPaused ? 1.1 : 1.4;
        ui.run(() => {
            setRoundedBg(win.sideMainCard, "#EB0B1220", 13, stroke, sw);
            setRoundedBg(win.miniBox, "#EB0B1220", 11, stroke, sw);
            setRoundedBg(win.leftWing, "#EB0B1220", 11, stroke, sw);
            setRoundedBg(win.rightWing, "#EB0B1220", 11, stroke, sw);
            setRoundedBg(win.tDrawerCard, "#EB0B1220", 11, stroke, sw);
        });
    }

    function updateTelemetry() {
        if (state.isHudMinimized || !state.isDrawerOpen) return;

        let now = Date.now();
        let style = (state.hudStyle === "TOP") ? "TOP" : "SIDE";
        let v = viewsByStyle[style];
        let cache = telemetryCache[style];

        let profName = "📌 " + Storage.getActiveProfile().name;
        let timerTxt = formatDuration(state.stats.activeMs / 1000);
        let statsTxt = buildStatsLine();
        let checksTxt = buildChecksLine(now);

        let b = getBatteryInfo();
        let batStr = "";
        let batClr = "#94A3B8";
        if (b.known) {
            batStr = (b.charging ? "⚡" : "🔋") + b.pct + "%";
            if (b.charging) batClr = "#34D399";
            else if (b.pct <= config.batteryMinPercent) batClr = "#F87171";
            else if (b.pct <= 25) batClr = "#FBBF24";
        }

        let sleepVis = 8;
        let sleepStr = "";
        if (config.sleepTimerMinutes > 0) {
            let rem = Math.max(0, (config.sleepTimerMinutes * 60000 - state.sleepElapsedMs) / 1000);
            let icon = (config.sleepAction === "EXIT") ? "🌙✖" : (config.sleepAction === "PROFILE" ? "🌙➡" : "🌙");
            sleepStr = icon + " " + formatDuration(rem);
            sleepVis = 0;
        }

        let pct = 0, fillColor = "#3B82F6", infoText = "", pctText = "";
        if (state.currentMode === "AUTO") {
            let targetMs = Math.max(1, config.autoFarmMinutes) * 60000;
            if (state.autoPhase === "FARM") {
                pct = Math.min(1, state.autoFarmElapsedMs / targetMs);
                fillColor = "#14B8A6";
                infoText = "⏳ Сброс: " + formatMMSS(Math.max(0, (targetMs - state.autoFarmElapsedMs) / 1000));
                pctText = Math.round(pct * 100) + "%";
            } else {
                pct = 1;
                fillColor = "#A855F7";
                infoText = "⚡ Заряд (" + (state.autoChargeDone + 1) + "/" + config.autoChargeCycles + ")";
                pctText = "100%";
            }
        } else if (state.currentMode === "EVENT") {
            pct = 1;
            fillColor = "#EC4899";
            if (config.eventHybridBombMinutes > 0) {
                let targetMs = config.eventHybridBombMinutes * 60000;
                if (state.eventHybridPhase === "EVENT") {
                    pct = Math.min(1, state.eventElapsedMs / targetMs);
                    infoText = "⏳ Бомбы: " + formatMMSS(Math.max(0, (targetMs - state.eventElapsedMs) / 1000));
                    pctText = Math.round(pct * 100) + "%";
                } else {
                    fillColor = "#A855F7";
                    infoText = "⚡ Заряд (" + (state.eventChargeDone + 1) + "/" + config.autoChargeCycles + ")";
                    pctText = "100%";
                }
            } else {
                infoText = "🎄 Ивент 24/7";
            }
        } else if (state.currentMode === "HOLD") {
            pct = 1;
            fillColor = "#EA580C";
            let tName = (config.holdTarget === "FIRE") ? "Огонь" : (config.holdTarget === "CUSTOM" ? "Точка" : "Кирка");
            infoText = "✋ " + tName + (config.holdMethod === "HOLD" ? " (заж.)" : " (клики)");
        } else {
            if (state.currentMode === "FARM") {
    let fm = config.farmFireMode || "SLOW";
    infoText = (config.farmBombMode === "CUSTOM")
        ? ("💣 Свои ×" + ((config.farmCustomBombs && config.farmCustomBombs.length) || 1) + " (" + fm + ")")
        : ("💣 T+P (" + fm + ")");
} else {
    infoText = "⚡ Зарядка (All)";
}
        }

        if (state.debugDryRun) infoText = "ТЕСТ · " + infoText;

        let tabIdx = state.statsTab % 3;

        ui.run(() => {
            if (cache.profile !== profName) { v.profile.setText(profName); cache.profile = profName; }
            if (cache.timer !== timerTxt)   { v.timer.setText(timerTxt);   cache.timer = timerTxt; }
            if (cache.stats !== statsTxt)   { v.stats.setText(statsTxt);   cache.stats = statsTxt; }
            if (cache.auto !== infoText)    { v.auto.setText(infoText);    cache.auto = infoText; }
            if (cache.pct !== pctText)      { v.pct.setText(pctText);      cache.pct = pctText; }
            if (cache.checks !== checksTxt) { v.checks.setText(checksTxt); cache.checks = checksTxt; }

            if (cache.bat !== batStr) { v.bat.setText(batStr); cache.bat = batStr; }
            if (cache.batClr !== batClr) {
                v.bat.setTextColor(colors.parseColor(batClr));
                cache.batClr = batClr;
            }

            if (cache.tab !== tabIdx) {
                let tm = TAB_META[tabIdx];
                v.tab.setText(tm.label);
                v.tab.setTextColor(colors.parseColor(tm.color));
                setRoundedBg(v.tab, "#0F172A", 4, tm.stroke, 0.8);
                cache.tab = tabIdx;
            }

            if (sleepVis === 0 && cache.sleep !== sleepStr) {
                v.sleep.setText(sleepStr);
                cache.sleep = sleepStr;
            }
            if (cache.sleepVis !== sleepVis) {
                v.sleep.setVisibility(sleepVis);
                cache.sleepVis = sleepVis;
            }

            if (cache.fillColor !== fillColor) {
                setRoundedBg(v.progressFill, fillColor, 3);
                cache.fillColor = fillColor;
            }

            let maxW = v.progressBg.getWidth() || Math.round(v.defaultBarDp * C.DENSITY);
            let targetW = Math.round(maxW * pct);
            if (cache.fillW !== targetW) {
                let lp = v.progressFill.getLayoutParams();
                lp.width = targetW;
                v.progressFill.setLayoutParams(lp);
                cache.fillW = targetW;
            }
        });
    }

    applyLayoutState();

    return {
        win: win,
        wake: wakeHud,
        applyLayout: applyLayoutState,
        syncDim: function() {
            let wantDim = !state.isPaused && config.hudDimEnabled && (Date.now() >= state.hudBrightUntilMs);
            if (wantDim !== state.isHudCurrentlyDim) {
                state.isHudCurrentlyDim = wantDim;
                let alpha = wantDim ? Math.max(0.15, Math.min(1, config.hudDimOpacity / 100)) : 1.0;
                ui.run(() => { try { win.rootBox.setAlpha(alpha); } catch (e) {} });
            }
        },
        setHudStyle: function(style) {
            state.hudStyle = style;
            state.isHudMinimized = false;
            Storage.saveHudStyle(style);
            applyLayoutState();
            updateTelemetry();
        },
        setMinimized: function(min) {
            state.isHudMinimized = min;
            applyLayoutState();
            if (!min) updateTelemetry();
        },
        setDrawerOpen: function(open) {
            state.isDrawerOpen = open;
            ui.run(() => {
                win.sDrawerCard.setVisibility(open ? 0 : 8);
                win.tDrawerCard.setVisibility(open ? 0 : 8);
                setRoundedBg(win.sBtnDrawer, open ? "#0284C7" : "#1E293B", 7, open ? "#38BDF8" : "#475569");
                setRoundedBg(win.tBtnDrawer, open ? "#0284C7" : "#1E293B", 7, open ? "#38BDF8" : "#475569");
            });
            if (open) updateTelemetry();
        },
        updateCurtainBtn: function() {
            ui.run(() => {
                let txt = config.oledCurtainEnabled ? "🌑" : "☀";
                let bg = config.oledCurtainEnabled ? "#312E81" : "#1E293B";
                let stroke = config.oledCurtainEnabled ? "#818CF8" : "#475569";
                win.sBtnCurtain.setText(txt);
                win.tBtnCurtain.setText(txt);
                setRoundedBg(win.sBtnCurtain, bg, 7, stroke);
                setRoundedBg(win.tBtnCurtain, bg, 7, stroke);
            });
        },
        updateModeBtn: function() {
            ui.run(() => {
                let m = MODE_MAP[state.currentMode] || MODE_MAP.AUTO;
                win.sBtnMode.setText(m.text);
                win.tBtnMode.setText(m.text);
                setRoundedBg(win.sBtnMode, m.bg, 7, m.stroke, 0.9);
                setRoundedBg(win.tBtnMode, m.bg, 7, m.stroke, 0.9);
            });
            updateTelemetry();
        },
        setPausedUI: function(paused) {
            updateFrameBorders();
            ui.run(() => {
                let dotTxt = state.debugDryRun && !paused ? "● ТЕСТ" : (paused ? "● ПАУЗА" : "● РАБОТА");
                let dotClrHex = state.debugDryRun && !paused ? "#FBBF24" : (paused ? "#FBBF24" : "#34D399");
                let dotBgHex = state.debugDryRun && !paused ? "#26F59E0B" : (paused ? "#26F59E0B" : "#2610B981");
                let dotStrokeHex = state.debugDryRun && !paused ? "#99F59E0B" : (paused ? "#80F59E0B" : "#8010B981");
                let dotClr = colors.parseColor(dotClrHex);

                let btnTxt = paused ? "▶" : "⏸";
                let btnBg  = paused ? "#D97706" : "#059669";
                let btnStr = paused ? "#FBBF24" : "#34D399";

                win.sStatusDot.setText(dotTxt);
                win.sStatusDot.setTextColor(dotClr);
                setRoundedBg(win.sStatusDot, dotBgHex, 6, dotStrokeHex, 0.8);

                win.tStatusDot.setText(dotTxt);
                win.tStatusDot.setTextColor(dotClr);
                setRoundedBg(win.tStatusDot, dotBgHex, 6, dotStrokeHex, 0.8);

                win.mDot.setTextColor(dotClr);

                win.sBtnToggle.setText(btnTxt);
                win.mBtnToggle.setText(btnTxt);
                win.tBtnToggle.setText(btnTxt);
                setRoundedBg(win.sBtnToggle, btnBg, 7, btnStr, 0.9);
                setRoundedBg(win.mBtnToggle, btnBg, 7, btnStr, 0.9);
                setRoundedBg(win.tBtnToggle, btnBg, 7, btnStr, 0.9);
            });
        },
        updateTelemetry: updateTelemetry,
        close: function() {
            try { win.close(); } catch (e) {}
        }
    };
})();

module.exports = Hud;