import { copyFileSync, existsSync, lstatSync, readFileSync, realpathSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative } from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

const SELF_ENTRY_IDS = new Set(["plugin-toggle", "dsh-plugin-toggle", "dsh-plugin-toggle-manager", "@deepseek-ai/dsh-plugin-toggle"]);
// These entries are the DSH Web boot path and the settings surface needed to
// recover the manager.  Combinations may not turn them off, otherwise an empty
// (or incomplete) combination can leave the Web profile unable to start.
const REQUIRED_ENTRY_IDS = new Set([
  "include", "settings", "web-startup", "webserver", "web-runtime", "modules", "connection", "api-remotes", "client-runtime", "cordis-client-runner", "ui-settings", "ui-settings-plugins",
]);
// Both sandbox executors provide the same `shell` service. Cordis cannot boot
// when they are enabled together, so presets and direct switches keep one active.
const MUTUALLY_EXCLUSIVE_ENTRY_GROUPS = [["bash-sandbox", "pwsh-sandbox"]];
function preferredEntryId(group) { return process.platform === "win32" && group.includes("pwsh-sandbox") ? "pwsh-sandbox" : group[0]; }
// A blank combination means “no optional/external plugins”, not “no Harness”.
// DSH modules expose stable package names even when their loader IDs are hashed,
// so identify the built-in Harness surface by package name instead of maintaining
// a fragile, incomplete list of loader IDs.
function isHarnessCorePlugin(entry) {
  const id = entry?.options?.id;
  const name = String(entry?.options?.name || "");
  return REQUIRED_ENTRY_IDS.has(id) || name === "cordis:include" || name.startsWith("@deepseek-ai/dsh-");
}
const API_PATH = "/api/dsh-plugin-toggle/plugins";
const PRESET_FILE = "dsh-plugin-toggle.presets.json";
const PRESET_VERSION = 1;
const MAX_BODY_BYTES = 64 * 1024;

function resolveProfileDir(ctx) {
  const baseUrl = String(ctx.baseUrl);
  return baseUrl.startsWith("file:") ? fileURLToPath(baseUrl) : baseUrl.replace(/[\\/]$/, "");
}
function parseYamlScalar(value) {
  const trimmed = value.replace(/\s+#.*$/, "").trim();
  if (trimmed.length >= 2 && trimmed.startsWith("'") && trimmed.endsWith("'")) return trimmed.slice(1, -1).replace(/''/g, "'");
  if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
    try { return JSON.parse(trimmed); } catch { return trimmed.slice(1, -1); }
  }
  return trimmed;
}
function formatYamlScalar(id) { return /^[A-Za-z0-9_@./:-]+$/.test(id) ? id : JSON.stringify(id); }
function findEntryRange(lines, id) {
  for (let start = 0; start < lines.length; start++) {
    const match = lines[start].match(/^(\s*)-\s+id:\s*(.*?)\s*$/);
    if (!match || parseYamlScalar(match[2]) !== id) continue;
    const itemIndent = match[1].length;
    const propertyIndent = itemIndent + 2;
    let end = start + 1;
    while (end < lines.length) {
      const line = lines[end];
      if (line.trim() === "" || line.trim().startsWith("#")) { end++; continue; }
      if (line.match(/^(\s*)/)[1].length <= itemIndent) break;
      end++;
    }
    return { start, end, itemIndent, propertyIndent };
  }
  return null;
}
function listPatchEntries(content) {
  const lines = content.split(/\r?\n/);
  const entries = [];
  for (let index = 0; index < lines.length; index++) {
    const match = lines[index].match(/^(\s*)-\s+id:\s*(.*?)\s*$/);
    if (!match) continue;
    const id = parseYamlScalar(match[2]);
    const range = findEntryRange(lines, id);
    if (!range || range.start !== index) continue;
    const disabledLine = lines.slice(range.start + 1, range.end).find(line => new RegExp(`^\\s{${range.propertyIndent}}disabled:\\s*(?:true|false)(?:\\s+#.*)?\\s*$`).test(line));
    entries.push({ id, hasDisabled: disabledLine !== undefined, disabled: disabledLine !== undefined && /^\s*disabled:\s*true(?:\s+#.*)?\s*$/.test(disabledLine) });
  }
  return entries;
}
function setEntryDisabled(content, id, disabled, appendIfMissing, keepFalse = false) {
  const newline = content.includes("\r\n") ? "\r\n" : "\n";
  const hadTrailingNewline = /\r?\n$/.test(content);
  const lines = content === "" ? [] : content.split(/\r?\n/);
  if (hadTrailingNewline) lines.pop();
  const serialize = () => lines.join(newline) + (hadTrailingNewline || lines.length > 0 ? newline : "");
  const range = findEntryRange(lines, id);
  if (!range) {
    if (!appendIfMissing) return { content, found: false, changed: false };
    if (lines.length > 0 && lines.at(-1)?.trim() !== "") lines.push("");
    lines.push(`- id: ${formatYamlScalar(id)}`, `  disabled: ${disabled ? "true" : "false"}`);
    return { content: serialize(), found: false, changed: true };
  }
  const pattern = new RegExp(`^\\s{${range.propertyIndent}}disabled:\\s*(?:true|false)(?:\\s+#.*)?\\s*$`);
  const propertyIndex = lines.findIndex((line, index) => index > range.start && index < range.end && pattern.test(line));
  if (disabled) {
    if (propertyIndex >= 0) {
      if (/^\s*disabled:\s*true(?:\s+#.*)?\s*$/.test(lines[propertyIndex])) return { content, found: true, changed: false };
      lines[propertyIndex] = `${" ".repeat(range.propertyIndent)}disabled: true`;
    } else lines.splice(range.start + 1, 0, `${" ".repeat(range.propertyIndent)}disabled: true`);
  } else if (keepFalse) {
    if (propertyIndex >= 0) {
      if (/^\s*disabled:\s*false(?:\s+#.*)?\s*$/.test(lines[propertyIndex])) return { content, found: true, changed: false };
      lines[propertyIndex] = `${" ".repeat(range.propertyIndent)}disabled: false`;
    } else lines.splice(range.start + 1, 0, `${" ".repeat(range.propertyIndent)}disabled: false`);
  } else if (propertyIndex >= 0) lines.splice(propertyIndex, 1);
  else return { content, found: true, changed: false };
  return { content: serialize(), found: true, changed: true };
}
function readProfilePatch(profileDir) { const path = join(profileDir, "cordis.patch.yml"); return existsSync(path) ? readFileSync(path, "utf8") : ""; }
function writeProfilePatch(profileDir, content) { const path = join(profileDir, "cordis.patch.yml"); if (existsSync(path)) copyFileSync(path, `${path}.bak`); writeFileSync(path, content, "utf8"); }
function removeEntry(content, id) {
  const newline = content.includes("\r\n") ? "\r\n" : "\n";
  const hadTrailingNewline = /\r?\n$/.test(content);
  const lines = content === "" ? [] : content.split(/\r?\n/);
  if (hadTrailingNewline) lines.pop();
  const range = findEntryRange(lines, id);
  if (!range) return { content, changed: false };
  lines.splice(range.start, range.end - range.start);
  while (lines.length && lines.at(-1)?.trim() === "") lines.pop();
  return { content: lines.join(newline) + (hadTrailingNewline || lines.length ? newline : ""), changed: true };
}
function profilePackagePath(profileDir) { return join(profileDir, "package.json"); }
function readProfilePackage(profileDir) {
  const path = profilePackagePath(profileDir);
  if (!existsSync(path)) throw new Error("DSH Web profile package.json was not found.");
  try { return JSON.parse(readFileSync(path, "utf8")); }
  catch { throw new Error("Cannot read the DSH Web profile package.json."); }
}
function writeProfilePackage(profileDir, value) {
  const path = profilePackagePath(profileDir);
  if (existsSync(path)) copyFileSync(path, `${path}.bak`);
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}
function isSafePackageName(value) { return /^(?:@[a-zA-Z0-9_.-]+\/)?[a-zA-Z0-9_.-]+$/.test(value); }
function packageDirectory(profileDir, packageName) { return join(profileDir, "node_modules", ...packageName.split("/")); }
function packagePatchIds(profileDir, packageName) {
  const path = join(packageDirectory(profileDir, packageName), "cordis.patch.yml");
  return existsSync(path) ? listPatchEntries(readFileSync(path, "utf8")).map(entry => entry.id) : [];
}
function isInside(parent, target) { const value = relative(parent, target); return !!value && !value.startsWith("..") && !isAbsolute(value); }
function removeProfileLockDependency(profileDir, packageName) {
  const path = join(profileDir, "pnpm-lock.yaml");
  if (!existsSync(path)) return false;
  const source = readFileSync(path, "utf8"); const newline = source.includes("\r\n") ? "\r\n" : "\n"; const trailing = /\r?\n$/.test(source);
  const lines = source.split(/\r?\n/); if (trailing) lines.pop(); let changed = false;
  const removeBlock = (start, end) => { lines.splice(start, end - start); changed = true; };
  const importers = lines.findIndex(line => line === "importers:");
  const root = importers < 0 ? -1 : lines.findIndex((line, index) => index > importers && line === "  .:");
  const dependencies = root < 0 ? -1 : lines.findIndex((line, index) => index > root && line === "    dependencies:");
  if (dependencies >= 0) {
    let end = dependencies + 1;
    while (end < lines.length && (lines[end].trim() === "" || /^\s{6,}/.test(lines[end]))) end++;
    for (let entryStart = dependencies + 1; entryStart < end; entryStart++) {
      const match = lines[entryStart].match(/^\s{6}(.+?):\s*$/);
      if (!match || parseYamlScalar(match[1]) !== packageName) continue;
      let entryEnd = entryStart + 1;
      while (entryEnd < end && !/^\s{6}.+?:\s*$/.test(lines[entryEnd])) entryEnd++;
      removeBlock(entryStart, entryEnd); break;
    }
  }
  const isPackageRecord = line => {
    const match = line.match(/^\s{2}(.+?):\s*$/);
    if (!match) return false;
    const key = parseYamlScalar(match[1]);
    return key === packageName || key.startsWith(`${packageName}@`);
  };
  for (const sectionName of ["packages:", "snapshots:"]) {
    const section = lines.findIndex(line => line === sectionName);
    if (section < 0) continue;
    let sectionEnd = section + 1;
    while (sectionEnd < lines.length && !/^[^\s]/.test(lines[sectionEnd])) sectionEnd++;
    for (let entryStart = section + 1; entryStart < sectionEnd; entryStart++) {
      if (!isPackageRecord(lines[entryStart])) continue;
      let entryEnd = entryStart + 1;
      while (entryEnd < sectionEnd && !/^\s{2}.+?:\s*$/.test(lines[entryEnd])) entryEnd++;
      removeBlock(entryStart, entryEnd);
      sectionEnd -= entryEnd - entryStart;
      entryStart--;
    }
  }
  if (changed) {
    copyFileSync(path, `${path}.bak`);
    writeFileSync(path, lines.join(newline) + (trailing ? newline : ""), "utf8");
  }
  return changed;
}
function removeInstalledPackage(profileDir, packageName) {
  const directory = packageDirectory(profileDir, packageName);
  if (!existsSync(directory)) return false;
  let realDirectory = "";
  try { realDirectory = realpathSync(directory); } catch { /* remove the visible package path below */ }
  const link = lstatSync(directory).isSymbolicLink();
  if (link) unlinkSync(directory); else rmSync(directory, { recursive: true, force: true });
  const pnpmStore = join(profileDir, "node_modules", ".pnpm");
  if (realDirectory && realDirectory !== directory && isInside(pnpmStore, realDirectory) && existsSync(realDirectory)) rmSync(realDirectory, { recursive: true, force: true });
  return true;
}
function presetPath(profileDir) { return join(profileDir, PRESET_FILE); }
function validatePresetStore(raw) {
  if (!raw || typeof raw !== "object" || raw.version !== PRESET_VERSION || !Array.isArray(raw.presets)) throw new Error(`Invalid ${PRESET_FILE}. Restore its .bak file or remove it to start again.`);
  const seen = new Set();
  const presets = raw.presets.map(value => {
    if (!value || typeof value !== "object" || typeof value.id !== "string" || typeof value.name !== "string" || !Array.isArray(value.enabledIds)) throw new Error(`Invalid preset entry in ${PRESET_FILE}.`);
    if (seen.has(value.id)) throw new Error(`Duplicate preset id in ${PRESET_FILE}.`);
    seen.add(value.id);
    return { id: value.id, name: value.name, enabledIds: [...new Set(value.enabledIds.filter(id => typeof id === "string"))] };
  });
  return { version: PRESET_VERSION, presets };
}
function readPresetStore(profileDir) {
  const path = presetPath(profileDir);
  if (!existsSync(path)) return { version: PRESET_VERSION, presets: [] };
  try { return validatePresetStore(JSON.parse(readFileSync(path, "utf8"))); }
  catch (error) { throw new Error(`Cannot read preset storage: ${error instanceof Error ? error.message : String(error)}`); }
}
function writePresetStore(profileDir, store) { const path = presetPath(profileDir); if (existsSync(path)) copyFileSync(path, `${path}.bak`); writeFileSync(path, `${JSON.stringify(store, null, 2)}\n`, "utf8"); }
function normalizePresetName(name) {
  if (typeof name !== "string") throw new Error("Preset name is required.");
  const normalized = name.trim().replace(/\s+/g, " ");
  if (!normalized || normalized.length > 64) throw new Error("Preset name must be between 1 and 64 characters.");
  return normalized;
}
function assertSafeTarget(id) {
  if (SELF_ENTRY_IDS.has(id)) throw new Error(`Refusing to toggle ${id}: the plugin manager is always kept enabled.`);
  if (REQUIRED_ENTRY_IDS.has(id)) throw new Error(`Refusing to toggle ${id}: this DSH Web core component is always kept enabled.`);
}
function assertSameOrigin(req) {
  const origin = req.headers.origin; const host = req.headers.host;
  if (!origin || !host) return;
  let originHost; try { originHost = new URL(origin).host; } catch { throw new Error("Invalid request origin."); }
  if (originHost !== host) throw new Error("Cross-origin plugin-manager request was rejected.");
}
async function readJson(req) {
  const chunks = []; let size = 0;
  for await (const chunk of req) { size += chunk.length; if (size > MAX_BODY_BYTES) throw new Error("Request body is too large."); chunks.push(chunk); }
  if (!chunks.length) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { throw new Error("Request body must be valid JSON."); }
}
function json(res, status, value) { const body = JSON.stringify(value); res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Content-Length": Buffer.byteLength(body) }); res.end(body); }

class PluginToggleService {
  constructor(ctx) { this.ctx = ctx; }
  list() {
    const loader = this.ctx.get("loader"); if (!loader) return [];
    const configured = new Map(listPatchEntries(readProfilePatch(resolveProfileDir(this.ctx))).filter(entry => entry.hasDisabled).map(entry => [entry.id, entry.disabled]));
    // A loader can expose the same logical plugin ID more than once when a
    // package is reached through multiple dependency paths.  Plugin profiles
    // and presets address plugins by ID, so exposing those duplicate loader
    // entries as separate rows makes the inventory and saved combinations use
    // different counting units.  Collapse them to one logical target here.
    const profileDir = resolveProfileDir(this.ctx);
    const profilePackage = readProfilePackage(profileDir);
    const directDependencies = new Set(Object.keys(profilePackage.dependencies || {}));
    const removablePackageFor = entry => {
      const packageName = String(entry?.options?.name || "");
      if (!isSafePackageName(packageName) || !directDependencies.has(packageName)) return "";
      if (SELF_ENTRY_IDS.has(entry?.options?.id) || isHarnessCorePlugin(entry) || entry?.options?.group) return "";
      return packageName;
    };
    const unique = new Map();
    for (const entry of loader.entries()) {
      const id = entry.options.id;
      const current = unique.get(id);
      if (current) {
        current.disabled = current.disabled && entry.disabled;
        current.group ||= !!entry.options.group;
        current.protected ||= SELF_ENTRY_IDS.has(id);
        current.required ||= isHarnessCorePlugin(entry);
        current.removablePackage ||= removablePackageFor(entry);
      } else {
        unique.set(id, { id, name: entry.options.name, disabled: !!entry.disabled, group: !!entry.options.group, protected: SELF_ENTRY_IDS.has(id), required: isHarnessCorePlugin(entry), removablePackage: removablePackageFor(entry) });
      }
    }
    return [...unique.values()].map(entry => ({ ...entry, configuredDisabled: configured.get(entry.id) ?? entry.disabled }));
  }
  manageable() { return this.list().filter(entry => !entry.group && !entry.protected && !entry.required); }
  normalizeEnabledIds(ids, selectable = new Set(this.manageable().map(entry => entry.id))) {
    const enabled = new Set(Array.isArray(ids) ? ids.filter(id => typeof id === "string" && selectable.has(id)) : []);
    for (const id of REQUIRED_ENTRY_IDS) if (selectable.has(id)) enabled.add(id);
    for (const group of MUTUALLY_EXCLUSIVE_ENTRY_GROUPS) {
      const active = group.filter(id => enabled.has(id));
      if (active.length > 1) {
        const preferred = preferredEntryId(group);
        for (const id of group) if (id !== preferred) enabled.delete(id);
      }
    }
    return [...enabled];
  }
  getEntry(id) { const loader = this.ctx.get("loader"); if (!loader) return null; try { return loader.resolve(id); } catch { return null; } }
  assertToggleableTarget(id) { assertSafeTarget(id); const entry = this.getEntry(id); if (!entry) throw new Error(`Loader entry not found: ${id}`); if (isHarnessCorePlugin(entry)) throw new Error(`Refusing to toggle ${id}: this DSH Harness core component is always kept enabled.`); if (entry.options?.group) throw new Error(`Refusing to toggle ${id}: plugin groups must be managed through their individual entries.`); }
  resolveName(id) { return this.getEntry(id)?.options?.name || id; }
  writeDisabled(id, disabled) {
    this.assertToggleableTarget(id);
    const profileDir = resolveProfileDir(this.ctx);
    let content = readProfilePatch(profileDir);
    const update = setEntryDisabled(content, id, disabled, true, !disabled);
    content = update.content;
    let changed = update.changed;
    // Enabling one executor disables its conflicting peer in the same write.
    if (!disabled) {
      for (const group of MUTUALLY_EXCLUSIVE_ENTRY_GROUPS) {
        if (!group.includes(id)) continue;
        for (const peer of group) {
          if (peer === id || !this.getEntry(peer)) continue;
          const peerUpdate = setEntryDisabled(content, peer, true, false);
          content = peerUpdate.content;
          changed ||= peerUpdate.changed;
        }
      }
    }
    if (changed) writeProfilePatch(profileDir, content);
    return { id, name: this.resolveName(id), disabled, changed };
  }
  toggle(id) { const current = this.list().find(entry => entry.id === id); if (!current) throw new Error(`Loader entry not found: ${id}`); return this.writeDisabled(id, !current.configuredDisabled); }
  enable(id) { return this.writeDisabled(id, false); }
  disable(id) { return this.writeDisabled(id, true); }
  uninstall(id) {
    this.assertToggleableTarget(id);
    const profileDir = resolveProfileDir(this.ctx);
    const target = this.list().find(entry => entry.id === id);
    const packageName = target?.removablePackage;
    if (!packageName) throw new Error("This plugin is not an independently installed non-system package and cannot be deleted here.");
    if (!isSafePackageName(packageName)) throw new Error("Unsafe plugin package name.");
    const profilePackage = readProfilePackage(profileDir);
    if (!Object.prototype.hasOwnProperty.call(profilePackage.dependencies || {}, packageName)) throw new Error("This plugin package is not a direct dependency of the DSH Web profile.");
    const ownedEntries = this.list().filter(entry => entry.removablePackage === packageName);
    const ids = new Set([...ownedEntries.map(entry => entry.id), ...packagePatchIds(profileDir, packageName)]);
    let patch = readProfilePatch(profileDir); let patchChanged = false;
    for (const entryId of ids) { const update = removeEntry(patch, entryId); patch = update.content; patchChanged ||= update.changed; }
    if (patchChanged) writeProfilePatch(profileDir, patch);
    const store = readPresetStore(profileDir); let presetsChanged = false;
    for (const preset of store.presets) {
      const enabledIds = preset.enabledIds.filter(entryId => !ids.has(entryId));
      if (enabledIds.length !== preset.enabledIds.length) { preset.enabledIds = enabledIds; presetsChanged = true; }
    }
    if (presetsChanged) writePresetStore(profileDir, store);
    delete profilePackage.dependencies[packageName];
    writeProfilePackage(profileDir, profilePackage);
    const lockChanged = removeProfileLockDependency(profileDir, packageName);
    const filesRemoved = removeInstalledPackage(profileDir, packageName);
    return { id, packageName, removedPluginIds: [...ids], patchChanged, presetsChanged, lockChanged, filesRemoved };
  }
  listPresets() {
    const selectable = new Set(this.manageable().map(entry => entry.id));
    return readPresetStore(resolveProfileDir(this.ctx)).presets.map(preset => ({ ...preset, enabledIds: this.normalizeEnabledIds(preset.enabledIds, selectable) }));
  }
  createPreset(name, base) {
    const profileDir = resolveProfileDir(this.ctx); const store = readPresetStore(profileDir);
    if (store.presets.length >= 64) throw new Error("A maximum of 64 plugin combinations may be stored.");
    const normalizedName = normalizePresetName(name);
    if (store.presets.some(preset => preset.name.localeCompare(normalizedName, undefined, { sensitivity: "accent" }) === 0)) throw new Error("A plugin combination with this name already exists.");
    if (base !== "empty" && base !== "current") throw new Error("Preset base must be 'empty' or 'current'.");
    const enabledIds = this.normalizeEnabledIds(base === "current" ? this.manageable().filter(entry => !entry.configuredDisabled).map(entry => entry.id) : []);
    const preset = { id: `preset-${randomUUID()}`, name: normalizedName, enabledIds };
    store.presets.push(preset); writePresetStore(profileDir, store); return preset;
  }
  updatePreset(id, input) {
    const profileDir = resolveProfileDir(this.ctx); const store = readPresetStore(profileDir); const index = store.presets.findIndex(preset => preset.id === id); if (index < 0) throw new Error("Plugin combination not found.");
    const current = store.presets[index]; const name = input.name === undefined ? current.name : normalizePresetName(input.name);
    if (store.presets.some((preset, candidate) => candidate !== index && preset.name.localeCompare(name, undefined, { sensitivity: "accent" }) === 0)) throw new Error("A plugin combination with this name already exists.");
    const selectable = new Set(this.manageable().map(entry => entry.id)); let enabledIds = current.enabledIds;
    if (input.enabledIds !== undefined) {
      if (!Array.isArray(input.enabledIds) || input.enabledIds.some(value => typeof value !== "string")) throw new Error("enabledIds must be a string array.");
      enabledIds = this.normalizeEnabledIds(input.enabledIds, selectable);
    }
    const preset = { id: current.id, name, enabledIds }; store.presets[index] = preset; writePresetStore(profileDir, store); return preset;
  }
  deletePreset(id) {
    const profileDir = resolveProfileDir(this.ctx); const store = readPresetStore(profileDir); const index = store.presets.findIndex(preset => preset.id === id);
    if (index < 0) throw new Error("Plugin combination not found.");
    const [preset] = store.presets.splice(index, 1); writePresetStore(profileDir, store); return preset;
  }
  applyPreset(id) {
    const profileDir = resolveProfileDir(this.ctx); const preset = readPresetStore(profileDir).presets.find(item => item.id === id);
    if (!preset) throw new Error("Plugin combination not found.");
    const enabled = new Set(this.normalizeEnabledIds(preset.enabledIds)); let content = readProfilePatch(profileDir); let changed = false;
    for (const entry of this.manageable()) {
      const update = setEntryDisabled(content, entry.id, !enabled.has(entry.id), true, enabled.has(entry.id));
      content = update.content; changed ||= update.changed;
    }
    if (changed) writeProfilePatch(profileDir, content);
    return { preset: { ...preset, enabledIds: [...enabled] }, changed };
  }
  snapshot() {
    return {
      plugins: this.list(), presets: this.listPresets(),
      message: "插件状态由 DSH 热插拔处理；插件管理器会在每一套搭配中保持启用。",
    };
  }
}
PluginToggleService.key = Symbol.for("dsh.plugin-toggle");

function pluginToggle(ctx) {
  const service = new PluginToggleService(ctx);
  ctx.inject(["webServer"], webCtx => webCtx.effect(() => webCtx.webServer.register({
    kind: "prefix",
    path: API_PATH,
    handler: async (req, res) => {
      try {
        const pathname = new URL(req.url || "/", "http://dsh.local").pathname;
        if (req.method === "GET" && pathname === API_PATH) return void json(res, 200, service.snapshot());
        if (req.method !== "POST" && req.method !== "PUT" && req.method !== "DELETE") {
          res.writeHead(405, { Allow: "GET, POST, PUT, DELETE" }); res.end(); return;
        }
        assertSameOrigin(req);
        if (req.method === "POST" && pathname === `${API_PATH}/presets`) {
          const body = await readJson(req);
          return void json(res, 201, { preset: service.createPreset(body.name, body.base) });
        }
        const presetMatch = pathname.match(/^\/api\/dsh-plugin-toggle\/plugins\/presets\/([^/]+)(?:\/(apply))?$/);
        if (presetMatch) {
          const id = decodeURIComponent(presetMatch[1]);
          if (!id || id.length > 512) throw new Error("Invalid plugin combination id.");
          if (req.method === "POST" && presetMatch[2] === "apply") return void json(res, 200, service.applyPreset(id));
          if (req.method === "PUT" && !presetMatch[2]) return void json(res, 200, { preset: service.updatePreset(id, await readJson(req)) });
          if (req.method === "DELETE" && !presetMatch[2]) return void json(res, 200, { preset: service.deletePreset(id) });
        }
        const uninstallMatch = pathname.match(/^\/api\/dsh-plugin-toggle\/plugins\/([^/]+)\/uninstall$/);
        if (req.method === "DELETE" && uninstallMatch) {
          const id = decodeURIComponent(uninstallMatch[1]);
          if (!id || id.length > 512) throw new Error("Invalid loader entry id.");
          return void json(res, 200, { removed: service.uninstall(id) });
        }
        const match = pathname.match(/^\/api\/dsh-plugin-toggle\/plugins\/([^/]+)\/(enable|disable|toggle)$/);
        if (req.method === "POST" && match) {
          const id = decodeURIComponent(match[1]);
          if (!id || id.length > 512) throw new Error("Invalid loader entry id.");
          const result = match[2] === "enable" ? service.enable(id) : match[2] === "disable" ? service.disable(id) : service.toggle(id);
          return void json(res, 200, { plugin: result });
        }
        return void json(res, 404, { error: "Unknown plugin manager endpoint." });
      } catch (error) {
        json(res, /not found/i.test(String(error?.message)) ? 404 : 400, { error: error instanceof Error ? error.message : String(error) });
      }
    },
  }), "plugin-toggle: visual manager API"));
  return service;
}

export default pluginToggle;
export { API_PATH, PRESET_FILE, listPatchEntries, removeEntry, setEntryDisabled, validatePresetStore };





