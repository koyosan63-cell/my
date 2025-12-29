const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const si = require('systeminformation');

// إنشاء النافذة الرئيسية
function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  // تحميل واجهة المستخدم
  mainWindow.loadFile('index.html');

  // فتح أدوات المطور (اختياري)
  // mainWindow.webContents.openDevTools();
}

// الاستماع لطلب بيانات الحرارة من عملية التصيير
ipcMain.handle('get-cpu-temperature', async () => {
  try {
    const data = await si.cpuTemperature();
    return {
      main: data.main,
      cores: data.cores,
      max: data.max,
      socket: data.socket,
      chipset: data.chipset
    };
  } catch (error) {
    console.error('Error getting CPU temperature:', error);
    return { error: 'Unable to read CPU temperature' };
  }
});

// الاستماع لطلب معلومات المعالج العامة
ipcMain.handle('get-cpu-info', async () => {
  try {
    const data = await si.cpu();
    return {
      manufacturer: data.manufacturer,
      brand: data.brand,
      cores: data.cores,
      physicalCores: data.physicalCores
    };
  } catch (error) {
    console.error('Error getting CPU info:', error);
    return { error: 'Unable to read CPU info' };
  }
});

// أحداث دورة حياة التطبيق
app.whenReady().then(() => {
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});