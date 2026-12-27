const { app, BrowserWindow, Menu, shell, dialog, ipcMain, nativeTheme, clipboard, net, Notification } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');
const U = require('./updater');
const pkg = require('./package.json');
const REPO = pkg.updateRepo;
let win = null, checking = false;

if (!app.requestSingleInstanceLock()) { app.quit(); }
const argImage = argv => argv.slice(1).find(a => !a.startsWith('-') && (IMG_EXT.includes(path.extname(a).slice(1).toLowerCase()) || path.extname(a).toLowerCase() === '.stencil') && fs.existsSync(a));

/* ---------- Einstellungen ---------- */
const DEFAULTS = { autoOnLoad: true, theme: 'system', dpi: 300, paper: 'A4', color: '#000000', preset: 'fine', autoUpdate: true, hwAccel: true, widthCm: 10 };
const cfgFile = () => path.join(app.getPath('userData'), 'settings.json');
function loadCfg() { try { return Object.assign({}, DEFAULTS, JSON.parse(fs.readFileSync(cfgFile(), 'utf8'))); } catch (e) { return Object.assign({}, DEFAULTS); } }
function saveCfg(c) { try { fs.writeFileSync(cfgFile(), JSON.stringify(c)); } catch (e) {} }
function patchCfg(p) { const c = Object.assign(loadCfg(), p); saveCfg(c); return c; }
function publicCfg() { const c = loadCfg(); delete c.bounds; return c; }
function applyCfg() {
  const c = loadCfg();
  nativeTheme.themeSource = ['light', 'dark'].includes(c.theme) ? c.theme : 'system';
  if (win) win.setBackgroundColor(nativeTheme.shouldUseDarkColors ? '#18171c' : '#f3f2ef');
  buildMenu();
  if (win && !win.isDestroyed()) win.webContents.send('cfg:changed', publicCfg());
}
if (loadCfg().hwAccel === false) app.disableHardwareAcceleration();
if (process.platform === 'win32') app.setAppUserModelId('de.stencilstudio.app');
let hasImage = false;
const isProj = f => path.extname(f).toLowerCase() === '.stencil';
const IMG_EXT = ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif', 'avif', 'tif', 'tiff'];
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', bmp: 'image/bmp', gif: 'image/gif', avif: 'image/avif', tif: 'image/tiff', tiff: 'image/tiff' };
const send = c => { if (win && !win.isDestroyed()) win.webContents.send('cmd', c); };

async function sendProject(file) {
  try {
    const st = await fs.promises.stat(file);
    if (st.size > 400 * 1048576) throw new Error('Die Projektdatei ist zu groß.');
    const text = await fs.promises.readFile(file, 'utf8');
    if (win && !win.isDestroyed()) win.webContents.send('proj:load', { name: path.basename(file), text });
  } catch (e) { dialog.showMessageBox(win, { type: 'error', title: 'Stencil Studio', message: 'Das Projekt konnte nicht geöffnet werden.', detail: String(e.message || e) }); }
}
async function openProject() {
  const c = loadCfg();
  const r = await dialog.showOpenDialog(win, { title: 'Projekt öffnen', defaultPath: c.lastDir || app.getPath('documents'), properties: ['openFile'], filters: [{ name: 'Stencil-Projekt', extensions: ['stencil'] }] });
  if (r.canceled || !r.filePaths[0]) return;
  patchCfg({ lastDir: path.dirname(r.filePaths[0]) });
  sendProject(r.filePaths[0]);
}
async function sendImageFile(file) {
  try {
    if (isProj(file)) return sendProject(file);
    const ext = path.extname(file).slice(1).toLowerCase();
    if (!IMG_EXT.includes(ext)) return false;
    const buf = await fs.promises.readFile(file);
    if (buf.length > 120 * 1048576) throw new Error('Datei ist größer als 120 MB.');
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const img = { name: path.basename(file), type: MIME[ext], data: ab };
    if (win && !win.isDestroyed()) win.webContents.send('img:load', img);
    return img;
  } catch (e) { dialog.showMessageBox(win, { type: 'error', title: 'Stencil Studio', message: 'Das Bild konnte nicht geöffnet werden.', detail: String(e.message || e) }); return false; }
}
async function pickImage(multi) {
  const c = loadCfg();
  const r = await dialog.showOpenDialog(win, { title: 'Vorlage öffnen', defaultPath: c.lastDir || app.getPath('pictures'), properties: multi ? ['openFile', 'multiSelections'] : ['openFile'],
    filters: [{ name: 'Bilder', extensions: IMG_EXT }, { name: 'Alle Dateien', extensions: ['*'] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  patchCfg({ lastDir: path.dirname(r.filePaths[0]) });
  let last = null; for (const f of r.filePaths) last = await sendImageFile(f);
  return last;
}
ipcMain.handle('app:version', () => app.getVersion());
ipcMain.handle('cfg:get', () => publicCfg());
ipcMain.handle('cfg:set', (_e, p) => {
  const ok = {}; for (const k of Object.keys(DEFAULTS)) if (p && k in p && typeof p[k] === typeof DEFAULTS[k]) ok[k] = p[k];
  if (ok.theme && !['system', 'light', 'dark'].includes(ok.theme)) delete ok.theme;
  patchCfg(ok); applyCfg(); return publicCfg();
});
ipcMain.handle('cfg:reset', () => { const keep = loadCfg(); saveCfg(Object.assign({}, DEFAULTS, { lastDir: keep.lastDir, bounds: keep.bounds, lastCheck: keep.lastCheck })); applyCfg(); return publicCfg(); });
ipcMain.handle('img:open', async (_e, multi) => { const r = await pickImage(!!multi); return r ? { ok: true } : { ok: false }; });
ipcMain.handle('file:save', async (_e, name, data) => {
  const c = loadCfg();
  const safe = String(name || 'stencil').replace(/[\\/:*?"<>|]/g, '_').slice(0, 120);
  const ext = path.extname(safe).slice(1).toLowerCase();
  const r = await dialog.showSaveDialog(win, { title: 'Stencil speichern', defaultPath: path.join(c.lastDir || app.getPath('pictures'), safe),
    filters: [{ name: ext.toUpperCase() || 'Datei', extensions: [ext || '*'] }] });
  if (r.canceled || !r.filePath) return { ok: false, canceled: true };
  await fs.promises.writeFile(r.filePath, Buffer.from(data));
  patchCfg({ lastDir: path.dirname(r.filePath) });
  return { ok: true, path: r.filePath };
});

/* ---------- Schriftbibliothek: eigene und online geladene Schriften ---------- */
const fontsDir = () => path.join(app.getPath('userData'), 'fonts');
const fontIndexFile = () => path.join(fontsDir(), 'index.json');
const FONT_EXT = ['ttf', 'otf', 'woff', 'woff2'];
const FONT_ID = /^[a-z0-9][a-z0-9-]{0,79}$/;
function readFontIndex() { try { const a = JSON.parse(fs.readFileSync(fontIndexFile(), 'utf8')); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function writeFontIndex(a) { fs.mkdirSync(fontsDir(), { recursive: true }); fs.writeFileSync(fontIndexFile(), JSON.stringify(a)); }
const fontFile = (id, w, ext) => path.join(fontsDir(), id + '-' + w + '.' + ext);
function loadFontEntry(m) {
  const files = {};
  for (const w of m.w) { try { const b = fs.readFileSync(fontFile(m.id, w, m.ext)); files[w] = new Uint8Array(b.buffer, b.byteOffset, b.byteLength); } catch (e) {} }
  return Object.keys(files).length ? Object.assign({}, m, { files }) : null;
}
function saveFontEntry(meta, bufs) {
  if (!meta || !FONT_ID.test(meta.id) || !FONT_EXT.includes(meta.ext)) throw new Error('Ungültige Schrift.');
  const ws = Object.keys(bufs).map(Number).filter(w => w >= 100 && w <= 900);
  if (!ws.length) throw new Error('Keine Schriftdaten.');
  fs.mkdirSync(fontsDir(), { recursive: true });
  for (const w of ws) {
    const b = Buffer.from(bufs[w]);
    if (!b.length || b.length > 25 * 1048576) throw new Error('Schriftdatei ist leer oder größer als 25 MB.');
    fs.writeFileSync(fontFile(meta.id, w, meta.ext), b);
  }
  const m = { id: meta.id, family: String(meta.family || meta.id).slice(0, 80), cat: String(meta.cat || 'sans').slice(0, 20), src: meta.src === 'online' ? 'online' : 'own', lic: String(meta.lic || '').slice(0, 40), ext: meta.ext, w: ws };
  const idx = readFontIndex().filter(x => x.id !== m.id); idx.push(m); writeFontIndex(idx);
  return m;
}
ipcMain.handle('fonts:list', () => readFontIndex().map(loadFontEntry).filter(Boolean));
ipcMain.handle('fonts:save', (_e, meta, bufs) => { const m = saveFontEntry(meta, bufs || {}); return m; });
ipcMain.handle('fonts:remove', (_e, id) => {
  if (!FONT_ID.test(String(id))) return false;
  const idx = readFontIndex(), m = idx.find(x => x.id === id); if (!m) return false;
  for (const w of m.w) { try { fs.rmSync(fontFile(m.id, w, m.ext), { force: true }); } catch (e) {} }
  writeFontIndex(idx.filter(x => x.id !== id)); return true;
});
/* Nur diese Hosts: öffentlicher Fontsource-Katalog (Google-Fonts-Mirror) und dessen CDN */
const NET_OK = u => { try { const x = new URL(u); return x.protocol === 'https:' && (x.hostname === 'api.fontsource.org' || (x.hostname === 'cdn.jsdelivr.net' && x.pathname.startsWith('/fontsource/'))); } catch (e) { return false; } };
async function netGet(u, max) {
  if (!NET_OK(u)) throw new Error('Adresse nicht erlaubt.');
  const r = await net.fetch(u, { signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error('Server antwortet mit ' + r.status);
  const b = Buffer.from(await r.arrayBuffer());
  if (b.length > (max || 30 * 1048576)) throw new Error('Antwort zu groß.');
  return b;
}
const catFile = () => path.join(app.getPath('userData'), 'fontcatalog.json');
const CAT_MAP = { 'sans-serif': 'sans', serif: 'serif', display: 'display', handwriting: 'script', monospace: 'mono' };
ipcMain.handle('fonts:catalog', async (_e, force) => {
  try {
    const st = fs.statSync(catFile());
    if (!force && Date.now() - st.mtimeMs < 7 * 864e5) return { ok: true, list: JSON.parse(fs.readFileSync(catFile(), 'utf8')), cached: true };
  } catch (e) {}
  try {
    const raw = JSON.parse((await netGet('https://api.fontsource.org/v1/fonts', 20 * 1048576)).toString('utf8'));
    const list = raw.filter(f => f && f.type === 'google' && Array.isArray(f.subsets) && f.subsets.includes('latin') && FONT_ID.test(f.id) && Array.isArray(f.weights) && f.weights.length)
      .map(f => ({ id: f.id, family: String(f.family), cat: CAT_MAP[f.category] || 'display', w: f.weights.filter(w => w === 400 || w === 700).length ? f.weights.filter(w => w === 400 || w === 700) : [f.weights[0]], lic: String(f.license || 'OFL') }));
    if (list.length < 50) throw new Error('Unerwartete Antwort des Katalogs.');
    try { fs.writeFileSync(catFile(), JSON.stringify(list)); } catch (e) {}
    return { ok: true, list, cached: false };
  } catch (e) {
    try { return { ok: true, list: JSON.parse(fs.readFileSync(catFile(), 'utf8')), cached: true, stale: true }; } catch (e2) {}
    return { ok: false, error: String(e && e.message || e) };
  }
});
ipcMain.handle('fonts:install', async (_e, f) => {
  try {
    if (!f || !FONT_ID.test(String(f.id))) throw new Error('Ungültige Schrift.');
    const ws = (Array.isArray(f.w) ? f.w : [400]).filter(w => w === 400 || w === 700 || f.w.length === 1).slice(0, 2);
    const bufs = {};
    for (const w of ws) bufs[w] = await netGet('https://cdn.jsdelivr.net/fontsource/fonts/' + f.id + '@latest/latin-' + w + '-normal.woff2', 8 * 1048576);
    const m = saveFontEntry({ id: f.id, family: f.family, cat: f.cat, src: 'online', lic: f.lic, ext: 'woff2' }, bufs);
    return { ok: true, entry: loadFontEntry(m) };
  } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
});
const autoFile = () => path.join(app.getPath('userData'), 'autosave.stencil');
ipcMain.on('proj:autosave', (_e, text) => { try { if (!text) fs.rmSync(autoFile(), { force: true }); else fs.writeFileSync(autoFile(), String(text)); } catch (e) {} });
ipcMain.handle('proj:autosave-get', () => { try { return fs.readFileSync(autoFile(), 'utf8'); } catch (e) { return null; } });
ipcMain.on('state:image', (_e, b) => { hasImage = !!b; buildMenu(); });
ipcMain.on('update:check', () => checkForUpdates(true));

/* ---------- Update (ohne Konsolenfenster, Anzeige im Programm) ---------- */
let pending = null, updBusy = false;
const sendU = (type, data) => { if (win && !win.isDestroyed()) win.webContents.send('update:evt', Object.assign({ type }, data || {})); };
ipcMain.handle('update:state', () => pending ? { tag: pending.tag, notes: pending.notes, size: pending.asset ? pending.asset.size : 0, version: app.getVersion() } : null);
ipcMain.on('update:install', () => installUpdate());
async function checkForUpdates(manual) {
  if (checking || updBusy) return;
  checking = true;
  try {
    const rel = await U.fetchLatest(REPO);
    const cfg = loadCfg(); cfg.lastCheck = Date.now(); saveCfg(cfg);
    if (!rel || !U.isNewer(rel.tag, app.getVersion())) { pending = null; if (manual) sendU('none', { version: app.getVersion() }); return; }
    if (!rel.asset) { if (manual) sendU('error', { message: 'Version ' + rel.tag + ' ist da, aber ohne Installationsdatei.' }); return; }
    const first = !pending || pending.tag !== rel.tag;
    pending = rel;
    sendU('available', { tag: rel.tag, notes: rel.notes, size: rel.asset.size, version: app.getVersion(), manual: !!manual });
    if (first && Notification.isSupported() && !(win && win.isFocused())) {
      try { const n = new Notification({ title: 'Stencil Studio', body: 'Version ' + rel.tag + ' ist verfügbar.' }); n.on('click', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } }); n.show(); } catch (e) {}
    }
  } catch (e) {
    if (manual) sendU('error', { message: 'Update-Suche nicht möglich: ' + String(e && e.message || e) + ' (Ist das Gerät online?)' });
  } finally { checking = false; }
}
async function installUpdate() {
  if (!pending || !pending.asset || updBusy) return;
  updBusy = true;
  const file = path.join(os.tmpdir(), 'Stencil-Studio-Update-' + Date.now() + '.exe');
  try {
    sendU('progress', { p: 0 });
    let lastP = 0;
    await U.download(REPO, pending.asset, file, { onProgress: p => { if (win) win.setProgressBar(p); if (p - lastP >= 0.01 || p === 1) { lastP = p; sendU('progress', { p }); } } });
    if (win) win.setProgressBar(-1);
    sendU('installing', { tag: pending.tag });
    /* Installer direkt und unsichtbar starten (kein cmd-Fenster); er wartet selbst, bis dieses Programm beendet ist, und startet es danach neu */
    spawn(file, ['/S'], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
    setTimeout(() => app.quit(), 800);
  } catch (e) {
    if (win) win.setProgressBar(-1);
    try { fs.unlinkSync(file); } catch (x) {}
    updBusy = false;
    sendU('error', { message: 'Update fehlgeschlagen: ' + String(e && e.message || e), retry: true });
  }
}

/* ---------- Menü ---------- */
function buildMenu() {
  const cfg = loadCfg();
  const I = (label, accelerator, cmd, extra) => Object.assign({ label, accelerator, click: () => send(cmd) }, extra || {});
  const needImg = { enabled: hasImage };
  const radio = (label, key, val) => ({ label, type: 'radio', checked: cfg[key] === val, click: () => { patchCfg({ [key]: val }); applyCfg(); } });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: '&Datei', submenu: [
      { label: 'Bild &öffnen …', accelerator: 'CmdOrCtrl+O', click: () => pickImage(false) },
      I('&Zur Collage hinzufügen', 'CmdOrCtrl+Shift+A', 'coll-add-current'),
      I('Bilder zur Collage hinzufügen …', 'CmdOrCtrl+Shift+O', 'coll-add-files'),
      { label: 'Bild aus &Zwischenablage einfügen', accelerator: 'CmdOrCtrl+Shift+V', click: () => {
          const im = clipboard.readImage();
          if (im.isEmpty()) return dialog.showMessageBox(win, { type: 'info', title: 'Stencil Studio', message: 'In der Zwischenablage ist kein Bild.', buttons: ['OK'] });
          const b = im.toPNG(); win.webContents.send('img:load', { name: 'Zwischenablage.png', type: 'image/png', data: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) });
        } },
      I('Bild &verwerfen', 'CmdOrCtrl+W', 'discard', needImg),
      { type: 'separator' },
      I('Projekt &speichern …', 'CmdOrCtrl+Alt+S', 'proj-save'),
      { label: 'Projekt ö&ffnen …', accelerator: 'CmdOrCtrl+Alt+O', click: openProject },
      { type: 'separator' },
      I('Stencil als &PNG speichern …', 'CmdOrCtrl+S', 'png', needImg),
      I('Stencil als P&DF speichern …', 'CmdOrCtrl+Shift+S', 'pdf', needImg),
      { type: 'separator' },
      { label: '&Beenden', accelerator: 'Alt+F4', role: 'quit' }
    ] },
    { label: '&Bearbeiten', submenu: [
      I('&Rückgängig', 'CmdOrCtrl+Z', 'undo'), I('&Wiederholen', 'CmdOrCtrl+Y', 'redo'), { type: 'separator' },
      I('&Auto: bestes Line-Art-Stencil', 'CmdOrCtrl+Shift+E', 'auto', needImg),
      I('Stil auf Standard &zurücksetzen', 'CmdOrCtrl+R', 'reset', needImg),
      { type: 'separator' },
      I('&Spiegeln', 'CmdOrCtrl+M', 'mirror', needImg),
      I('&Kopfüber', 'CmdOrCtrl+Shift+M', 'flip', needImg),
      I('90° &drehen', 'CmdOrCtrl+Shift+R', 'rot', needImg)
    ] },
    { label: '&Ansicht', submenu: [
      I('Stencil-&Editor', 'F2', 'ws-S'), I('&Collage', 'F3', 'ws-C'), I('&Auf Haut probieren', 'F4', 'ws-T'), { type: 'separator' },
      I('&Stencil', 'CmdOrCtrl+1', 'view-S', needImg), I('&Original', 'CmdOrCtrl+2', 'view-O', needImg), I('&Überlagerung', 'CmdOrCtrl+3', 'view-V', needImg),
      { type: 'separator' },
      I('Vorschau &vergrößern', 'CmdOrCtrl+Plus', 'zoom-in'), I('Vorschau &verkleinern', 'CmdOrCtrl+-', 'zoom-out'), I('Vorschau &einpassen', 'CmdOrCtrl+0', 'zoom-reset'),
      { type: 'separator' },
      { label: '&Design', submenu: [radio('Wie Windows', 'theme', 'system'), radio('Hell', 'theme', 'light'), radio('Dunkel', 'theme', 'dark')] },
      { label: 'Programm-&Zoom', submenu: [
        { label: 'Größer', accelerator: 'CmdOrCtrl+Shift+Plus', role: 'zoomIn' }, { label: 'Kleiner', accelerator: 'CmdOrCtrl+Shift+-', role: 'zoomOut' }, { label: 'Normal', role: 'resetZoom' }] },
      { label: '&Vollbild', accelerator: 'F11', role: 'togglefullscreen' }
    ] },
    { label: 'C&ollage', submenu: [
      I('Automatisch &anordnen', 'CmdOrCtrl+Shift+L', 'coll-arrange'), I('Motiv &duplizieren', 'CmdOrCtrl+D', 'coll-dup'), I('Motiv &löschen', null, 'coll-del'), { type: 'separator' }, I('Collage &leeren', null, 'coll-clear')
    ] },
    { label: '&Einstellungen', submenu: [
      I('&Einstellungen …', 'CmdOrCtrl+,', 'settings'),
      I('&Schriftbibliothek …', 'CmdOrCtrl+Shift+F', 'fonts'),
      { type: 'separator' },
      { label: 'Beim Start nach &Updates suchen', type: 'checkbox', checked: cfg.autoUpdate !== false, click: i => { patchCfg({ autoUpdate: i.checked }); applyCfg(); } },
      { label: 'Hardware-&Beschleunigung (Neustart nötig)', type: 'checkbox', checked: cfg.hwAccel !== false, click: async i => {
          patchCfg({ hwAccel: i.checked }); applyCfg();
          const r = await dialog.showMessageBox(win, { type: 'question', message: 'Jetzt neu starten, damit die Änderung wirkt?', buttons: ['Neu starten', 'Später'], defaultId: 0, cancelId: 1 });
          if (r.response === 0) { app.relaunch(); app.quit(); }
        } },
      { label: 'Einstellungs&ordner öffnen', click: () => shell.openPath(app.getPath('userData')) }
    ] },
    { label: '&Hilfe', submenu: [
      { label: 'Nach &Updates suchen …', click: () => checkForUpdates(true) },
      I('&Tastenkürzel', 'F1', 'shortcuts'),
      { type: 'separator' },
      { label: 'Projektseite auf &GitHub', click: () => shell.openExternal('https://github.com/' + REPO) },
      { label: 'Neueste Version &herunterladen', click: () => shell.openExternal('https://github.com/' + REPO + '/releases/latest') },
      { label: '&Über Stencil Studio', click: () => dialog.showMessageBox(win, { type: 'info', title: 'Stencil Studio', message: 'Stencil Studio ' + app.getVersion(), detail: 'Tattoo-Stencils aus Vorlagen erstellen.\nAlle Bilder werden lokal auf diesem Gerät verarbeitet.\n\nElectron ' + process.versions.electron, buttons: ['OK'] }) }
    ] }
  ]));
}

/* ---------- Fenster ---------- */
function createWindow() {
  const c = loadCfg(), b = c.bounds || {};
  win = new BrowserWindow({
    width: b.width || 1320, height: b.height || 880, x: b.x, y: b.y, minWidth: 420, minHeight: 600,
    title: 'Stencil Studio', backgroundColor: nativeTheme.shouldUseDarkColors ? '#18171c' : '#f3f2ef', show: false,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false }
  });
  if (b.max) win.maximize();
  win.setTitle('Stencil Studio ' + app.getVersion());
  win.on('page-title-updated', e => e.preventDefault());
  win.once('ready-to-show', () => win.show());
  applyCfg();
  win.loadFile(path.join(__dirname, 'index.html'));
  win.webContents.on('did-finish-load', () => { const f = argImage(process.argv); if (f) sendImageFile(f); });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) e.preventDefault(); });
  const keep = () => { if (!win || win.isDestroyed()) return; const max = win.isMaximized(); patchCfg({ bounds: Object.assign({}, max ? (loadCfg().bounds || {}) : win.getBounds(), { max }) }); };
  win.on('close', keep);
  win.on('closed', () => { win = null; });
  if (c.autoUpdate !== false) setTimeout(() => checkForUpdates(false), 3500);
}
nativeTheme.on('updated', () => { if (win) win.setBackgroundColor(nativeTheme.shouldUseDarkColors ? '#18171c' : '#f3f2ef'); });
app.whenReady().then(createWindow);
app.on('second-instance', (_e, argv) => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); const f = argImage(argv); if (f) sendImageFile(f); } });
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => { try { fs.rmSync(autoFile(), { force: true }); } catch (e) {} });
