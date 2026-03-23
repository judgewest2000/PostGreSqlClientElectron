import { Client } from 'pg';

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

export class DatabaseService {
  private client: Client | null = null;
  private currentConnection: ConnectionInfo | null = null;

  get isConnected(): boolean {
    return this.client !== null && (this.client as any)._connected === true;
  }

  async connect(connectionInfo: ConnectionInfo): Promise<void> {
    await this.disconnect();
    this.client = new Client({
      host: connectionInfo.host,
      port: connectionInfo.port,
      database: connectionInfo.database,
      user: connectionInfo.username,
      password: connectionInfo.password,
      connectionTimeoutMillis: 10000,
    });
    await this.client.connect();
    this.currentConnection = connectionInfo;
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      try {
        await this.client.end();
      } catch {
        // ignore
      }
      this.client = null;
      this.currentConnection = null;
    }
  }

  async testConnection(connectionInfo: ConnectionInfo): Promise<boolean> {
    const testClient = new Client({
      host: connectionInfo.host,
      port: connectionInfo.port,
      database: connectionInfo.database,
      user: connectionInfo.username,
      password: connectionInfo.password,
      connectionTimeoutMillis: 10000,
    });
    try {
      await testClient.connect();
      await testClient.end();
      return true;
    } catch {
      return false;
    }
  }

  async executeQuery(sql: string): Promise<QueryResult> {
    if (!this.client) {
      return {
        columns: [],
        rows: [],
        rowsAffected: 0,
        errorMessage: 'Not connected to a database.',
        isError: true,
        executionTimeMs: 0,
        statusMessage: 'Not connected to a database.',
      };
    }

    const start = performance.now();
    try {
      const trimmed = sql.trimStart().toUpperCase();
      const isSelect =
        trimmed.startsWith('SELECT') ||
        trimmed.startsWith('WITH') ||
        trimmed.startsWith('SHOW') ||
        trimmed.startsWith('EXPLAIN') ||
        trimmed.startsWith('TABLE');

      const result = await this.client.query(sql);
      const elapsed = performance.now() - start;

      if (isSelect && result.fields && result.rows) {
        const columns = result.fields.map((f) => f.name);
        const rows = result.rows.map((row) =>
          columns.map((col) => {
            const val = row[col];
            return val === null ? null : val;
          })
        );
        return {
          columns,
          rows,
          rowsAffected: rows.length,
          errorMessage: null,
          isError: false,
          executionTimeMs: Math.round(elapsed),
          statusMessage: `${rows.length} row(s) returned`,
        };
      } else {
        return {
          columns: [],
          rows: [],
          rowsAffected: result.rowCount ?? 0,
          errorMessage: null,
          isError: false,
          executionTimeMs: Math.round(elapsed),
          statusMessage: `${result.rowCount ?? 0} row(s) affected`,
        };
      }
    } catch (err: any) {
      const elapsed = performance.now() - start;
      return {
        columns: [],
        rows: [],
        rowsAffected: 0,
        errorMessage: err.message,
        isError: true,
        executionTimeMs: Math.round(elapsed),
        statusMessage: `Error: ${err.message}`,
      };
    }
  }

  async getTables(): Promise<string[]> {
    if (!this.client) return [];

    const sql = `SELECT table_schema || '.' || table_name 
                 FROM information_schema.tables 
                 WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
                 ORDER BY table_schema, table_name`;

    const result = await this.client.query(sql);
    return result.rows.map((row) => Object.values(row)[0] as string);
  }

  async getSchemaInfo(): Promise<string> {
    if (!this.client) return '';

    const sql = `
      SELECT 
        t.table_schema,
        t.table_name,
        c.column_name,
        c.data_type,
        c.is_nullable
      FROM information_schema.tables t
      JOIN information_schema.columns c 
        ON t.table_schema = c.table_schema AND t.table_name = c.table_name
      WHERE t.table_schema NOT IN ('pg_catalog', 'information_schema')
      ORDER BY t.table_schema, t.table_name, c.ordinal_position
      LIMIT 500`;

    const result = await this.client.query(sql);
    let schema = 'Database Schema:\n';
    let currentTable = '';

    for (const row of result.rows) {
      const tableName = `${row.table_schema}.${row.table_name}`;
      if (tableName !== currentTable) {
        currentTable = tableName;
        schema += `\nTable: ${tableName}\n`;
      }
      schema += `  - ${row.column_name} (${row.data_type}, nullable: ${row.is_nullable})\n`;
    }

    return schema;
  }

  dispose(): void {
    if (this.client) {
      this.client.end().catch(() => {});
      this.client = null;
    }
  }
}
