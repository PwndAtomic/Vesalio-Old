// Windows app: a small, hardened Electron shell around exactly the same build as the website (www-web/).
// The web build brings everything: the PC layout, all patches, Anatomy Standard, statistics, the update check. This file only provides the window,
// serves the files through its own address (vesalio://app/), and allows the network hosts the app needs (and nothing else).
'use strict';
const { app, BrowserWindow, Menu, protocol, net, session, shell } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const cfg = require('../app.config.json');

const SCHEME = 'vesalio';
const WEB_ROOT = app.isPackaged ? path.join(process.resourcesPath, 'web') : path.join(__dirname, '..', 'www-web');
const STATS_HOST = 'osteoatlas-stats.pwndatomic.workers.dev';
const SITE_ORIGIN = 'https://pwndatomic.github.io';
// the only hosts the app may talk to: Anatomy Standard data and pictures, the statistics service, and the site's version file
const NET_HOSTS = new Set(['cdn.jsdelivr.net', 'raw.githubusercontent.com', STATS_HOST, 'pwndatomic.github.io']);
// links the app may open in the browser
const LINKS = ['https://github.com/PwndAtomic/', 'https://pwndatomic.github.io/', 'https://creativecommons.org/', 'https://opensource.org/', 'https://www.anatomystandard.com/', 'https://anatomystandard.com/', 'https://www.z-anatomy.com/', 'https://lifesciencedb.jp/'];

protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);

if (!app.requestSingleInstanceLock()) { app.quit(); }
app.setName(cfg.fullName);
app.setPath('userData', path.join(app.getPath('appData'), cfg.dataFolderName));

let win = null;

function serve(request) {
  const url = new URL(request.url);
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  const file = path.normalize(path.join(WEB_ROOT, rel));
  if (file !== WEB_ROOT && !file.startsWith(WEB_ROOT + path.sep)) return new Response('Forbidden', { status: 403 });
  return net.fetch(pathToFileURL(file).toString());
}

function hardenSession(ses) {
  // only the app itself and the listed hosts
  ses.webRequest.onBeforeRequest((details, callback) => {
    let u;
    try { u = new URL(details.url); } catch { callback({ cancel: true }); return; }
    const local = u.protocol === SCHEME + ':' || u.protocol === 'devtools:' || u.protocol === 'data:' || u.protocol === 'blob:' || u.protocol === 'chrome-extension:';
    callback({ cancel: !(local || (u.protocol === 'https:' && NET_HOSTS.has(u.hostname))) });
  });
  // the statistics service allows the website's address; the app presents itself with it and accepts the answer
  ses.webRequest.onBeforeSendHeaders({ urls: ['https://' + STATS_HOST + '/*'] }, (details, callback) => {
    callback({ requestHeaders: { ...details.requestHeaders, Origin: SITE_ORIGIN } });
  });
  ses.webRequest.onHeadersReceived({ urls: ['https://' + STATS_HOST + '/*'] }, (details, callback) => {
    const headers = { ...details.responseHeaders };
    for (const k of Object.keys(headers)) if (k.toLowerCase() === 'access-control-allow-origin') delete headers[k];
    headers['Access-Control-Allow-Origin'] = ['*'];
    callback({ responseHeaders: headers });
  });
  ses.setPermissionRequestHandler((_wc, permission, callback) => callback(permission === 'clipboard-sanitized-write' || permission === 'fullscreen'));
  ses.setPermissionCheckHandler((_wc, permission) => permission === 'clipboard-sanitized-write' || permission === 'fullscreen');
}

function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 900, minHeight: 600,
    backgroundColor: '#1a1d22', title: cfg.fullName, show: false, autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'build', 'icon.ico'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, devTools: !app.isPackaged, spellcheck: false },
  });
  win.once('ready-to-show', () => win && win.show());
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (LINKS.some((p) => url.startsWith(p))) void shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => { if (!url.startsWith(SCHEME + '://')) event.preventDefault(); });
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11' && win) { win.setFullScreen(!win.isFullScreen()); event.preventDefault(); }
  });
  win.on('closed', () => { win = null; });
  void win.loadURL(SCHEME + '://app/index.html');
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());

app.whenReady().then(() => {
  protocol.handle(SCHEME, serve);
  hardenSession(session.defaultSession);
  Menu.setApplicationMenu(null);
  createWindow();
});
