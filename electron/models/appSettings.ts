import * as fs from 'fs';
import * as path from 'path';
import { app } from 'electron';

export interface ConnectionInfo {
  id: string;
  name: string;
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
}

export class AppSettings {
  connections: ConnectionInfo[] = [];
  deepInfraApiKey: string = '';
  deepInfraModel: string = 'meta-llama/Llama-3.3-70B-Instruct-Turbo';

  private static getSettingsPath(): string {
    const userDataPath = app.getPath('userData');
    return path.join(userDataPath, 'settings.json');
  }

  static load(): AppSettings {
    try {
      const settingsPath = this.getSettingsPath();
      if (fs.existsSync(settingsPath)) {
        const json = fs.readFileSync(settingsPath, 'utf-8');
        const data = JSON.parse(json);
        const settings = new AppSettings();
        if (data.connections) settings.connections = data.connections;
        if (data.deepInfraApiKey) settings.deepInfraApiKey = data.deepInfraApiKey;
        if (data.deepInfraModel) settings.deepInfraModel = data.deepInfraModel;
        return settings;
      }
    } catch {
      // ignore
    }
    return new AppSettings();
  }

  save(): void {
    try {
      const settingsPath = AppSettings.getSettingsPath();
      const dir = path.dirname(settingsPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const data = {
        connections: this.connections,
        deepInfraApiKey: this.deepInfraApiKey,
        deepInfraModel: this.deepInfraModel,
      };
      fs.writeFileSync(settingsPath, JSON.stringify(data, null, 2));
    } catch (err) {
      console.error('Failed to save settings:', err);
    }
  }
}
