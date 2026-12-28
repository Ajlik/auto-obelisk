// Хранилище, профили и накопительная статистика v3.1.1 (Storage)

const C = require("./constants.js");

const Storage = (function() {
    const db = storages.create(C.STORAGE_NAME);

    function cloneVal(v) {
        return Array.isArray(v) ? v.slice() : v;
    }

    function cloneSettings(src) {
        let out = {};
        for (let k in C.DEFAULT_SETTINGS) {
            out[k] = (src && src[k] !== undefined) ? cloneVal(src[k]) : cloneVal(C.DEFAULT_SETTINGS[k]);
        }
        return out;
    }

    function applyInPlace(target, src) {
        for (let k in C.DEFAULT_SETTINGS) {
            target[k] = (src && src[k] !== undefined) ? cloneVal(src[k]) : cloneVal(C.DEFAULT_SETTINGS[k]);
        }
    }

    function starterProfiles() {
        return [
            {
                id: "prof_cap", name: "🔋 Разгон капа", mode: "AUTO",
                settings: cloneSettings({ cherryTarget: "BATTERY", autoFarmMinutes: 15, oledCurtainOpacity: 92 })
            },
            {
                id: "prof_gems", name: "💎 Фарм гемов", mode: "AUTO",
                settings: cloneSettings({ cherryTarget: "GEM", autoFarmMinutes: 10, oledCurtainEnabled: false })
            },
            {
                id: "prof_event", name: "🎄 Фарм Ивента", mode: "EVENT",
                settings: cloneSettings({ eventHybridBombMinutes: 15, oledCurtainOpacity: 92 })
            },
            {
                id: "prof_night", name: "🌙 Ночной OLED", mode: "AUTO",
                settings: cloneSettings({ oledCurtainOpacity: 100, hudDimOpacity: 20, sleepTimerMinutes: 240 })
            }
        ];
    }

    let profiles = db.get("profiles", null);
    let needSave = false;
    if (!profiles || !profiles.length) {
        profiles = starterProfiles();
        needSave = true;
    }
    for (let i = 0; i < profiles.length; i++) {
        profiles[i].settings = cloneSettings(profiles[i].settings);
        if (!profiles[i].mode) { profiles[i].mode = "AUTO"; needSave = true; }
    }

    // Одноразовая миграция старого дефолта Freebies (15с → 220с = 3:40)
    if (!db.get("migrated_freebie_310", false)) {
        for (let i = 0; i < profiles.length; i++) {
            if (profiles[i].settings.freebieCheckIntervalSec === 15) {
                profiles[i].settings.freebieCheckIntervalSec = 220;
                needSave = true;
            }
        }
        db.put("migrated_freebie_310", true);
    }

    if (needSave) db.put("profiles", profiles);

    let activeId = db.get("activeProfileId", profiles[0].id);

    function findProfile(id) {
        for (let i = 0; i < profiles.length; i++) {
            if (profiles[i].id === id) return profiles[i];
        }
        return null;
    }

    let activeProfile = findProfile(activeId) || profiles[0];
    activeId = activeProfile.id;
    const config = cloneSettings(activeProfile.settings);

    let savedLife = db.get("lifetimeStats", {});
    const lifetime = {};
    for (let k in C.DEFAULT_LIFETIME) {
        lifetime[k] = (savedLife && typeof savedLife[k] === "number") ? savedLife[k] : 0;
    }

    const defaultPos = {
        SIDE: { x: Math.round(10 * C.DENSITY), y: Math.round(230 * C.DENSITY) },
        TOP:  { x: Math.max(0, Math.round((C.SCREEN_W - 365 * C.DENSITY) / 2)), y: 0 },
        MINI: { x: Math.round(10 * C.DENSITY), y: Math.round(230 * C.DENSITY) }
    };

    return {
        getProfiles: () => profiles,
        findProfile: findProfile,
        getActiveProfile: () => activeProfile,
        getActiveId: () => activeId,
        getConfig: () => config,
        getLifetime: () => lifetime,
        cloneSettings: cloneSettings,
        createStarters: starterProfiles,
        saveProfiles: function() {
            db.put("profiles", profiles);
            db.put("activeProfileId", activeId);
        },
        syncActiveConfig: function() {
            activeProfile.settings = cloneSettings(config);
            this.saveProfiles();
        },
        resetActiveConfig: function() {
            applyInPlace(config, C.DEFAULT_SETTINGS);
            this.syncActiveConfig();
        },
        setActiveProfile: function(prof) {
            activeProfile = prof;
            activeId = prof.id;
            applyInPlace(config, prof.settings);
            this.saveProfiles();
        },
        restoreFromBackup: function(data) {
            if (data.profiles && data.profiles.length) {
                profiles.length = 0;
                for (let i = 0; i < data.profiles.length; i++) {
                    let p = data.profiles[i];
                    profiles.push({
                        id: String(p.id || ("prof_" + Date.now() + "_" + i)),
                        name: String(p.name || ("Профиль " + (i + 1))),
                        mode: p.mode || "AUTO",
                        settings: cloneSettings(p.settings)
                    });
                }
                let nextActive = findProfile(data.activeProfileId) || profiles[0];
                activeProfile = nextActive;
                activeId = nextActive.id;
                applyInPlace(config, activeProfile.settings);
                this.saveProfiles();
            }
            if (data.lifetimeStats && typeof data.lifetimeStats === "object") {
                for (let k in C.DEFAULT_LIFETIME) {
                    if (typeof data.lifetimeStats[k] === "number") lifetime[k] = data.lifetimeStats[k];
                }
                this.saveLifetime();
            }
            if (data.hudStyle === "TOP" || data.hudStyle === "SIDE") {
                this.saveHudStyle(data.hudStyle);
            }
            if (data.hudPositions && typeof data.hudPositions === "object") {
                for (let kind in defaultPos) {
                    let pos = data.hudPositions[kind];
                    if (pos && typeof pos.x === "number" && typeof pos.y === "number") {
                        this.saveHudPos(kind, pos.x, pos.y);
                    }
                }
            }
        },
        saveLifetime: function() {
            db.put("lifetimeStats", lifetime);
        },
        resetLifetime: function() {
            for (let k in C.DEFAULT_LIFETIME) lifetime[k] = 0;
            this.saveLifetime();
        },
        getHudStyle: function() {
            let s = db.get("hudStyle_v27", "SIDE");
            return (s === "TOP" || s === "SIDE") ? s : "SIDE";
        },
        saveHudStyle: function(style) {
            db.put("hudStyle_v27", style);
        },
        getHudPos: function(kind) {
            let def = defaultPos[kind] || defaultPos.SIDE;
            if (kind === "TOP") return db.get("hudPos_TOP_v27", db.get("hudPos_v261", def));
            return db.get("hudPos_" + kind + "_v27", def);
        },
        saveHudPos: function(kind, x, y) {
            db.put("hudPos_" + kind + "_v27", { x: Math.round(x), y: Math.round(y) });
        },
        resetAllHudPos: function() {
            for (let k in defaultPos) db.put("hudPos_" + k + "_v27", defaultPos[k]);
        }
    };
})();

module.exports = {
    Storage: Storage,
    config: Storage.getConfig(),
    lifetimeStats: Storage.getLifetime()
};