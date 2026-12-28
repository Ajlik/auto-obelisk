// Экспорт и импорт настроек, профилей, статистики и калибровки устройства в JSON (Backup)

const C = require("./constants.js");
const StorageMod = require("./storage.js");
const Storage = StorageMod.Storage;
const Device = require("./device.js");

const Backup = (function() {
    function getBackupDir() {
        return files.join(files.cwd(), "backups");
    }

    function pad2(n) {
        return n < 10 ? "0" + n : String(n);
    }

    function makeTimestamp() {
        let d = new Date();
        return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) +
            "_" + pad2(d.getHours()) + "-" + pad2(d.getMinutes()) + "-" + pad2(d.getSeconds());
    }

    function buildPayload() {
        return {
            format: "auto_bombs_backup",
            version: C.APP_VERSION,
            exportedAt: new Date().toISOString(),
            device: {
                label: Device.getDeviceLabel(),
                width: Device.getWidth(),
                height: Device.getHeight(),
                calKey: Device.getCalKey()
            },
            activeProfileId: Storage.getActiveId(),
            profiles: Storage.getProfiles(),
            lifetimeStats: Storage.getLifetime(),
            hudStyle: Storage.getHudStyle(),
            hudPositions: {
                SIDE: Storage.getHudPos("SIDE"),
                TOP:  Storage.getHudPos("TOP"),
                MINI: Storage.getHudPos("MINI")
            },
            calibration: Device.getCalibrationMap()
        };
    }

    function exportToString() {
        return JSON.stringify(buildPayload(), null, 2);
    }

    function exportToFile() {
        let dir = getBackupDir();
        files.ensureDir(dir + "/");
        let name = "backup_" + makeTimestamp() + ".json";
        let full = files.join(dir, name);
        files.write(full, exportToString());
        return full;
    }

    function listBackupFiles() {
        let dir = getBackupDir();
        if (!files.exists(dir)) return [];
        let arr = files.listDir(dir, function(name) {
            return /\.json$/i.test(name);
        });
        arr.sort();
        arr.reverse();
        return arr;
    }

    function applyJsonString(raw) {
        let data;
        try {
            data = JSON.parse(raw);
        } catch (e) {
            return { ok: false, error: "Некорректный JSON: " + e };
        }
        if (!data || data.format !== "auto_bombs_backup" || !Array.isArray(data.profiles) || !data.profiles.length) {
            return { ok: false, error: "Файл не похож на резервную копию auto_bombs" };
        }

        Storage.restoreFromBackup(data);

        // Калибровку применяем только если совпадает разрешение экрана
        let calApplied = false;
        if (data.calibration && typeof data.calibration === "object" && data.device &&
            data.device.width === Device.getWidth() && data.device.height === Device.getHeight()) {
            Device.resetCalibration();
            for (let k in data.calibration) {
                let pt = data.calibration[k];
                if (pt && typeof pt.x === "number" && typeof pt.y === "number") {
                    Device.setPoint(k, pt.x, pt.y);
                }
            }
            calApplied = true;
        }

        return {
            ok: true,
            profiles: data.profiles.length,
            calApplied: calApplied,
            fromVer: data.version || "?"
        };
    }

    function importFromFile(fileName) {
        let full = files.join(getBackupDir(), fileName);
        if (!files.exists(full)) return { ok: false, error: "Файл не найден" };
        return applyJsonString(files.read(full));
    }

    return {
        getBackupDir: getBackupDir,
        exportToString: exportToString,
        exportToFile: exportToFile,
        listBackupFiles: listBackupFiles,
        importFromFile: importFromFile,
        applyJsonString: applyJsonString
    };
})();

module.exports = Backup;