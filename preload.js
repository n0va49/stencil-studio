const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktop', {
  isDesktop: true,
  version: () => ipcRenderer.invoke('app:version'),
  getSettings: () => ipcRenderer.invoke('cfg:get'),
  setSettings: p => ipcRenderer.invoke('cfg:set', p),
  resetSettings: () => ipcRenderer.invoke('cfg:reset'),
  openImage: multi => ipcRenderer.invoke('img:open', !!multi),
  saveFile: (name, data) => ipcRenderer.invoke('file:save', name, data),
  setHasImage: b => ipcRenderer.send('state:image', !!b),
  checkUpdates: () => ipcRenderer.send('update:check'),
  onCommand: cb => ipcRenderer.on('cmd', (_e, name) => cb(name)),
  autosave: t => ipcRenderer.send('proj:autosave', t),
  getAutosave: () => ipcRenderer.invoke('proj:autosave-get'),
  fontsList: () => ipcRenderer.invoke('fonts:list'),
  fontsSave: (meta, bufs) => ipcRenderer.invoke('fonts:save', meta, bufs),
  fontsRemove: id => ipcRenderer.invoke('fonts:remove', id),
  fontsCatalog: force => ipcRenderer.invoke('fonts:catalog', !!force),
  fontsInstall: f => ipcRenderer.invoke('fonts:install', f),
  onProject: cb => ipcRenderer.on('proj:load', (_e, p) => cb(p)),
  onImage: cb => ipcRenderer.on('img:load', (_e, img) => cb(img)),
  onSettings: cb => ipcRenderer.on('cfg:changed', (_e, c) => cb(c))
});
