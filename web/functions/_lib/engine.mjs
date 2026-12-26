var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/shell-blocks.mjs
var shell_blocks_exports = {};
__export(shell_blocks_exports, {
  SHELL_BLOCK_PATHS: () => SHELL_BLOCK_PATHS,
  renderShellBlocks: () => renderShellBlocks
});
async function renderShellBlocks({ load } = {}) {
  const [{ resolveBlock }, render] = load ? await load() : await loadCoreforge();
  const { renderPublishLane } = render.default ?? render;
  const docs = await resolveBlock("docs-shell", { fillIdentity: false });
  const ci = await resolveBlock("ci", { fillIdentity: false });
  const out = /* @__PURE__ */ new Map();
  for (const [rel, buf] of docs.files) {
    if (rel.startsWith("docs/")) out.set(DOCS_ROOT + rel.slice("docs/".length), buf);
  }
  for (const [rel, buf] of ci.files) {
    if (!rel.startsWith(".github/workflows/")) continue;
    const name = rel.slice(".github/workflows/".length);
    out.set(CI_ROOT + (CI_RENAME[name] ?? name), buf);
  }
  out.set(CI_ROOT + "publish.yml", Buffer.from(renderPublishLane({ flavor: "adopter", publishers: ["npm"] }), "utf8"));
  return out;
}
var DOCS_ROOT, CI_ROOT, CI_RENAME, STALE, SHELL_BLOCK_PATHS, loadCoreforge;
var init_shell_blocks = __esm({
  "src/shell-blocks.mjs"() {
    DOCS_ROOT = "templates/monoforge/docs/";
    CI_ROOT = "templates/monoforge-headless/.github/workflows/";
    CI_RENAME = { "docs-deploy.yml": "docs.yml" };
    STALE = ["templates/monoforge/docs/assets/css/style.css"];
    SHELL_BLOCK_PATHS = [...STALE];
    loadCoreforge = () => Promise.all([
      import(["coreforge", "blocks"].join("/")),
      import(["coreforge", "lib", "publish", "render.cjs"].join("/"))
    ]);
  }
});

// src/paths.mjs
var norm = (p) => {
  const abs = String(p).startsWith("/");
  const out = [];
  for (const seg of String(p).split("/")) {
    if (seg === "" || seg === ".") continue;
    if (seg === "..") {
      if (out.length && out[out.length - 1] !== "..") out.pop();
      else if (!abs) out.push("..");
      continue;
    }
    out.push(seg);
  }
  const body = out.join("/");
  if (abs) return "/" + body;
  return body === "" ? "." : body;
};
function join(...parts) {
  return norm(parts.filter((p) => p != null && p !== "").join("/"));
}
function dirname(p) {
  const s = norm(p);
  if (s === "/" || s === ".") return s === "/" ? "/" : ".";
  const i = s.lastIndexOf("/");
  if (i < 0) return ".";
  if (i === 0) return "/";
  return s.slice(0, i);
}
function relative(from, to) {
  const f = norm(from).split("/").filter(Boolean);
  const t = norm(to).split("/").filter(Boolean);
  let i = 0;
  while (i < f.length && i < t.length && f[i] === t[i]) i++;
  const up = f.slice(i).map(() => "..");
  return [...up, ...t.slice(i)].join("/");
}

// src/fs-adapter.mjs
var FS_ADAPTER_METHODS = [
  "existsSync",
  "readFileSync",
  "writeFileSync",
  "mkdirSync",
  "readdirSync",
  "rmSync",
  "copyFileSync",
  "statSync"
];
var defaultFs = null;
function setDefaultFs(adapter) {
  defaultFs = adapter;
}
function getDefaultFs() {
  return defaultFs;
}
var normalize = (p) => {
  const s = String(p).replace(/\\/g, "/").replace(/\/+/g, "/");
  if (s.length > 1 && s.endsWith("/")) return s.slice(0, -1);
  return s === "" ? "/" : s;
};
var parentOf = (p) => {
  const i = p.lastIndexOf("/");
  return i <= 0 ? "/" : p.slice(0, i);
};
function memoryFs(initial = {}) {
  const nodes = /* @__PURE__ */ new Map();
  const put = (rawPath, data) => nodes.set(normalize(rawPath), { dir: false, data });
  const ensureDir = (rawPath) => {
    const p = normalize(rawPath);
    if (p === "/" || nodes.has(p)) return;
    ensureDir(parentOf(p));
    nodes.set(p, { dir: true });
  };
  for (const [path, data] of Object.entries(initial)) {
    ensureDir(parentOf(normalize(path)));
    put(path, typeof data === "string" ? new TextEncoder().encode(data) : data);
  }
  const readFileSync = (path, enc) => {
    const node = nodes.get(normalize(path));
    if (!node || node.dir) throw Object.assign(new Error(`ENOENT: no such file, '${path}'`), { code: "ENOENT" });
    if (enc === "utf8" || enc === "utf-8") return new TextDecoder().decode(node.data);
    return node.data;
  };
  return {
    memory: true,
    existsSync: (path) => nodes.has(normalize(path)),
    readFileSync,
    writeFileSync: (path, data, enc) => {
      ensureDir(parentOf(normalize(path)));
      const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data instanceof Uint8Array ? data : new TextEncoder().encode(String(data));
      void enc;
      put(path, bytes);
    },
    mkdirSync: (path) => {
      ensureDir(path);
    },
    readdirSync: (path, opts = {}) => {
      const base = normalize(path);
      const prefix = base === "/" ? "/" : base + "/";
      const seen = /* @__PURE__ */ new Map();
      for (const key of nodes.keys()) {
        if (key === base || !key.startsWith(prefix)) continue;
        const rest = key.slice(prefix.length);
        const name = rest.split("/")[0];
        if (!name) continue;
        const isDir = rest.includes("/") || nodes.get(key)?.dir === true;
        if (!seen.has(name)) seen.set(name, isDir);
      }
      const entries = [...seen.entries()].map(([name, isDir]) => ({
        name,
        isDirectory: () => isDir,
        isFile: () => !isDir
      }));
      if (opts.withFileTypes) return entries;
      return entries.map((e) => e.name);
    },
    rmSync: (path, opts = {}) => {
      const target = normalize(path);
      if (!nodes.has(target)) {
        if (opts.force) return;
        throw Object.assign(new Error(`ENOENT: no such file or directory, '${path}'`), { code: "ENOENT" });
      }
      if (!opts.recursive) {
        nodes.delete(target);
        return;
      }
      const prefix = target + "/";
      for (const key of [...nodes.keys()]) {
        if (key === target || key.startsWith(prefix)) nodes.delete(key);
      }
    },
    copyFileSync: (src, dest) => {
      const node = nodes.get(normalize(src));
      if (!node || node.dir) throw Object.assign(new Error(`ENOENT: no such file, '${src}'`), { code: "ENOENT" });
      ensureDir(parentOf(normalize(dest)));
      put(dest, node.data);
    },
    statSync: (path) => {
      const node = nodes.get(normalize(path));
      if (!node) throw Object.assign(new Error(`ENOENT: no such file, '${path}'`), { code: "ENOENT" });
      return { isDirectory: () => node.dir === true, isFile: () => node.dir !== true };
    }
  };
}

// src/sha256.mjs
var K = new Uint32Array([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);
var rotr = (x, n) => x >>> n | x << 32 - n;
function sha256(input) {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  const len = bytes.length;
  const bitLen = len * 8;
  const withOne = len + 1;
  const padded = new Uint8Array(Math.ceil((withOne + 8) / 64) * 64);
  padded.set(bytes);
  padded[len] = 128;
  const dv = new DataView(padded.buffer);
  dv.setUint32(padded.length - 4, bitLen >>> 0, false);
  dv.setUint32(padded.length - 8, Math.floor(bitLen / 4294967296), false);
  const H = new Uint32Array([
    1779033703,
    3144134277,
    1013904242,
    2773480762,
    1359893119,
    2600822924,
    528734635,
    1541459225
  ]);
  const w = new Uint32Array(64);
  for (let off = 0; off < padded.length; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ w[i - 15] >>> 3;
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ w[i - 2] >>> 10;
      w[i] = w[i - 16] + s0 + w[i - 7] + s1 >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = e & f ^ ~e & g;
      const t1 = h + S1 + ch + K[i] + w[i] >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = a & b ^ a & c ^ b & c;
      const t2 = S0 + maj >>> 0;
      h = g;
      g = f;
      f = e;
      e = d + t1 >>> 0;
      d = c;
      c = b;
      b = a;
      a = t1 + t2 >>> 0;
    }
    H[0] = H[0] + a >>> 0;
    H[1] = H[1] + b >>> 0;
    H[2] = H[2] + c >>> 0;
    H[3] = H[3] + d >>> 0;
    H[4] = H[4] + e >>> 0;
    H[5] = H[5] + f >>> 0;
    H[6] = H[6] + g >>> 0;
    H[7] = H[7] + h >>> 0;
  }
  return [...H].map((x) => x.toString(16).padStart(8, "0")).join("");
}

// src/templates.mjs
var ROOT_CACHE;
var fileUrlToPath = (u) => decodeURIComponent(String(u).replace(/^file:\/\//, "").replace(/^\/([A-Za-z]:)/, "$1"));
var defaultRoot = () => ROOT_CACHE ??= join(fileUrlToPath(new URL("..", import.meta.url)));
var defaultFs2 = () => {
  const fs = getDefaultFs();
  if (!fs) throw new Error("no storage adapter is set - pass { fs: memoryFs() } (see src/fs-adapter.mjs)");
  return fs;
};
var TEMPLATES = {
  // The full fleet scaffold: the docs system + gates + root docs + the labs /
  // horcrux convention + the Pages canary, chaining the CI battery. A stamped
  // repo gets the whole tree from one call.
  monoforge: {
    description: "The full fleet scaffold - docs, gates, root docs, labs/horcrux, canary - chaining the CI battery.",
    chain: ["monoforge-headless"]
  },
  // CI only: the `.github/` battery (test / docs / publish). A repo that brings
  // its own docs tree still inherits the gates, the docs lane, and the release
  // ladder.
  "monoforge-headless": {
    description: "CI only - the .github/ battery (test, docs, publish), no scaffold.",
    chain: []
  }
};
function resolveChain(name, seen = []) {
  if (seen.includes(name)) {
    throw new Error(`template chain cycle: ${[...seen, name].join(" -> ")}`);
  }
  const cfg = TEMPLATES[name];
  if (!cfg) throw new Error(`unknown template profile "${name}" (known: ${Object.keys(TEMPLATES).join(", ")})`);
  const order = [];
  for (const child of cfg.chain) order.push(...resolveChain(child, [...seen, name]));
  order.push(name);
  return order;
}
function loadProfile(name, { fs = defaultFs2(), root = defaultRoot() } = {}) {
  const dir = join(root, "templates", name);
  if (!fs.existsSync(dir)) throw new Error(`template "${name}" is not present - the scaffold is missing templates/${name}/`);
  const files = /* @__PURE__ */ new Map();
  const walk = (d, rel) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) {
        walk(join(d, e.name), r);
        continue;
      }
      if (r === "TEMPLATE.md") continue;
      files.set(r, join(d, e.name));
    }
  };
  walk(dir, "");
  return files;
}
function resolveTemplate(name, opts = {}) {
  const merged = /* @__PURE__ */ new Map();
  for (const profile of resolveChain(name)) {
    for (const [rel, src] of loadProfile(profile, opts)) merged.set(rel, src);
  }
  return merged;
}
var isNodeCli = typeof process !== "undefined" && Array.isArray(process.argv) && process.argv[1];
if (isNodeCli && fileUrlToPath(import.meta.url) === fileUrlToPath(process.argv[1])) {
  const argv = process.argv.slice(2);
  if (argv.includes("--list")) {
    for (const [name, cfg] of Object.entries(TEMPLATES)) {
      console.log(`${name}: ${cfg.description}`);
      if (cfg.chain.length) console.log(`  chain: ${cfg.chain.join(", ")}`);
    }
    process.exit(0);
  }
  const i = argv.indexOf("--resolve");
  if (i !== -1) {
    const name = argv[i + 1];
    const files = resolveTemplate(name, { root: defaultRoot() });
    for (const rel of [...files.keys()].sort()) console.log(rel);
    console.log(`# ${files.size} file(s) from ${resolveChain(name).join(" + ")}`);
    process.exit(0);
  }
  console.log("usage: node src/templates.mjs --list | --resolve <name>");
  process.exit(2);
}

// src/stamp.mjs
var ROOT_CACHE2;
var fileUrlToPath2 = (u) => decodeURIComponent(String(u).replace(/^file:\/\//, "").replace(/^\/([A-Za-z]:)/, "$1"));
var defaultRoot2 = () => ROOT_CACHE2 ??= join(fileUrlToPath2(new URL("..", import.meta.url)));
var defaultFs3 = () => {
  const fs = getDefaultFs();
  if (!fs) throw new Error("no storage adapter is set - pass { fs: memoryFs() } (see src/fs-adapter.mjs)");
  return fs;
};
function readFactoryConfig(dir, { fs = defaultFs3() } = {}) {
  const cfgPath = join(dir, "factory.json");
  if (!fs.existsSync(cfgPath)) {
    return { ok: false, code: "E_CONFIG_MISSING", slot: "factory.json", error: `no factory.json in ${dir}/ - monoforge new <dir> needs a config; see README for the schema` };
  }
  let cfg;
  try {
    cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
  } catch (e) {
    return { ok: false, code: "E_CONFIG_INVALID", slot: "factory.json", error: `factory.json is not valid JSON: ${e.message}` };
  }
  const required = ["name", "species", "pitch", "description", "siteDomain"];
  const missing = required.filter((k) => typeof cfg[k] !== "string" || !cfg[k].trim());
  if (missing.length) return { ok: false, code: "E_FIELD_MISSING", slot: missing.join(", "), error: `factory.json missing required keys: ${missing.join(", ")}` };
  if (!/^[a-z0-9][a-z0-9-]*$/.test(cfg.name)) return { ok: false, code: "E_ID_FORMAT", slot: "name", error: `name must be kebab-case (got ${JSON.stringify(cfg.name)})` };
  if (!/^https:\/\//.test(cfg.siteDomain)) return { ok: false, code: "E_SITE_DOMAIN", slot: "siteDomain", error: "siteDomain must be an absolute https URL (the landing domain)" };
  cfg.docsPath = typeof cfg.docsPath === "string" && cfg.docsPath.trim() ? cfg.docsPath.trim() : `docs.creadev.org/${cfg.name}`;
  cfg.version = typeof cfg.version === "string" && /^\d+\.\d+(\.\d+)?$/.test(cfg.version) ? cfg.version : "0.9.0";
  cfg.docsHost = cfg.docsPath.split("/")[0];
  return { ok: true, cfg };
}
var STAMP_TOOL = "monoforge";
function tokenReplacements(cfg, stampDate) {
  return [
    ["__NAME__", cfg.name],
    ["__SPECIES__", cfg.species],
    ["__PITCH__", cfg.pitch],
    ["__DESCRIPTION__", cfg.description],
    ["__DESCRIPTION_LONG__", cfg.description],
    ["__VERSION__", cfg.version],
    ["__SITE_URL__", cfg.siteDomain],
    ["__DOCS_URL__", cfg.docsPath],
    ["__STAMP_DATE__", stampDate],
    ["__STAMP_TOOL__", STAMP_TOOL],
    ["__COREFORGE_CLI__", "coreforge"],
    ["__LANE_REPO__", "dhaupin/freestruct"]
  ];
}
var stampToolName = STAMP_TOOL;
var RECEIPT = ".monoforge-stamp.json";
function readReceipt(dir, { fs = defaultFs3() } = {}) {
  const p = join(dir, RECEIPT);
  if (!fs.existsSync(p)) return null;
  try {
    const r = JSON.parse(fs.readFileSync(p, "utf8"));
    return r && r.stampTool === STAMP_TOOL ? r : null;
  } catch {
    return null;
  }
}
async function stamp(dir, opts = {}) {
  const fs = opts.fs ?? defaultFs3();
  const root = opts.root ?? defaultRoot2();
  const cfgRes = readFactoryConfig(dir, { fs });
  if (!cfgRes.ok) return { ok: false, code: cfgRes.code, slot: cfgRes.slot, error: cfgRes.error };
  const cfg = cfgRes.cfg;
  const receipt = readReceipt(dir, { fs });
  const restamp = Boolean(receipt);
  if (fs.existsSync(dir)) {
    const stray = fs.readdirSync(dir).filter((f) => !["factory.json", ".git"].includes(f));
    if (stray.length && !restamp) {
      return { ok: false, code: "E_STRAY_DIR", slot: dir, error: `${dir} already contains ${stray.join(", ")} - run in an empty directory holding only factory.json` };
    }
    if (restamp && receipt.name && receipt.name !== cfg.name) {
      return { ok: false, code: "E_IDENTITY_DRIFT", slot: "name", error: `${dir} was stamped as "${receipt.name}" - refusing to re-stamp it as "${cfg.name}" (identity drift is not a re-stamp)` };
    }
  }
  const profile = typeof cfg.profile === "string" && cfg.profile.trim() ? cfg.profile.trim() : "monoforge";
  if (!TEMPLATES[profile]) {
    return { ok: false, code: "E_PROFILE_UNKNOWN", slot: "profile", error: `factory.json profile "${profile}" is not a known profile (known: ${Object.keys(TEMPLATES).join(", ")})` };
  }
  let resolved;
  try {
    resolved = resolveTemplate(profile, { fs, root });
  } catch (e) {
    return { ok: false, code: "E_TEMPLATE_RESOLUTION", slot: profile, error: `template resolution failed: ${e.message}` };
  }
  if (resolved.size === 0) return { ok: false, code: "E_TEMPLATE_EMPTY", slot: profile, error: `profile "${profile}" resolved to no files - the scaffold is missing templates/${profile}/` };
  const priorHashes = restamp && receipt.hashes && typeof receipt.hashes === "object" ? receipt.hashes : {};
  const skipped = [];
  const copied = [];
  for (const [rel, src] of resolved) {
    const dest = join(dir, rel);
    const exists = fs.existsSync(dest);
    if (exists && restamp) {
      const recorded = priorHashes[rel];
      const onDisk = sha256(fs.readFileSync(dest, "utf8"));
      if (recorded && onDisk !== recorded) {
        skipped.push(rel);
        continue;
      }
    }
    fs.mkdirSync(dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
    copied.push(rel);
  }
  const shellBlocks = { rendered: 0 };
  if (opts.shellBlocks !== false) {
    try {
      const { renderShellBlocks: renderShellBlocks2 } = await Promise.resolve().then(() => (init_shell_blocks(), shell_blocks_exports));
      const rendered = await renderShellBlocks2();
      for (const [tplRel, buf] of rendered) {
        const rel = tplRel.startsWith("templates/monoforge/") ? tplRel.slice("templates/monoforge/".length) : tplRel.startsWith("templates/monoforge-headless/") ? tplRel.slice("templates/monoforge-headless/".length) : null;
        if (!rel) continue;
        const dest = join(dir, rel);
        const exists = fs.existsSync(dest);
        if (exists && restamp) {
          const recorded = priorHashes[rel];
          const onDisk = sha256(fs.readFileSync(dest));
          if (recorded && onDisk !== recorded) {
            skipped.push(rel);
            continue;
          }
        }
        fs.mkdirSync(dirname(dest), { recursive: true });
        fs.writeFileSync(dest, buf);
        copied.push(rel);
        shellBlocks.rendered++;
      }
    } catch (e) {
      shellBlocks.error = e.message;
    }
  }
  const stampDate = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const reps = tokenReplacements(cfg, stampDate);
  const touched = [];
  let filled = 0;
  const walk = (d) => {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = join(d, f.name);
      if (f.isDirectory()) {
        walk(p);
        continue;
      }
      const rel = relative(dir, p);
      if (restamp && skipped.includes(rel)) continue;
      if (restamp && !copied.includes(rel) && rel !== "gitignore.tmpl") continue;
      if (/\.(?:woff2?|png|jpe?g|gif|webp|ico|pdf|zip|gz)$/i.test(rel)) {
        touched.push(rel);
        continue;
      }
      let s = fs.readFileSync(p, "utf8");
      const before = s;
      for (const [tok, val] of reps) s = s.replaceAll(tok, () => val);
      if (s !== before) {
        fs.writeFileSync(p, s);
        filled++;
      }
      touched.push(rel);
    }
  };
  walk(dir);
  const gi = join(dir, "gitignore.tmpl");
  if (fs.existsSync(gi)) {
    const giRel = ".gitignore";
    if (!(restamp && priorHashes[giRel] && sha256(fs.readFileSync(join(dir, giRel), "utf8")) !== priorHashes[giRel])) {
      fs.writeFileSync(join(dir, giRel), fs.readFileSync(gi, "utf8"));
    } else {
      skipped.push(giRel);
    }
    fs.rmSync(gi);
    if (!touched.includes(giRel)) touched.push(giRel);
  }
  const emitted = [.../* @__PURE__ */ new Set([...touched, ...copied, ...skipped])].filter((rel) => fs.existsSync(join(dir, rel)));
  const hashes = {};
  for (const rel of emitted) {
    try {
      hashes[rel] = sha256(fs.readFileSync(join(dir, rel), "utf8"));
    } catch {
    }
  }
  for (const rel of skipped) {
    if (priorHashes[rel]) hashes[rel] = priorHashes[rel];
  }
  fs.writeFileSync(join(dir, RECEIPT), JSON.stringify({
    stampTool: STAMP_TOOL,
    name: cfg.name,
    version: cfg.version,
    date: stampDate,
    files: touched,
    hashes
  }, null, 2) + "\n");
  return { ok: true, dir, filled, manifest: touched.length, skipped, restamp, cfg, shellBlocks };
}
export {
  FS_ADAPTER_METHODS,
  RECEIPT,
  TEMPLATES,
  getDefaultFs,
  memoryFs,
  readFactoryConfig,
  resolveChain,
  resolveTemplate,
  setDefaultFs,
  sha256,
  stamp,
  stampToolName,
  tokenReplacements
};
