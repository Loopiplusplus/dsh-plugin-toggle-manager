/* Browser bundle for the DSH Settings → Plugins visual plugin manager. */
window.__ModuleLoader__.load({ id: "dsh-plugin-toggle-manager", factory: (require) => {
  var module = { exports: {} };
  var exports = module.exports;
  const React = require("react");
  const { createElement: h, useEffect, useMemo, useRef, useState } = React;
  const API = "/api/dsh-plugin-toggle/plugins";
  const STYLE_ID = "dsh-plugin-toggle-manager-style";

  function ensureStyle() {
    if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.dataset.plugin = "dsh-plugin-toggle-manager";
    style.textContent = `
      .dpt-manager{--dpt-border:color-mix(in srgb,var(--dsh-border,#d7dce5) 86%,transparent);--dpt-surface:color-mix(in srgb,var(--dsh-bg,#fff) 94%,var(--dsh-primary,#4f7cff) 6%);--dpt-soft:color-mix(in srgb,var(--dsh-bg,#fff) 88%,var(--dsh-primary,#4f7cff) 12%);max-width:1040px;margin:0 auto;padding:8px 0 40px;color:var(--dsh-fg,#172033)}
      .dpt-hero{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:22px;align-items:center;margin:0 0 16px;padding:22px 24px;border:1px solid var(--dpt-border);border-radius:16px;background:linear-gradient(125deg,color-mix(in srgb,var(--dsh-primary,#4f7cff) 14%,var(--dsh-bg,#fff)),color-mix(in srgb,var(--dsh-bg,#fff) 96%,transparent) 60%);box-shadow:0 10px 30px color-mix(in srgb,var(--dsh-fg,#172033) 6%,transparent)}
      .dpt-eyebrow,.dpt-kicker{display:block;margin:0 0 6px;color:var(--dsh-primary,#4f7cff);font-size:11px;font-weight:750;letter-spacing:.08em;line-height:1.2;text-transform:uppercase}.dpt-title{margin:0;font-size:22px;font-weight:760;letter-spacing:-.025em}.dpt-note{max-width:650px;margin:8px 0 0;color:var(--dsh-fg-muted,#667085);font-size:13px;line-height:1.6}
      .dpt-stat-grid{display:grid;grid-template-columns:repeat(3,minmax(108px,1fr));gap:8px}.dpt-stat{min-width:100px;padding:10px 12px;border:1px solid color-mix(in srgb,var(--dsh-primary,#4f7cff) 18%,var(--dpt-border));border-radius:11px;background:color-mix(in srgb,var(--dsh-bg,#fff) 72%,transparent);text-align:left}.dpt-stat strong{display:block;color:var(--dsh-fg,#172033);font-size:19px;line-height:1.05;font-variant-numeric:tabular-nums}.dpt-stat span{display:block;margin-top:5px;color:var(--dsh-fg-muted,#667085);font-size:11px;white-space:nowrap}
      .dpt-panel{margin:0 0 14px;padding:18px;border:1px solid var(--dpt-border);border-radius:14px;background:var(--dpt-surface);box-shadow:0 3px 12px color-mix(in srgb,var(--dsh-fg,#172033) 3%,transparent)}.dpt-presets{position:relative;z-index:20}.dpt-panel-head,.dpt-list-head{display:flex;gap:16px;align-items:flex-start;justify-content:space-between}.dpt-section-title{margin:0;color:var(--dsh-fg,#172033);font-size:15px;font-weight:720;letter-spacing:-.01em}.dpt-hint{max-width:690px;margin:5px 0 0;color:var(--dsh-fg-muted,#667085);font-size:12px;line-height:1.55}
      .dpt-preset-row{display:grid;gap:10px;margin-top:15px;padding-top:14px;border-top:1px solid color-mix(in srgb,var(--dsh-border,#d6dbe6) 72%,transparent)}.dpt-preset-picker,.dpt-preset-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.dpt-preset-picker{position:relative}.dpt-delete-popover{position:absolute;z-index:12;top:calc(100% + 3px);right:0;width:min(360px,100%);padding:13px 14px;border:1px solid color-mix(in srgb,#dc2626 30%,var(--dpt-border));border-radius:12px;background:color-mix(in srgb,var(--dsh-bg,#fff) 94%,#dc2626 6%);box-shadow:0 12px 28px color-mix(in srgb,#101828 17%,transparent);color:var(--dsh-fg,#172033)}.dpt-delete-popover-title{display:block;color:#a61b16;font-size:13px;font-weight:740}.dpt-delete-popover-copy{margin:5px 0 11px;color:var(--dsh-fg-muted,#667085);font-size:12px;line-height:1.5}.dpt-delete-popover-actions{display:flex;gap:8px;justify-content:flex-end}.dpt-delete-popover-actions .dpt-button{min-width:76px}.dpt-select{min-width:220px;flex:1 1 240px;border:1px solid var(--dpt-border);border-radius:9px;background:var(--dsh-bg,#fff);color:inherit;padding:9px 10px;font:inherit;outline:none}.dpt-select:focus{border-color:var(--dsh-primary,#4f7cff);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsh-primary,#4f7cff) 18%,transparent)}
      .dpt-button,.dpt-action{border:1px solid var(--dpt-border);border-radius:9px;padding:8px 11px;background:color-mix(in srgb,var(--dsh-bg,#fff) 88%,transparent);color:var(--dsh-fg,#172033);font:inherit;font-size:13px;font-weight:620;line-height:1.25;cursor:pointer;transition:border-color .16s ease,background .16s ease,box-shadow .16s ease,transform .16s ease}.dpt-button:hover:not(:disabled),.dpt-action:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsh-primary,#4f7cff) 48%,var(--dpt-border));background:var(--dpt-soft);transform:translateY(-1px)}.dpt-button:focus-visible,.dpt-action:focus-visible{outline:0;box-shadow:0 0 0 3px color-mix(in srgb,var(--dsh-primary,#4f7cff) 24%,transparent)}.dpt-button[data-primary="true"],.dpt-action[data-active="true"]{border-color:var(--dsh-primary,#4f7cff);background:var(--dsh-primary,#4f7cff);color:#fff;box-shadow:0 3px 8px color-mix(in srgb,var(--dsh-primary,#4f7cff) 28%,transparent)}.dpt-button[data-danger="true"]{border-color:color-mix(in srgb,#dc2626 35%,var(--dpt-border));color:#b42318}.dpt-button[data-danger="true"]:hover:not(:disabled){background:color-mix(in srgb,#dc2626 8%,var(--dsh-bg,#fff))}.dpt-button:disabled,.dpt-action:disabled{opacity:.52;cursor:wait;transform:none}
            .dpt-plugin-panel{padding:0;overflow:hidden}.dpt-list-head{padding:17px 18px 12px}.dpt-list-title{margin:0;color:var(--dsh-fg,#172033);font-size:15px;font-weight:720}.dpt-summary{margin:0;color:var(--dsh-fg-muted,#667085);font-size:12px;line-height:1.5;text-align:right}.dpt-toolbar{display:flex;gap:8px;align-items:center;padding:0 18px 14px;border-bottom:1px solid color-mix(in srgb,var(--dsh-border,#d6dbe6) 72%,transparent)}.dpt-search-wrap{display:flex;flex:1;align-items:center;gap:8px;min-width:0;border:1px solid var(--dpt-border);border-radius:9px;background:color-mix(in srgb,var(--dsh-bg,#fff) 90%,transparent);padding:0 10px}.dpt-search-wrap:focus-within{border-color:var(--dsh-primary,#4f7cff);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsh-primary,#4f7cff) 17%,transparent)}.dpt-search-glyph{color:var(--dsh-fg-muted,#667085);font-size:17px;line-height:1}.dpt-search{width:100%;min-width:0;border:0;outline:0;background:transparent;color:inherit;padding:10px 0;font:inherit;font-size:13px}.dpt-search::placeholder{color:color-mix(in srgb,var(--dsh-fg-muted,#667085) 78%,transparent)}
      .dpt-list{display:grid;gap:9px;margin:0;padding:12px 18px 18px;list-style:none}.dpt-card{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:14px;align-items:center;border:1px solid var(--dpt-border);border-radius:11px;padding:13px 13px 13px 14px;background:color-mix(in srgb,var(--dsh-bg,#fff) 91%,transparent);transition:border-color .16s ease,box-shadow .16s ease,transform .16s ease}.dpt-card:hover{border-color:color-mix(in srgb,var(--dsh-primary,#4f7cff) 31%,var(--dpt-border));box-shadow:0 5px 15px color-mix(in srgb,var(--dsh-fg,#172033) 5%,transparent);transform:translateY(-1px)}.dpt-card[data-disabled="true"]{opacity:.7;background:color-mix(in srgb,var(--dsh-bg,#fff) 84%,var(--dsh-fg-muted,#667085) 16%)}.dpt-name{display:block;color:var(--dsh-fg,#172033);font-size:13px;font-weight:680;line-height:1.35;overflow-wrap:anywhere}.dpt-id{display:block;margin-top:4px;color:var(--dsh-fg-muted,#667085);font:11px ui-monospace,SFMono-Regular,Consolas,monospace;line-height:1.4;overflow-wrap:anywhere}.dpt-meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}.dpt-tag{border-radius:999px;padding:3px 7px;background:color-mix(in srgb,var(--dsh-fg-muted,#667085) 11%,transparent);color:var(--dsh-fg-muted,#667085);font-size:11px;line-height:1.25}.dpt-tag[data-status="on"]{background:color-mix(in srgb,#16a34a 14%,transparent);color:#157c39}.dpt-tag[data-status="off"]{background:color-mix(in srgb,#dc2626 13%,transparent);color:#b42318}.dpt-tag[data-status="warn"]{background:color-mix(in srgb,#d99000 16%,transparent);color:#9a6700}.dpt-card-actions{display:flex;gap:7px;align-items:center;justify-content:flex-end;flex-wrap:wrap}.dpt-action{min-width:76px;align-self:center}.dpt-action[data-danger="true"]{border-color:color-mix(in srgb,#dc2626 35%,var(--dpt-border));color:#b42318}.dpt-action[data-danger="true"]:hover:not(:disabled){background:color-mix(in srgb,#dc2626 8%,var(--dsh-bg,#fff))}.dpt-uninstall-confirm{grid-column:1 / -1;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;margin-top:1px;padding:12px 13px;border:1px solid color-mix(in srgb,#dc2626 35%,var(--dpt-border));border-radius:10px;background:color-mix(in srgb,var(--dsh-bg,#fff) 92%,#dc2626 8%)}.dpt-uninstall-title{display:block;color:#a61b16;font-size:13px;font-weight:740}.dpt-uninstall-copy{margin:4px 0 0;color:var(--dsh-fg-muted,#667085);font-size:12px;line-height:1.52}.dpt-uninstall-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}.dpt-uninstall-actions .dpt-button{min-width:76px}.dpt-error{margin:0 0 14px;padding:13px 15px;border:1px solid color-mix(in srgb,#dc2626 37%,var(--dpt-border));border-radius:12px;background:color-mix(in srgb,#dc2626 8%,var(--dsh-bg,#fff));color:#b42318;font-size:13px;line-height:1.5;white-space:pre-wrap}.dpt-empty{margin:0;padding:34px 20px;text-align:center;color:var(--dsh-fg-muted,#667085)}
      .dpt-toast{position:fixed;z-index:1001;top:18px;right:18px;display:flex;gap:12px;align-items:flex-start;max-width:min(420px,calc(100vw - 36px));padding:11px 11px 11px 14px;border:1px solid color-mix(in srgb,#dc2626 38%,var(--dpt-border));border-radius:12px;background:color-mix(in srgb,var(--dsh-bg,#fff) 92%,#dc2626 8%);color:#a61b16;box-shadow:0 12px 30px color-mix(in srgb,#101828 18%,transparent);font-size:13px;line-height:1.45;animation:dpt-toast-in .18s ease-out}.dpt-toast-message{padding-top:1px}.dpt-toast-close{display:grid;flex:0 0 auto;place-items:center;width:24px;height:24px;margin:-2px -2px -2px 0;border:0;border-radius:7px;background:transparent;color:inherit;font:20px/1 Arial,sans-serif;cursor:pointer}.dpt-toast-close:hover{background:color-mix(in srgb,#dc2626 12%,transparent)}.dpt-toast-close:focus-visible{outline:0;box-shadow:0 0 0 3px color-mix(in srgb,#dc2626 20%,transparent)}
      .dpt-modal-backdrop{position:fixed;z-index:1000;inset:0;display:grid;place-items:center;padding:20px;background:color-mix(in srgb,#101828 42%,transparent);animation:dpt-fade-in .16s ease-out}.dpt-modal{width:min(100%,460px);border:1px solid color-mix(in srgb,var(--dsh-primary,#4f7cff) 20%,var(--dpt-border));border-radius:16px;background:var(--dsh-bg,#fff);color:var(--dsh-fg,#172033);box-shadow:0 24px 64px color-mix(in srgb,#101828 34%,transparent);animation:dpt-modal-in .18s cubic-bezier(.2,.85,.35,1.12)}.dpt-modal-head{display:flex;gap:12px;align-items:flex-start;padding:19px 20px 13px}.dpt-modal-icon{display:grid;flex:0 0 auto;place-items:center;width:32px;height:32px;border-radius:10px;background:color-mix(in srgb,var(--dsh-primary,#4f7cff) 13%,transparent);color:var(--dsh-primary,#4f7cff);font-weight:800}.dpt-modal[data-tone="danger"] .dpt-modal-icon{background:color-mix(in srgb,#dc2626 12%,transparent);color:#c81e1e}.dpt-modal-title{margin:0;color:var(--dsh-fg,#172033);font-size:16px;font-weight:740;letter-spacing:-.015em}.dpt-modal-copy{margin:5px 0 0;color:var(--dsh-fg-muted,#667085);font-size:13px;line-height:1.55}.dpt-modal-body{padding:2px 20px 18px}.dpt-modal-input{box-sizing:border-box;width:100%;border:1px solid var(--dpt-border);border-radius:10px;background:color-mix(in srgb,var(--dsh-bg,#fff) 90%,transparent);color:inherit;padding:10px 11px;font:inherit;font-size:13px;outline:0}.dpt-modal-input:focus{border-color:var(--dsh-primary,#4f7cff);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsh-primary,#4f7cff) 19%,transparent)}.dpt-modal-error{margin:8px 0 0;color:#b42318;font-size:12px}.dpt-modal-actions{display:flex;gap:8px;justify-content:flex-end;padding:13px 20px 19px;border-top:1px solid color-mix(in srgb,var(--dsh-border,#d6dbe6) 72%,transparent)}.dpt-modal-actions .dpt-button{min-width:84px}.dpt-button[data-danger-fill="true"]{border-color:#dc2626;background:#dc2626;color:#fff;box-shadow:0 3px 8px color-mix(in srgb,#dc2626 25%,transparent)}@keyframes dpt-fade-in{from{opacity:0}to{opacity:1}}@keyframes dpt-modal-in{from{opacity:0;transform:translateY(7px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}@keyframes dpt-toast-in{from{opacity:0;transform:translateY(-7px)}to{opacity:1;transform:translateY(0)}}@media(prefers-reduced-motion:reduce){.dpt-modal-backdrop,.dpt-modal,.dpt-toast{animation:none}}      @media(max-width:720px){.dpt-hero{grid-template-columns:1fr;padding:18px}.dpt-stat-grid{max-width:350px}.dpt-panel-head,.dpt-list-head{display:block}.dpt-list-head{padding-bottom:10px}.dpt-summary{margin-top:5px;text-align:left}}@media(max-width:560px){.dpt-manager{padding-bottom:28px}.dpt-delete-popover{left:0;right:auto;width:calc(100vw - 56px)}.dpt-title{font-size:20px}.dpt-stat-grid{grid-template-columns:1fr 1fr}.dpt-panel{padding:14px}.dpt-preset-row{display:grid;grid-template-columns:1fr}.dpt-preset-row .dpt-button,.dpt-select{width:100%;min-width:0}.dpt-toolbar{padding:0 14px 12px}.dpt-list-head{padding:14px 14px 10px}.dpt-list{padding:10px 14px 14px}.dpt-card{grid-template-columns:1fr}.dpt-card-actions{justify-content:stretch}.dpt-card-actions .dpt-action{width:100%}.dpt-uninstall-confirm{grid-template-columns:1fr}.dpt-uninstall-actions{justify-content:stretch}.dpt-uninstall-actions .dpt-button{flex:1}}
    `;
    document.head.appendChild(style);
  }
  async function request(path, options) {
    const response = await fetch(path, { credentials: "same-origin", cache: "no-store", ...options });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
    return data;
  }

  function PluginManagerTab() {
    ensureStyle();
    const [state, setState] = useState({ status: "loading", plugins: [], presets: [], error: "" });
    const [query, setQuery] = useState("");
    const [busy, setBusy] = useState("");
    const [revision, setRevision] = useState(0);
    const [selectedPresetId, setSelectedPresetId] = useState("");
    const [editingPresetId, setEditingPresetId] = useState("");
    const [draftEnabled, setDraftEnabled] = useState([]);
    const [dialog, setDialog] = useState(null);
    const [deleteConfirmPresetId, setDeleteConfirmPresetId] = useState("");
    const [uninstallConfirmPluginId, setUninstallConfirmPluginId] = useState("");
    const [toast, setToast] = useState(null);
    const scrollSnapshotRef = useRef(null);

    const captureScrollPosition = () => {
      if (typeof document === "undefined") return;
      const candidates = [document.scrollingElement, ...document.querySelectorAll("*")];
      const entries = [];
      const seen = new Set();
      for (const element of candidates) {
        if (!element || seen.has(element)) continue;
        seen.add(element);
        if (element.scrollTop || element.scrollLeft || element.scrollHeight > element.clientHeight || element.scrollWidth > element.clientWidth) entries.push([element, element.scrollTop, element.scrollLeft]);
      }
      scrollSnapshotRef.current = { windowX: window.scrollX, windowY: window.scrollY, entries };
    };
    const restoreScrollPosition = (complete = false) => {
      const snapshot = scrollSnapshotRef.current;
      if (!snapshot) return;
      window.scrollTo(snapshot.windowX, snapshot.windowY);
      for (const [element, top, left] of snapshot.entries) { element.scrollTop = top; element.scrollLeft = left; }
      if (complete) scrollSnapshotRef.current = null;
    };
    const scheduleScrollRestore = (complete = false) => {
      if (!scrollSnapshotRef.current) return;
      const restore = () => restoreScrollPosition(false);
      window.requestAnimationFrame(() => { restore(); window.requestAnimationFrame(restore); });
      window.setTimeout(restore, 90);
      if (complete) window.setTimeout(() => restoreScrollPosition(true), 260);
    };
    const messageForError = error => {
      const message = error instanceof Error ? error.message : String(error);
      if (/plugin combination with this name already exists/i.test(message)) return "已有同名的插件搭配，请换一个名称。";
      if (/maximum of 64 plugin combinations/i.test(message)) return "最多只能保存 64 套插件搭配。";
      if (/plugin combination not found/i.test(message)) return "找不到这套插件搭配，请刷新后重试。";
      if (/preset name must be/i.test(message)) return "搭配名称不能为空，且不能超过 64 个字符。";
      if (/cannot be deleted here/i.test(message)) return "此项不是独立安装的非官方插件，不能在这里删除。";
      if (/always kept enabled|DSH Web core component|DSH Harness core component/i.test(message)) return "系统组件和插件管理器会被保留，不能删除。";
      return message;
    };
    const report = error => setToast({ id: Date.now(), message: messageForError(error) });

    useEffect(() => {
      let alive = true;
      setState(current => ({ ...current, status: "loading", error: "" }));
      request(API).then(data => {
        if (!alive) return;
        const presets = Array.isArray(data.presets) ? data.presets : [];
        setState({ status: "ready", plugins: Array.isArray(data.plugins) ? data.plugins : [], presets, error: "" });
        setSelectedPresetId(current => presets.some(preset => preset.id === current) ? current : (presets[0]?.id || ""));
        scheduleScrollRestore(true);
      }, error => { if (alive) { setState(current => ({ ...current, status: "error", error: "" })); report(error); scheduleScrollRestore(true); } });
      return () => { alive = false; };
    }, [revision]);

    useEffect(() => {
      if (!dialog) return undefined;
      const onKeyDown = event => { if (event.key === "Escape") { setDialog(null); scheduleScrollRestore(false); } };
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }, [dialog]);
    useEffect(() => {
      if (!toast) return undefined;
      const timer = window.setTimeout(() => setToast(null), 2600);
      return () => window.clearTimeout(timer);
    }, [toast]);
    const selectedPreset = state.presets.find(preset => preset.id === selectedPresetId) || null;
    const editing = !!selectedPreset && editingPresetId === selectedPreset.id;
    const draftSet = useMemo(() => new Set(draftEnabled), [draftEnabled]);
    const visible = useMemo(() => {
      const normalized = query.trim().toLocaleLowerCase();
      return state.plugins.filter(plugin => !normalized || [plugin.id, plugin.name || ""].some(value => String(value).toLocaleLowerCase().includes(normalized)));
    }, [state.plugins, query]);
    const refresh = () => setRevision(value => value + 1);
    const startEditing = preset => { setEditingPresetId(preset.id); setDraftEnabled(Array.isArray(preset.enabledIds) ? preset.enabledIds : []); };
    const stopEditing = () => { setEditingPresetId(""); setDraftEnabled([]); };

    function openUninstallConfirm(plugin) {
      if (!plugin.removablePackage || editing) return;
      setUninstallConfirmPluginId(current => current === plugin.id ? "" : plugin.id);
    }
    async function uninstallPlugin(plugin) {
      if (!plugin.removablePackage || editing) return;
      captureScrollPosition();
      setBusy(`uninstall:${plugin.id}`);
      try {
        await request(`${API}/${encodeURIComponent(plugin.id)}/uninstall`, { method: "DELETE" });
        setUninstallConfirmPluginId("");
        setToast({ id: Date.now(), message: `已删除插件包 ${plugin.removablePackage}，并清理相关配置和搭配记录。` });
        refresh();
      } catch (error) { report(error); scheduleScrollRestore(true); }
      finally { setBusy(""); }
    }
    async function changePlugin(plugin) {
      if (editing) {
        if (plugin.protected || plugin.group || plugin.required) return;
        setDraftEnabled(current => current.includes(plugin.id) ? current.filter(id => id !== plugin.id) : [...current, plugin.id]);
        return;
      }
      setBusy(plugin.id);
      try { await request(`${API}/${encodeURIComponent(plugin.id)}/${plugin.configuredDisabled ? "enable" : "disable"}`, { method: "POST" }); refresh(); }
      catch (error) { report(error); scheduleScrollRestore(true); }
      finally { setBusy(""); }
    }
    function openPresetDialog(base) {
      captureScrollPosition();
      setDialog({ type: "preset", base, title: base === "current" ? "保存当前插件搭配" : "从原始配置新建搭配", message: base === "current" ? "将当前插件状态作为新搭配的初始内容。" : "以 DSH 原始默认配置为基础：官方组件与插件管理器会保留，不预先加入其他非官方插件。", confirmLabel: "创建搭配", value: base === "current" ? "当前搭配" : "新搭配", error: "" });
    }
    async function createPreset(base, name) {
      if (!String(name || "").trim()) return;
      setBusy("preset-create");
      try {
        const data = await request(`${API}/presets`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, base }) });
        if (data.preset) { setSelectedPresetId(data.preset.id); startEditing(data.preset); }
        refresh();
      } catch (error) { report(error); scheduleScrollRestore(true); }
      finally { setBusy(""); }
    }
    async function savePreset(andApply) {
      if (!selectedPreset || !editing) return;
      captureScrollPosition();
      setBusy("preset-save");
      try {
        await request(`${API}/presets/${encodeURIComponent(selectedPreset.id)}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabledIds: draftEnabled }) });
        stopEditing();
        if (andApply) await request(`${API}/presets/${encodeURIComponent(selectedPreset.id)}/apply`, { method: "POST" });
        refresh();
      } catch (error) { report(error); scheduleScrollRestore(true); }
      finally { setBusy(""); }
    }
    async function applyPreset() {
      if (!selectedPreset) return;
      captureScrollPosition();
      setBusy("preset-apply");
      try { await request(`${API}/presets/${encodeURIComponent(selectedPreset.id)}/apply`, { method: "POST" }); refresh(); }
      catch (error) { report(error); scheduleScrollRestore(true); }
      finally { setBusy(""); }
    }
    function openDeleteDialog() {
      if (!selectedPreset) return;
      setDeleteConfirmPresetId(current => current === selectedPreset.id ? "" : selectedPreset.id);
    }
    async function deletePreset() {
      if (!selectedPreset) return;
      setBusy("preset-delete");
      try { await request(`${API}/presets/${encodeURIComponent(selectedPreset.id)}`, { method: "DELETE" }); stopEditing(); setDeleteConfirmPresetId(""); setSelectedPresetId(""); refresh(); }
      catch (error) { report(error); scheduleScrollRestore(true); }
      finally { setBusy(""); }
    }

    async function confirmDialog() {
      const current = dialog;
      if (!current) return;
      if (current.type === "preset" && !String(current.value || "").trim()) {
        setDialog({ ...current, error: "请输入搭配名称。" });
        return;
      }
      setDialog(null);
      scheduleScrollRestore(false);
      if (current.type === "preset") await createPreset(current.base, current.value);
    }
    const nonOfficialPlugins = state.plugins.filter(plugin => !plugin.group && !plugin.required);
    const manageable = nonOfficialPlugins.filter(plugin => !plugin.protected);
    const enabledManageable = manageable.filter(plugin => !plugin.configuredDisabled).length;
    const enabled = state.plugins.filter(plugin => !plugin.configuredDisabled).length;
    const list = state.status === "loading" && state.plugins.length === 0 ? h("p", { className: "dpt-empty" }, "正在读取插件列表…") : visible.length === 0 ? h("p", { className: "dpt-empty" }, query ? "没有匹配的插件。" : "未发现可管理的插件。") : h("ul", { className: "dpt-list" }, visible.map(plugin => {
      const locked = plugin.protected || plugin.group || plugin.required;
      const isBusy = busy === plugin.id;
      const uninstalling = busy === `uninstall:${plugin.id}`;
      const canUninstall = !editing && !!plugin.removablePackage;
      const inDraft = editing && draftSet.has(plugin.id);
      const status = editing && !locked ? (inDraft ? "组合中" : "不在组合") : (plugin.configuredDisabled ? "下次启动：已停用" : "下次启动：已启用");
      const lockReason = plugin.protected ? "管理器始终启用" : plugin.required ? "DSH Web 核心组件始终启用" : plugin.group ? "插件组仅供查看" : "";
      const actionText = editing && !locked ? (inDraft ? "移出组合" : "加入组合") : (plugin.configuredDisabled ? "启用" : "停用");
      return h("li", { className: "dpt-card", key: plugin.id, "data-disabled": String(!editing && plugin.configuredDisabled) },
        h("div", null,
          h("span", { className: "dpt-name" }, plugin.name || plugin.id),
          h("code", { className: "dpt-id" }, plugin.id),
          h("div", { className: "dpt-meta" },
            h("span", { className: "dpt-tag", "data-status": editing && !locked ? (inDraft ? "on" : "off") : (plugin.configuredDisabled ? "off" : "on") }, status),
            !editing && plugin.disabled !== plugin.configuredDisabled ? h("span", { className: "dpt-tag", "data-status": "warn" }, `当前运行：${plugin.disabled ? "停用" : "启用"}`) : null,
            lockReason ? h("span", { className: "dpt-tag" }, lockReason) : null,
          ),
        ),
        h("div", { className: "dpt-card-actions" },
          h("button", { type: "button", className: "dpt-action", "data-active": String(editing && !locked ? inDraft : !plugin.configuredDisabled), disabled: locked || isBusy || uninstalling, title: lockReason || (editing ? "只修改组合草稿；保存后才会写入组合" : "将状态写入当前 Web profile，由 DSH 热插拔处理"), onClick: () => { void changePlugin(plugin); } }, isBusy ? "保存中…" : actionText),
          canUninstall ? h("button", { type: "button", className: "dpt-action", "data-danger": "true", disabled: !!busy, title: `从 DSH Web 中彻底删除 ${plugin.removablePackage}`, onClick: () => openUninstallConfirm(plugin) }, uninstallConfirmPluginId === plugin.id ? "取消删除" : "删除插件") : null,
        ),
        uninstallConfirmPluginId === plugin.id ? h("div", { className: "dpt-uninstall-confirm", role: "alertdialog", "aria-label": "确认删除插件" },
          h("div", null,
            h("strong", { className: "dpt-uninstall-title" }, `彻底删除“${plugin.name || plugin.id}”？`),
            h("p", { className: "dpt-uninstall-copy" }, `将删除插件包 ${plugin.removablePackage}、对应启动配置，并从所有插件搭配中移除它。此操作不可撤销；系统组件与插件管理器不会受影响。`),
          ),
          h("div", { className: "dpt-uninstall-actions" },
            h("button", { type: "button", className: "dpt-button", disabled: !!busy, onClick: () => setUninstallConfirmPluginId("") }, "取消"),
            h("button", { type: "button", className: "dpt-button", "data-danger-fill": "true", disabled: !!busy, onClick: () => { void uninstallPlugin(plugin); } }, uninstalling ? "删除中…" : "确认删除"),
          ),
        ) : null,
      );
    }));

    const presetPanel = h("section", { className: "dpt-panel dpt-presets" },
      h("div", { className: "dpt-panel-head" },
        h("div", null, h("span", { className: "dpt-kicker" }, "Plugin sets"), h("h3", { className: "dpt-section-title" }, "插件搭配"), h("p", { className: "dpt-hint" }, editing ? `正在编辑“${selectedPreset.name}”：点击下方插件的“加入组合 / 移出组合”，然后保存。官方组件与插件管理器始终保留，不会被组合关闭。` : `保存多套常用插件方案。非官方插件共 ${nonOfficialPlugins.length} 个，其中 ${manageable.length} 个可由搭配控制；插件管理器固定保留。应用后由 DSH 热插拔生效。`)),
      ),
      h("div", { className: "dpt-preset-row" },
        h("div", { className: "dpt-preset-picker" },
          h("select", { className: "dpt-select", value: selectedPresetId, disabled: !!editing || !state.presets.length, onChange: event => { setSelectedPresetId(event.target.value); setDeleteConfirmPresetId(""); }, "aria-label": "选择插件搭配" }, state.presets.length ? state.presets.map(preset => h("option", { key: preset.id, value: preset.id }, `${preset.name}（${preset.enabledIds.length} 个可组合的非官方插件）`)) : h("option", { value: "" }, "尚未保存插件搭配")),
          selectedPreset && !editing && h("button", { type: "button", className: "dpt-button", "data-danger": "true", disabled: !!busy, onClick: openDeleteDialog }, deleteConfirmPresetId === selectedPreset.id ? "取消删除" : "删除此搭配"),
          selectedPreset && !editing && deleteConfirmPresetId === selectedPreset.id ? h("div", { className: "dpt-delete-popover", role: "dialog", "aria-label": "确认删除插件搭配" },
            h("strong", { className: "dpt-delete-popover-title" }, `删除“${selectedPreset.name}”？`),
            h("p", { className: "dpt-delete-popover-copy" }, "只会删除这套已保存的搭配，不会修改当前插件状态。"),
            h("div", { className: "dpt-delete-popover-actions" },
              h("button", { type: "button", className: "dpt-button", disabled: !!busy, onClick: () => setDeleteConfirmPresetId("") }, "取消"),
              h("button", { type: "button", className: "dpt-button", "data-danger-fill": "true", disabled: !!busy, onClick: () => { void deletePreset(); } }, busy === "preset-delete" ? "删除中…" : "确认删除"),
            ),
          ) : null,
        ),
        h("div", { className: "dpt-preset-actions" },
          !editing && h("button", { type: "button", className: "dpt-button", disabled: !!busy, onClick: () => openPresetDialog("current") }, "从当前新建"),
          !editing && h("button", { type: "button", className: "dpt-button", disabled: !!busy, onClick: () => openPresetDialog("empty") }, "从原始配置新建"),
          selectedPreset && !editing && h("button", { type: "button", className: "dpt-button", disabled: !!busy, onClick: () => startEditing(selectedPreset) }, "编辑组合"),
          selectedPreset && !editing && h("button", { type: "button", className: "dpt-button", "data-primary": "true", disabled: !!busy, onClick: () => { void applyPreset(); } }, busy === "preset-apply" ? "应用中…" : "应用到当前设置"),
          editing && h("button", { type: "button", className: "dpt-button", disabled: !!busy, onClick: stopEditing }, "取消编辑"),
          editing && h("button", { type: "button", className: "dpt-button", disabled: !!busy, onClick: () => { void savePreset(false); } }, busy === "preset-save" ? "保存中…" : "保存组合"),
          editing && h("button", { type: "button", className: "dpt-button", "data-primary": "true", disabled: !!busy, onClick: () => { void savePreset(true); } }, "保存并应用"),
        ),
      ),
    );
    return h("section", { className: "dpt-manager" },
      h("header", { className: "dpt-hero" },
        h("div", null, h("span", { className: "dpt-eyebrow" }, "DSH Web · Configuration"), h("h2", { className: "dpt-title" }, "插件管理"), h("p", { className: "dpt-note" }, "清晰区分全部插件、当前启用项和非官方插件；所有配置修改都会保留 .bak 恢复点。")),
        h("div", { className: "dpt-stat-grid", "aria-label": "插件配置摘要" }, h("div", { className: "dpt-stat" }, h("strong", null, state.plugins.length), h("span", null, "插件总数")), h("div", { className: "dpt-stat" }, h("strong", null, enabled), h("span", null, "当前已启用")), h("div", { className: "dpt-stat" }, h("strong", null, nonOfficialPlugins.length), h("span", null, "非官方插件总数"))),
      ),
      presetPanel,
      toast ? h("div", { className: "dpt-toast", role: "alert" }, h("span", { className: "dpt-toast-message" }, toast.message), h("button", { type: "button", className: "dpt-toast-close", "aria-label": "关闭提示", title: "关闭", onClick: () => setToast(null) }, "×")) : null,
      dialog ? h("div", { className: "dpt-modal-backdrop", role: "presentation", onMouseDown: event => { if (event.target === event.currentTarget) { setDialog(null); scheduleScrollRestore(false); } } },
        h("form", { className: "dpt-modal", "data-tone": dialog.tone || "primary", role: "dialog", "aria-modal": "true", "aria-labelledby": "dpt-modal-title", onSubmit: event => { event.preventDefault(); void confirmDialog(); } },
          h("div", { className: "dpt-modal-head" }, h("span", { className: "dpt-modal-icon", "aria-hidden": "true" }, "+"), h("div", null, h("h3", { id: "dpt-modal-title", className: "dpt-modal-title" }, dialog.title), h("p", { className: "dpt-modal-copy" }, dialog.message))),
          dialog.type === "preset" ? h("div", { className: "dpt-modal-body" }, h("input", { className: "dpt-modal-input", autoFocus: true, value: dialog.value, placeholder: "例如：壁纸 + 基础工具", onChange: event => setDialog(current => current && current.type === "preset" ? { ...current, value: event.target.value, error: "" } : current), "aria-label": "插件搭配名称" }), dialog.error ? h("p", { className: "dpt-modal-error", role: "alert" }, dialog.error) : null) : null,
          h("footer", { className: "dpt-modal-actions" }, h("button", { type: "button", className: "dpt-button", onClick: () => setDialog(null) }, "取消"), h("button", { type: "submit", className: "dpt-button", "data-primary": "true" }, dialog.confirmLabel)),
        ),
      ) : null,      h("section", { className: "dpt-panel dpt-plugin-panel" },
        h("div", { className: "dpt-list-head" }, h("div", null, h("span", { className: "dpt-kicker" }, editing ? "Preset editor" : "Plugin inventory"), h("h3", { className: "dpt-list-title" }, editing ? "编辑组合内容" : "插件列表")), h("p", { className: "dpt-summary" }, editing ? `组合草稿包含 ${draftEnabled.length} 个可组合的非官方插件；插件总数 ${state.plugins.length}，当前已启用 ${enabled} 个。` : `显示 ${visible.length} / ${state.plugins.length} 个条目；当前已启用 ${enabled} 个，非官方插件共 ${nonOfficialPlugins.length} 个（其中 ${enabledManageable} 个可组合插件已启用）。`)),
        h("div", { className: "dpt-toolbar" },
          h("label", { className: "dpt-search-wrap" }, h("span", { className: "dpt-search-glyph", "aria-hidden": "true" }, "⌕"), h("input", { className: "dpt-search", type: "search", value: query, placeholder: "按插件名称或 Loader ID 搜索", onChange: event => setQuery(event.target.value), "aria-label": "搜索插件" })),
          h("button", { className: "dpt-button", type: "button", disabled: state.status === "loading" || !!busy, onClick: refresh }, "刷新"),
        ),
        list,
      ),
    );
  }
  const inject = ["slots"];
  function apply(ctx) {
    ctx.slots.inject("settings.plugins.tab", () => ctx.slots.register({ name: "settings.plugins.tab", id: "manager", order: 20, label: () => "插件管理", inject: () => ({}) }, PluginManagerTab));
  }
  exports.inject = inject;
  exports.apply = apply;
  return module.exports;
} });








