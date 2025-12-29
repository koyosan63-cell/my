const { contextBridge, ipcRenderer } = require('electron');

// تعريض واجهة آمنة للـ renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  getCpuTemperature: () => ipcRenderer.invoke('get-cpu-temperature'),
  getCpuInfo: () => ipcRenderer.invoke('get-cpu-info')
});