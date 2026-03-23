// Type declarations for the API exposed via preload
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

export interface AppSettingsData {
  connections: ConnectionInfo[];
  deepInfraApiKey: string;
  deepInfraModel: string;
}

export interface ElectronAPI {
  connect: (conn: ConnectionInfo) => Promise<{ success: boolean; error?: string }>;
  disconnect: () => Promise<{ success: boolean }>;
  testConnection: (conn: ConnectionInfo) => Promise<{ success: boolean; error?: string }>;
  isConnected: () => Promise<boolean>;
  executeQuery: (sql: string) => Promise<QueryResult>;
  getTables: () => Promise<{ success: boolean; tables: string[]; error?: string }>;
  getSchemaInfo: () => Promise<{ success: boolean; schema: string; error?: string }>;
  getSettings: () => Promise<AppSettingsData>;
  saveSettings: (settings: Partial<AppSettingsData>) => Promise<{ success: boolean }>;
  aiChat: (
    messages: { role: string; content: string }[]
  ) => Promise<{ success: boolean; result?: string; error?: string }>;
  aiBuildSystemPrompt: (schemaContext: string) => Promise<string>;
}

declare global {
  interface Window {
    api: ElectronAPI;
  }
}
