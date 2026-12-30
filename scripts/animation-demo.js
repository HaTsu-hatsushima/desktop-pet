const { app, BrowserWindow, ipcMain, screen } = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const demoProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'mio-animation-demo-'));
app.setPath('userData', demoProfile);
app.on('window-all-closed', () => app.quit());

app.whenReady().then(() => {
  const width = 360;
  const height = 220;
  const area = screen.getPrimaryDisplay().workArea;
  const window = new BrowserWindow({
    width,
    height,
    x: Math.round(area.x + (area.width - width) / 2),
    y: Math.round(area.y + (area.height - height) / 2),
    frame: false,
    transparent: true,
    focusable: false,
    show: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, '../preload.js'),
      backgroundThrottling: false
    }
  });

  window.setIgnoreMouseEvents(true);
  window.once('ready-to-show', () => window.showInactive());
  ipcMain.on('quit-app', (event) => {
    if (event.sender === window.webContents) app.quit();
  });
  window.loadFile(path.join(__dirname, '../src/index.html'), { query: { animationDemo: '1' } })
    .catch(() => app.exit(1));
  const deadline = setTimeout(() => app.exit(1), 40000);
  window.on('closed', () => clearTimeout(deadline));
});
