import { app, BrowserWindow, ipcMain } from 'electron';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runSync } from './sync.mjs';

const directory = dirname(fileURLToPath(import.meta.url));
let window;
function createWindow() {
  window = new BrowserWindow({
    width: 900,
    height: 700,
    webPreferences: { preload: join(directory, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false }
  });
  window.webContents.on('will-navigate', (event) => event.preventDefault());
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  void window.loadFile(join(directory, 'index.html'));
}
app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

ipcMain.handle('run-sync', async (event, input) => {
  if (!window || event.sender !== window.webContents) throw new Error('Invalid sender');
  return runSync(input, { status: (message) => window?.webContents.send('sync-status', message) });
});
