import { contextBridge, ipcRenderer } from 'electron';

export interface ConnectionInfo {
  id: string;
  name: string;
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
}

export interface QueryResult {
  columns: string[];
  rows: any[][];
  rowsAffected: number;
  errorMessage: string | null;
  isError: boolean;
  executionTimeMs: number;
  statusMessage: string;
}

contextBridge.exposeInMainWorld('api', {
  // Database
  connect: (conn: ConnectionInfo) => ipcRenderer.invoke('db:connect', conn),
  disconnect: () => ipcRenderer.invoke('db:disconnect'),
  testConnection: (conn: ConnectionInfo) => ipcRenderer.invoke('db:testConnection', conn),
  isConnected: () => ipcRenderer.invoke('db:isConnected'),
  executeQuery: (sql: string) => ipcRenderer.invoke('db:executeQuery', sql),
  getTables: () => ipcRenderer.invoke('db:getTables'),
  getSchemaInfo: () => ipcRenderer.invoke('db:getSchemaInfo'),

  // Settings
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings: any) => ipcRenderer.invoke('settings:save', settings),

  // AI
  aiChat: (messages: { role: string; content: string }[]) =>
    ipcRenderer.invoke('ai:chat', messages),
  aiBuildSystemPrompt: (schemaContext: string) =>
    ipcRenderer.invoke('ai:buildSystemPrompt', schemaContext),
});
