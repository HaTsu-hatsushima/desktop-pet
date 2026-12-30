const { app, BrowserWindow, Menu, Notification, ipcMain, safeStorage, screen } = require('electron');
const { spawn } = require('node:child_process');
const { createInterface } = require('node:readline');
const fs = require('fs');
const path = require('path');
const { queueNotices, selectNotice, noticePresentation, viewedThread, petStateFor } = require('./src/notification-state');
const { readT3Notices } = require('./src/t3-status');

const PET_CONFIG = {
  compactWidth: 160,
  compactHeight: 160,
  expandedWidth: 380,
  expandedHeight: 260,
  floorOffset: 36,
  startRightOffset: 40,
  statusPollMs: 800,
  t3PollMs: 15000
};

let mainWindow;
let statusTimer;
let t3Timer;
let foregroundProbe;
let foregroundWindow;
let foregroundSampleTime = 0;
let automaticNotices = [];
let t3Token;
let lastT3Error;
let displayedNotice;
let activeToast;
let noticeHistoryFile;
let acknowledged = new Set();
let notified = new Set();
let dragging = false;
let petState = 'idle';

const statusQueuePath = path.join(__dirname, 'status-queue.json');
const hasSingleInstanceLock = app.requestSingleInstanceLock();

function getPetY() {
  const { y, height } = screen.getPrimaryDisplay().workArea;
  return y + height - PET_CONFIG.compactHeight - PET_CONFIG.floorOffset;
}

function getPetStartX() {
  const { x, width } = screen.getPrimaryDisplay().workArea;
  return x + width - PET_CONFIG.compactWidth - PET_CONFIG.startRightOffset;
}

function readStatusQueue() {
  try {
    const value = JSON.parse(fs.readFileSync(statusQueuePath, 'utf8'));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function saveNoticeHistory() {
  const temporary = `${noticeHistoryFile}.tmp`;
  const history = { acknowledged: [...acknowledged], notified: [...notified] };
  try {
    fs.writeFileSync(temporary, JSON.stringify(history), 'utf8');
    fs.renameSync(temporary, noticeHistoryFile);
  } catch {
    console.warn('Mio could not save notification history.');
  }
}

function acknowledgeNotice(id) {
  if (acknowledged.has(id)) return;
  acknowledged.add(id);
  saveNoticeHistory();
}

function startForegroundProbe() {
  if (process.platform !== 'win32' || foregroundProbe) return;
  const executable = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  foregroundProbe = spawn(executable, ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
    '-File', path.join(__dirname, 'scripts', 'foreground.ps1')], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
  const lines = createInterface({ input: foregroundProbe.stdout });
  lines.on('line', (line) => {
    try {
      foregroundWindow = JSON.parse(line);
      foregroundSampleTime = Date.now();
    } catch {
      foregroundWindow = null;
    }
  });
  foregroundProbe.once('error', () => { foregroundWindow = null; });
  foregroundProbe.once('close', () => {
    foregroundWindow = null;
    foregroundProbe = null;
  });
}

function startT3Polling() {
  const tokenFile = path.join(app.getPath('userData'), 't3-read-token.bin');
  const setupToken = process.env.MIO_T3_READ_TOKEN?.trim();
  delete process.env.MIO_T3_READ_TOKEN;
  if (setupToken) {
    t3Token = setupToken;
    try {
      if (process.platform === 'win32' && safeStorage.isEncryptionAvailable()) {
        fs.writeFileSync(tokenFile, safeStorage.encryptString(t3Token));
      }
    } catch {
      console.warn('Mio could not save the T3 read session.');
    }
  } else {
    try {
      if (process.platform === 'win32' && safeStorage.isEncryptionAvailable() && fs.existsSync(tokenFile)) {
        t3Token = safeStorage.decryptString(fs.readFileSync(tokenFile));
      }
    } catch {
      console.warn('Mio could not load the T3 read session.');
    }
  }
  if (!t3Token) return;

  async function poll() {
    try {
      automaticNotices = await readT3Notices(t3Token);
      lastT3Error = undefined;
    } catch (error) {
      automaticNotices = [];
      const message = error.message.startsWith('T3 shell request failed') ? error.message : 'T3 status unavailable';
      if (message !== lastT3Error) console.warn(message);
      lastT3Error = message;
    } finally {
      if (mainWindow && !mainWindow.isDestroyed()) t3Timer = setTimeout(poll, PET_CONFIG.t3PollMs);
    }
  }
  void poll();
}

function resizeForStatus(hasStatus) {
  if (!mainWindow || mainWindow.isDestroyed()) {
    return;
  }

  const { x: screenX, width: screenWidth } = screen.getPrimaryDisplay().workArea;
  const bounds = mainWindow.getBounds();
  const nextWidth = hasStatus ? PET_CONFIG.expandedWidth : PET_CONFIG.compactWidth;
  const nextHeight = hasStatus ? PET_CONFIG.expandedHeight : PET_CONFIG.compactHeight;
  const centerX = bounds.x + bounds.width / 2;
  const bottomY = bounds.y + bounds.height;
  const nextX = Math.round(centerX - nextWidth / 2);
  const minX = screenX;
  const maxX = screenX + screenWidth - nextWidth;

  mainWindow.setBounds({
    x: Math.min(Math.max(nextX, minX), maxX),
    y: Math.round(bottomY - nextHeight),
    width: nextWidth,
    height: nextHeight
  });
}

function publishStatus() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    return;
  }

  const window = Date.now() - foregroundSampleTime < 2000 ? foregroundWindow : null;
  const notices = [...automaticNotices, ...queueNotices(readStatusQueue())];
  for (const notice of automaticNotices) {
    if (viewedThread(notice, window)) acknowledgeNotice(notice.id);
  }
  const notice = selectNotice(notices, acknowledged);
  const { show, toast } = noticePresentation(notice, window, notified);
  const nextDisplayed = show ? notice : null;
  sendPetState(petStateFor(notice, dragging));

  if (displayedNotice?.id !== nextDisplayed?.id || displayedNotice?.text !== nextDisplayed?.text) {
    if (Boolean(displayedNotice) !== Boolean(nextDisplayed)) resizeForStatus(show);
    displayedNotice = nextDisplayed;
    mainWindow.webContents.send('status-text', displayedNotice ? { id: displayedNotice.id, text: displayedNotice.text } : null);
  }
  if (activeToast && activeToast.id !== nextDisplayed?.id) {
    activeToast.notification.close();
    activeToast = null;
  }
  if (toast && Notification.isSupported()) {
    const notification = new Notification({ title: 'Mio', body: notice.text, silent: true });
    notification.on('click', () => {
      acknowledgeNotice(notice.id);
      publishStatus();
    });
    notification.show();
    activeToast = { id: notice.id, notification };
    notified.add(notice.id);
    saveNoticeHistory();
  }
}

function startStatusPolling() {
  noticeHistoryFile = path.join(app.getPath('userData'), 'notice-history.json');
  try {
    const history = JSON.parse(fs.readFileSync(noticeHistoryFile, 'utf8'));
    if (Array.isArray(history.acknowledged)) acknowledged = new Set(history.acknowledged);
    if (Array.isArray(history.notified)) notified = new Set(history.notified);
  } catch {
    // First launch or unreadable history.
  }
  startT3Polling();
  startForegroundProbe();
  publishStatus();
  statusTimer = setInterval(publishStatus, PET_CONFIG.statusPollMs);
}

function sendPetState(nextState) {
  if (!mainWindow || mainWindow.isDestroyed() || petState === nextState) {
    return;
  }

  petState = nextState;
  mainWindow.webContents.send('pet-state', nextState);
}

function markPetMoving() {
  dragging = true;
  sendPetState('grab');
}

function finishPetMove() {
  dragging = false;
  publishStatus();
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: PET_CONFIG.compactWidth,
    height: PET_CONFIG.compactHeight,
    x: Math.round(getPetStartX()),
    y: Math.round(getPetY()),
    frame: false,
    transparent: true,
    show: false,
    resizable: false,
    movable: true,
    fullscreenable: false,
    hasShadow: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.setAlwaysOnTop(true, 'screen-saver');
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Quit Desktop Pet',
      click: () => app.quit()
    }
  ]);

  mainWindow.webContents.on('context-menu', () => {
    contextMenu.popup({ window: mainWindow });
  });

  mainWindow.on('will-move', markPetMoving);
  mainWindow.on('moved', finishPetMove);
  mainWindow.once('ready-to-show', () => mainWindow.showInactive());

  mainWindow.webContents.once('did-finish-load', () => {
    mainWindow.webContents.send('pet-state', petState);
    startStatusPolling();
  });
}

ipcMain.on('quit-app', () => {
  app.quit();
});

ipcMain.on('acknowledge-notice', (event, id) => {
  if (event.sender !== mainWindow?.webContents || !displayedNotice || id !== displayedNotice.id) return;
  acknowledgeNotice(id);
  publishStatus();
});

if (!hasSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      createWindow();
      return;
    }

    if (mainWindow.isMinimized()) {
      mainWindow.restore();
    }

    mainWindow.showInactive();
  });
}

app.whenReady().then(() => {
  if (!hasSingleInstanceLock) {
    return;
  }

  if (process.platform === 'win32') app.setAppUserModelId(process.execPath);
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  app.quit();
});

app.on('before-quit', () => {
  clearTimeout(t3Timer);
  foregroundProbe?.kill();
  if (statusTimer) {
    clearInterval(statusTimer);
  }
});
