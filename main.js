const { app, BrowserWindow, Menu, shell, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');
const U = require('./updater');
const pkg = require('./package.json');
const REPO = pkg.updateRepo;
let win = null, checking = false;

if (!app.requestSingleInstanceLock()) { app.quit(); }

/* ---------- Einstellungen (nur Auto-Update-Schalter) ---------- */
const cfgFile = () => path.join(app.getPath('userData'), 'settings.json');
function loadCfg() { try { return JSON.parse(fs.readFileSync(cfgFile(), 'utf8')); } catch (e) { return {}; } }
function saveCfg(c) { try { fs.writeFileSync(cfgFile(), JSON.stringify(c)); } catch (e) {} }

/* ---------- Update ---------- */
async function checkForUpdates(manual) {
  if (checking) return;
  checking = true;
  try {
    const rel = await U.fetchLatest(REPO);
    const cfg = loadCfg(); cfg.lastCheck = Date.now(); saveCfg(cfg);
    if (!rel || !U.isNewer(rel.tag, app.getVersion())) {
      if (manual) await dialog.showMessageBox(win, { type: 'info', title: 'Stencil Studio', message: 'Du hast die neueste Version.', detail: 'Installiert: ' + app.getVersion(), buttons: ['OK'] });
      return;
    }
    if (!rel.asset) {
      if (manual) await dialog.showMessageBox(win, { type: 'warning', title: 'Stencil Studio', message: 'Version ' + rel.tag + ' ist da, aber ohne Installationsdatei.', buttons: ['OK'] });
      return;
    }
    const mb = rel.asset.size ? ' (' + (rel.asset.size / 1048576).toFixed(0) + ' MB)' : '';
    const ask = await dialog.showMessageBox(win, {
      type: 'question', title: 'Update verfügbar', buttons: ['Jetzt aktualisieren', 'Später'], defaultId: 0, cancelId: 1,
      message: 'Neue Version ' + rel.tag + ' verfügbar' + mb + '.',
      detail: (rel.notes ? rel.notes + '\n\n' : '') + 'Installiert: ' + app.getVersion() + '. Das Programm wird dazu kurz geschlossen und startet danach automatisch neu.'
    });
    if (ask.response !== 0) return;
    const file = path.join(os.tmpdir(), 'Stencil-Studio-Update-' + Date.now() + '.exe');
    if (win) win.setProgressBar(0.01);
    try {
      await U.download(REPO, rel.asset, file, { onProgress: p => { if (win) win.setProgressBar(p); } });
    } finally { if (win) win.setProgressBar(-1); }
    /* Installer leise starten, sobald dieses Programm beendet ist */
    spawn('cmd.exe', ['/d', '/s', '/c', '"ping -n 5 127.0.0.1 >nul & start "" "' + file + '" /S"'],
      { detached: true, stdio: 'ignore', windowsHide: true, windowsVerbatimArguments: true }).unref();
    app.quit();
  } catch (e) {
    if (manual) dialog.showMessageBox(win, { type: 'error', title: 'Stencil Studio', message: 'Update-Suche nicht möglich.', detail: String(e && e.message || e) + '\n\nIst das Gerät online?', buttons: ['OK'] });
  } finally { checking = false; }
}

/* ---------- Fenster & Menü ---------- */
function buildMenu() {
  const cfg = loadCfg();
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Datei', submenu: [{ role: 'quit', label: 'Beenden' }] },
    { label: 'Ansicht', submenu: [{ role: 'resetZoom', label: 'Zoom zurücksetzen' }, { role: 'zoomIn', label: 'Vergrößern' }, { role: 'zoomOut', label: 'Verkleinern' }, { type: 'separator' }, { role: 'togglefullscreen', label: 'Vollbild' }] },
    { label: 'Hilfe', submenu: [
      { label: 'Nach Updates suchen …', click: () => checkForUpdates(true) },
      { label: 'Beim Start automatisch nach Updates suchen', type: 'checkbox', checked: cfg.autoUpdate !== false, click: i => { const c = loadCfg(); c.autoUpdate = i.checked; saveCfg(c); } },
      { type: 'separator' },
      { label: 'Projektseite auf GitHub', click: () => shell.openExternal('https://github.com/' + REPO) },
      { label: 'Über Stencil Studio', click: () => dialog.showMessageBox(win, { type: 'info', title: 'Stencil Studio', message: 'Stencil Studio ' + app.getVersion(), detail: 'Tattoo-Stencils aus Vorlagen erstellen.\nAlle Bilder werden lokal auf diesem Gerät verarbeitet.', buttons: ['OK'] }) }
    ] }
  ]));
}
function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 380, minHeight: 600, autoHideMenuBar: true,
    title: 'Stencil Studio', backgroundColor: '#f5f4f1', icon: path.join(__dirname, 'icon.png'),
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false }
  });
  buildMenu();
  win.loadFile(path.join(__dirname, 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) e.preventDefault(); });
  win.on('closed', () => { win = null; });
  const cfg = loadCfg();
  if (cfg.autoUpdate !== false && Date.now() - (cfg.lastCheck || 0) > 20 * 3600 * 1000) setTimeout(() => checkForUpdates(false), 5000);
}
app.whenReady().then(createWindow);
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
