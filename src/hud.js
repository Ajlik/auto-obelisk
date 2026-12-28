// Плавающая панель HUD: боковая плитка / верхняя с вырезом / мини (Hud)

const C = require("./constants.js");
const state = require("./state.js");
const StorageMod = require("./storage.js");
const Storage = StorageMod.Storage;
const config = StorageMod.config;
const lifetimeStats = StorageMod.lifetimeStats;
const utils = require("./utils.js");
const formatDuration = utils.formatDuration;
const formatMMSS = utils.formatMMSS;
const setRoundedBg = utils.setRoundedBg;
const Device = require("./device.js");

const Hud = (function() {
    const WIDTH_SIDE_PX = Math.round(172 * C.DENSITY);
    const WIDTH_TOP_PX  = Math.min(Device.getWidth(), Math.round(365 * C.DENSITY));
    const WIDTH_MINI_PX = Math.round(102 * C.DENSITY);
    let activeWinWidthPx = WIDTH_SIDE_PX;

    let win = floaty.rawWindow(
        <frame id="rootBox">
            <vertical id="sideBox" w="172dp">
                <vertical id="sideMainCard" w="172dp" padding="5dp">
                    <horizontal w="*" h="24dp" gravity="center_vertical" marginBottom="3dp">
                        <text id="sDragHandle" text="⠿" textSize="13sp" textColor="#94A3B8" gravity="center" w="20dp" h="22dp"/>
                        <text id="sStatusDot" text="● ПАУЗА" textSize="9sp" textColor="#F59E0B" layout_weight="1" maxLines="1"/>
                        <button id="sBtnStyle" text="◧" textSize="10sp" textColor="#CBD5E1" gravity="center" w="24dp" h="20dp" padding="0dp" marginRight="2dp"/>
                        <button id="sBtnMin" text="—" textSize="10sp" textColor="#CBD5E1" gravity="center" w="24dp" h="20dp" padding="0dp"/>
                    </horizontal>
                    <horizontal w="*" h="26dp" gravity="center_vertical" marginBottom="3dp">
                        <button id="sBtnToggle" text="▶" textSize="11sp" textColor="#FFFFFF" gravity="center" w="36dp" h="24dp" padding="0dp" marginRight="3dp"/>
                        <button id="sBtnMode" text="🔄 Авто" textSize="9sp" textColor="#FFFFFF" gravity="center" layout_weight="1" h="24dp" padding="0dp" marginRight="3dp"/>
                        <button id="sBtnCurtain" text="🌑" textSize="10sp" textColor="#FFFFFF" gravity="center" w="32dp" h="24dp" padding="0dp"/>
                    </horizontal>
                    <horizontal w="*" h="26dp" gravity="center_vertical">
                        <button id="sBtnDrawer" text="📊" textSize="10sp" textColor="#FFFFFF" gravity="center" layout_weight="1" h="24dp" padding="0dp" marginRight="3dp"/>
                        <button id="sBtnProfiles" text="🎛" textSize="10sp" textColor="#FFFFFF" gravity="center" layout_weight="1" h="24dp" padding="0dp" marginRight="3dp"/>
                        <button id="sBtnSettings" text="⚙" textSize="10sp" textColor="#FFFFFF" gravity="center" layout_weight="1" h="24dp" padding="0dp" marginRight="3dp"/>
                        <button id="sBtnExit" text="✖" textSize="10sp" textColor="#FECACA" gravity="center" layout_weight="1" h="24dp" padding="0dp"/>
                    </horizontal>
                    <vertical id="sDrawerCard" w="*" marginTop="4dp" paddingTop="4dp">
                        <horizontal gravity="center_vertical" marginBottom="2dp">
                            <text id="sTxtProfile" text="📌 Профиль" textSize="9sp" textColor="#93C5FD" layout_weight="1" maxLines="1" ellipsize="end"/>
                            <text id="sTxtTimer" text="00:00:00" textSize="9sp" textColor="#E2E8F0"/>
                        </horizontal>
                        <text id="sTxtStats" text="Сессия: 💣0" textSize="9sp" textColor="#CBD5E1" maxLines="1" ellipsize="end" marginBottom="2dp"/>
                        <horizontal gravity="center_vertical">
                            <text id="sTxtAutoInfo" text="Режим" textSize="8sp" textColor="#5EEAD4" layout_weight="1" maxLines="1"/>
                            <text id="sTxtSleepInfo" text="" textSize="8sp" textColor="#FBBF24" visibility="gone"/>
                        </horizontal>
                        <frame id="sProgressBg" w="162dp" h="4dp" marginTop="3dp">
                            <view id="sProgressFill" w="0dp" h="4dp"/>
                        </frame>
                    </vertical>
                </vertical>
            </vertical>

            <horizontal id="miniBox" w="102dp" h="30dp" padding="3dp" gravity="center_vertical" visibility="gone">
                <text id="mDragHandle" text="⠿" textSize="13sp" textColor="#94A3B8" gravity="center" w="20dp" h="24dp"/>
                <button id="mBtnToggle" text="▶" textSize="11sp" textColor="#FFFFFF" gravity="center" w="36dp" h="24dp" padding="0dp" marginRight="3dp"/>
                <button id="mBtnExpand" text="⬜" textSize="10sp" textColor="#E2E8F0" gravity="center" w="34dp" h="24dp" padding="0dp"/>
            </horizontal>

            <vertical id="topBox" w="365dp" visibility="gone">
                <horizontal id="topBar" w="365dp" gravity="center_vertical">
                    <horizontal id="leftWing" w="152dp" h="28dp" padding="3dp" gravity="center_vertical">
                        <text id="tDragHandle" text="⠿" textSize="12sp" textColor="#94A3B8" gravity="center" w="18dp" h="22dp"/>
                        <button id="tBtnToggle" text="▶" textSize="10sp" textColor="#FFFFFF" gravity="center" w="30dp" h="22dp" padding="0dp" marginRight="2dp"/>
                        <button id="tBtnMode" text="💣 Фарм" textSize="9sp" textColor="#FFFFFF" gravity="center" layout_weight="1" h="22dp" padding="0dp" marginRight="2dp"/>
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
                <vertical id="tDrawerCard" w="365dp" padding="5dp" marginTop="2dp">
                    <horizontal gravity="center_vertical" marginBottom="2dp">
                        <text id="tStatusDot" text="● ПАУЗА" textSize="9sp" textColor="#F59E0B" marginRight="6dp"/>
                        <text id="tTxtProfile" text="📌 Профиль" textSize="9sp" textColor="#93C5FD" layout_weight="1" maxLines="1" ellipsize="end"/>
                        <text id="tTxtSleepInfo" text="" textSize="9sp" textColor="#FBBF24" visibility="gone" marginRight="8dp"/>
                        <text id="tTxtTimer" text="00:00:00" textSize="9sp" textColor="#E2E8F0"/>
                    </horizontal>
                    <horizontal gravity="center_vertical">
                        <text id="tTxtStats" text="Сессия: 💣0" textSize="9sp" textColor="#CBD5E1" layout_weight="1"/>
                        <text id="tTxtAutoInfo" text="Режим" textSize="9sp" textColor="#5EEAD4"/>
                    </horizontal>
                    <frame id="tProgressBg" w="355dp" h="4dp" marginTop="3dp">
                        <view id="tProgressFill" w="0dp" h="4dp"/>
                    </frame>
                </vertical>
            </vertical>
        </frame>
    );

    win.setTouchable(true);

    ui.run(() => {
        setRoundedBg(win.sideMainCard, "#E60F172A", 11, "#334155");
        setRoundedBg(win.sBtnStyle, "#1E293B", 6, "#475569");
        setRoundedBg(win.sBtnMin, "#1E293B", 6, "#475569");
        setRoundedBg(win.sBtnProfiles, "#475569", 7);
        setRoundedBg(win.sBtnSettings, "#334155", 7);
        setRoundedBg(win.sBtnExit, "#7F1D1D", 7, "#991B1B");
        setRoundedBg(win.sProgressBg, "#334155", 2);
        setRoundedBg(win.sProgressFill, "#14B8A6", 2);

        setRoundedBg(win.miniBox, "#E60F172A", 10, "#334155");
        setRoundedBg(win.mBtnExpand, "#334155", 7);

        setRoundedBg(win.leftWing, "#E60F172A", 10, "#334155");
        setRoundedBg(win.rightWing, "#E60F172A", 10, "#334155");
        setRoundedBg(win.tDrawerCard, "#E60F172A", 10, "#334155");
        setRoundedBg(win.tBtnMin, "#1E293B", 6, "#475569");
        setRoundedBg(win.tBtnProfiles, "#475569", 7);
        setRoundedBg(win.tBtnSettings, "#334155", 7);
        setRoundedBg(win.tBtnExit, "#7F1D1D", 7, "#991B1B");
        setRoundedBg(win.tProgressBg, "#334155", 2);
        setRoundedBg(win.tProgressFill, "#14B8A6", 2);
    });

    const MODE_MAP = {
        FARM:   { text: "💣 Фарм",   bg: "#2563EB" },
        CHARGE: { text: "⚡ Заряд",  bg: "#7C3AED" },
        AUTO:   { text: "🔄 Авто",   bg: "#0D9488" },
        EVENT:  { text: "🎄 Ивент",  bg: "#BE185D" },
        HOLD:   { text: "✋ Удерж.", bg: "#EA580C" }
    };

    const telemetryCache = {
        SIDE: { profile: "", timer: "", stats: "", auto: "", sleep: "", sleepVis: -1, fillColor: "", fillW: -1 },
        TOP:  { profile: "", timer: "", stats: "", auto: "", sleep: "", sleepVis: -1, fillColor: "", fillW: -1 }
    };

    const viewsByStyle = {
        SIDE: {
            profile: win.sTxtProfile,
            timer: win.sTxtTimer,
            stats: win.sTxtStats,
            auto: win.sTxtAutoInfo,
            sleep: win.sTxtSleepInfo,
            progressBg: win.sProgressBg,
            progressFill: win.sProgressFill,
            defaultBarDp: 162
        },
        TOP: {
            profile: win.tTxtProfile,
            timer: win.tTxtTimer,
            stats: win.tTxtStats,
            auto: win.tTxtAutoInfo,
            sleep: win.tTxtSleepInfo,
            progressBg: win.tProgressBg,
            progressFill: win.tProgressFill,
            defaultBarDp: 355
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
            if (s.activeMs < 5000) return "Темп/ч: расчёт...";
            let h = s.activeMs / 3600000;
            let r = (n) => Math.round(n / h);
            if (isHold) return "Темп/ч: ✋" + r(s.holdCycles) + "  🪲" + r(s.lootbugs) + "  🎁" + r(s.freebies);
            return isEventPhase
                ? ("Темп/ч: 🎄" + r(s.eventOres) + "  🪲" + r(s.lootbugs) + "  🎁" + r(s.freebies))
                : ("Темп/ч: 💣" + r(s.farmThrows) + " (⛏" + r(s.farmFinished) + ")  ⚡" + r(s.chargeCycles));
        }
        if (state.statsTab === 2) {
            if (isHold) return "Всего: ✋" + l.holdCycles + "  🪲" + l.lootbugs + "  🎁" + l.freebies;
            return isEventPhase
                ? ("Всего: 🎄" + l.eventOres + "  🪲" + l.lootbugs + "  🎁" + l.freebies)
                : ("Всего: 💣" + l.farmThrows + " (⛏" + l.farmFinished + ")  ⚡" + l.chargeCycles);
        }
        if (isHold) return "Сессия: ✋" + s.holdCycles + "  🪲" + s.lootbugs + "  🎁" + s.freebies;
        return isEventPhase
            ? ("Сессия: 🎄" + s.eventOres + "  🪲" + s.lootbugs + "  🎁" + s.freebies)
            : ("Сессия: 💣" + s.farmThrows + " (⛏" + s.farmFinished + ")  ⚡" + s.chargeCycles + "  🪲" + s.lootbugs);
    }

    function updateTelemetry() {
        if (state.isHudMinimized || !state.isDrawerOpen) return;

        let style = (state.hudStyle === "TOP") ? "TOP" : "SIDE";
        let v = viewsByStyle[style];
        let cache = telemetryCache[style];

        let profName = "📌 " + Storage.getActiveProfile().name;
        let timerTxt = formatDuration(state.stats.activeMs / 1000);
        let statsTxt = buildStatsLine();

        let sleepVis = 8;
        let sleepStr = "";
        if (config.sleepTimerMinutes > 0) {
            let rem = Math.max(0, (config.sleepTimerMinutes * 60000 - state.sleepElapsedMs) / 1000);
            let icon = (config.sleepAction === "EXIT") ? "🌙✖ " : (config.sleepAction === "PROFILE" ? "🌙➡ " : "🌙 ");
            sleepStr = icon + formatDuration(rem);
            sleepVis = 0;
        }

        let pct = 0, fillColor = "#3B82F6", infoText = "";
        if (state.currentMode === "AUTO") {
            let targetMs = Math.max(1, config.autoFarmMinutes) * 60000;
            if (state.autoPhase === "FARM") {
                pct = Math.min(1, state.autoFarmElapsedMs / targetMs);
                fillColor = "#14B8A6";
                infoText = "⏳ Сброс: " + formatMMSS(Math.max(0, (targetMs - state.autoFarmElapsedMs) / 1000));
            } else {
                pct = 1;
                fillColor = "#A855F7";
                infoText = "⚡ Сброс (" + (state.autoChargeDone + 1) + "/" + config.autoChargeCycles + ")";
            }
        } else if (state.currentMode === "EVENT") {
            pct = 1;
            fillColor = "#EC4899";
            if (config.eventHybridBombMinutes > 0) {
                let targetMs = config.eventHybridBombMinutes * 60000;
                if (state.eventHybridPhase === "EVENT") {
                    pct = Math.min(1, state.eventElapsedMs / targetMs);
                    infoText = "⏳ Бомбы: " + formatMMSS(Math.max(0, (targetMs - state.eventElapsedMs) / 1000));
                } else {
                    fillColor = "#A855F7";
                    infoText = "⚡ Сброс (" + (state.eventChargeDone + 1) + "/" + config.autoChargeCycles + ")";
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
            infoText = (state.currentMode === "FARM") ? "Фарм (Slow)" : "Зарядка (All)";
        }

        if (state.debugDryRun) infoText = "🚫 ТЕСТ | " + infoText;

        ui.run(() => {
            if (cache.profile !== profName) { v.profile.setText(profName); cache.profile = profName; }
            if (cache.timer !== timerTxt)   { v.timer.setText(timerTxt);   cache.timer = timerTxt; }
            if (cache.stats !== statsTxt)   { v.stats.setText(statsTxt);   cache.stats = statsTxt; }
            if (cache.auto !== infoText)    { v.auto.setText(infoText);    cache.auto = infoText; }

            if (sleepVis === 0 && cache.sleep !== sleepStr) {
                v.sleep.setText(sleepStr);
                cache.sleep = sleepStr;
            }
            if (cache.sleepVis !== sleepVis) {
                v.sleep.setVisibility(sleepVis);
                cache.sleepVis = sleepVis;
            }

            if (cache.fillColor !== fillColor) {
                setRoundedBg(v.progressFill, fillColor, 2);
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
                setRoundedBg(win.sBtnDrawer, open ? "#0284C7" : "#334155", 7);
                setRoundedBg(win.tBtnDrawer, open ? "#0284C7" : "#334155", 7);
            });
            if (open) updateTelemetry();
        },
        updateCurtainBtn: function() {
            ui.run(() => {
                let txt = config.oledCurtainEnabled ? "🌑" : "☀";
                let bg = config.oledCurtainEnabled ? "#312E81" : "#334155";
                let stroke = config.oledCurtainEnabled ? "#6366F1" : null;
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
                setRoundedBg(win.sBtnMode, m.bg, 7);
                setRoundedBg(win.tBtnMode, m.bg, 7);
            });
            updateTelemetry();
        },
        setPausedUI: function(paused) {
            ui.run(() => {
                let dotTxt = paused ? "● ПАУЗА" : "● РАБОТА";
                let dotClr = colors.parseColor(paused ? "#F59E0B" : "#10B981");
                let btnTxt = paused ? "▶" : "⏸";
                let btnBg  = paused ? "#D97706" : "#059669";

                win.sStatusDot.setText(dotTxt);
                win.sStatusDot.setTextColor(dotClr);
                win.tStatusDot.setText(dotTxt);
                win.tStatusDot.setTextColor(dotClr);

                win.sBtnToggle.setText(btnTxt);
                win.mBtnToggle.setText(btnTxt);
                win.tBtnToggle.setText(btnTxt);
                setRoundedBg(win.sBtnToggle, btnBg, 7);
                setRoundedBg(win.mBtnToggle, btnBg, 7);
                setRoundedBg(win.tBtnToggle, btnBg, 7);
            });
        },
        updateTelemetry: updateTelemetry,
        close: function() {
            try { win.close(); } catch (e) {}
        }
    };
})();

module.exports = Hud;