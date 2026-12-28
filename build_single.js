// Сборщик модульного проекта auto_bombs в один автономный JS-файл (без папки private/)
// Запускать прямо из AutoJs6 внутри папки /storage/emulated/0/Download/скрипты/auto_bombs/

const MODULES = [
    "./src/constants.js",
    "./src/state.js",
    "./src/utils.js",
    "./src/device.js",
    "./src/storage.js",
    "./src/debug.js",
    "./src/screen.js",
    "./src/hud.js",
    "./src/vision.js",
    "./src/engine.js",
    "./src/runners.js",
    "./src/calibration.js",
    "./src/menus.js"
];

function dirname(p) {
    let i = p.lastIndexOf("/");
    return i >= 0 ? p.substring(0, i) : ".";
}

function normalizePath(baseDir, reqPath) {
    let raw = (reqPath.indexOf("./") === 0 || reqPath.indexOf("../") === 0)
        ? (baseDir + "/" + reqPath)
        : reqPath;
    let parts = raw.split("/");
    let out = [];
    for (let i = 0; i < parts.length; i++) {
        let seg = parts[i];
        if (!seg || seg === ".") continue;
        if (seg === "..") { if (out.length > 0) out.pop(); }
        else out.push(seg);
    }
    return "./" + out.join("/");
}

function rewriteRequires(code, fileId) {
    let dir = dirname(fileId);
    return code.replace(/require\s*\(\s*(['"])([^'"]+)\1\s*\)/g, function(m, q, req) {
        let norm = normalizePath(dir, req);
        return "__require(" + q + norm + q + ")";
    });
}

let root = files.cwd();
let distDir = files.join(root, "dist");
files.ensureDir(distDir + "/");

let chunks = [];
chunks.push("// авто бомбы v 3.0 — единый публичный файл (собран build_single.js без private/)");
chunks.push("var __modules = {};");
chunks.push("var __cache = {};");
chunks.push("function __require(id) {");
chunks.push("    if (__cache[id]) return __cache[id].exports;");
chunks.push("    if (!__modules[id]) { return null; }");
chunks.push("    var module = { exports: {} };");
chunks.push("    __cache[id] = module;");
chunks.push("    __modules[id](module, module.exports, __require);");
chunks.push("    return module.exports;");
chunks.push("}");
chunks.push("");

for (let i = 0; i < MODULES.length; i++) {
    let id = MODULES[i];
    let fullPath = files.join(root, id.substring(2));
    if (!files.exists(fullPath)) {
        toast("Не найден файл: " + id);
        exit();
    }
    let src = files.read(fullPath);
    src = rewriteRequires(src, id);
    chunks.push('__modules["' + id + '"] = function(module, exports, require) {');
    chunks.push(src);
    chunks.push("};");
    chunks.push("");
}

let mainPath = files.join(root, "main.js");
let mainSrc = rewriteRequires(files.read(mainPath), "./main.js");
chunks.push("// === ENTRY: main.js ===");
chunks.push(mainSrc);

let outPath = files.join(distDir, "auto_bombs_v3.0_public.js");
files.write(outPath, chunks.join("\n"));
toast("Собрано: " + outPath);
console.log("Single-file public build saved to:", outPath);