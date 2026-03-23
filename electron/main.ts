import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';
import { DatabaseService } from './services/databaseService';
import { AiTranslationService, ChatMessage } from './services/aiTranslationService';
import { AppSettings } from './models/appSettings';

let mainWindow: BrowserWindow | null = null;
const dbService = new DatabaseService();
let settings = AppSettings.load();
let aiService = new AiTranslationService(settings.deepInfraApiKey, settings.deepInfraModel);

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 850,
    minWidth: 900,
    minHeight: 600,
    title: 'PostgreSQL Client',
    backgroundColor: '#1e1e1e',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.NODE_ENV === 'development' || process.argv.includes('--dev')) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  dbService.dispose();
  app.quit();
});

// ── IPC Handlers ──

// Connection management
ipcMain.handle('db:connect', async (_event, connectionInfo) => {
  try {
    await dbService.connect(connectionInfo);
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('db:disconnect', async () => {
  await dbService.disconnect();
  return { success: true };
});

ipcMain.handle('db:testConnection', async (_event, connectionInfo) => {
  try {
    const ok = await dbService.testConnection(connectionInfo);
    return { success: ok };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('db:isConnected', () => {
  return dbService.isConnected;
});

// Query execution
ipcMain.handle('db:executeQuery', async (_event, sql: string) => {
  return await dbService.executeQuery(sql);
});

// Database objects
ipcMain.handle('db:getTables', async () => {
  try {
    return { success: true, tables: await dbService.getTables() };
  } catch (err: any) {
    return { success: false, error: err.message, tables: [] };
  }
});

ipcMain.handle('db:getSchemaInfo', async () => {
  try {
    return { success: true, schema: await dbService.getSchemaInfo() };
  } catch (err: any) {
    return { success: false, error: err.message, schema: '' };
  }
});

// Settings
ipcMain.handle('settings:get', () => {
  return {
    connections: settings.connections,
    deepInfraApiKey: settings.deepInfraApiKey,
    deepInfraModel: settings.deepInfraModel,
  };
});

ipcMain.handle('settings:save', (_event, newSettings: Partial<typeof settings>) => {
  if (newSettings.connections !== undefined) settings.connections = newSettings.connections;
  if (newSettings.deepInfraApiKey !== undefined) settings.deepInfraApiKey = newSettings.deepInfraApiKey;
  if (newSettings.deepInfraModel !== undefined) settings.deepInfraModel = newSettings.deepInfraModel;
  settings.save();
  aiService.updateSettings(settings.deepInfraApiKey, settings.deepInfraModel);
  return { success: true };
});

// AI Chat
ipcMain.handle('ai:chat', async (_event, messages: ChatMessage[]) => {
  try {
    const result = await aiService.chat(messages);
    return { success: true, result };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('ai:buildSystemPrompt', async (_event, schemaContext: string) => {
  return aiService.buildSystemPrompt(schemaContext);
});
