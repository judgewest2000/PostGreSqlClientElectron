import { useState } from 'react';
import { ConnectionInfo } from '../types';

interface ConnectionDialogProps {
  connection: ConnectionInfo | null;
  onSave: (conn: ConnectionInfo) => void;
  onCancel: () => void;
}

export default function ConnectionDialog({ connection, onSave, onCancel }: ConnectionDialogProps) {
  const [name, setName] = useState(connection?.name ?? 'New Connection');
  const [host, setHost] = useState(connection?.host ?? 'localhost');
  const [port, setPort] = useState(connection?.port?.toString() ?? '5432');
  const [database, setDatabase] = useState(connection?.database ?? 'postgres');
  const [username, setUsername] = useState(connection?.username ?? 'postgres');
  const [password, setPassword] = useState(connection?.password ?? '');
  const [testing, setTesting] = useState(false);

  const buildConn = (): ConnectionInfo => ({
    id: connection?.id ?? crypto.randomUUID(),
    name,
    host,
    port: parseInt(port) || 5432,
    database,
    username,
    password,
  });

  const handleTest = async () => {
    setTesting(true);
    try {
      const res = await window.api.testConnection(buildConn());
      alert(res.success ? 'Connection successful!' : `Connection failed${res.error ? ': ' + res.error : ''}`);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
    setTesting(false);
  };

  const handleSave = () => {
    onSave(buildConn());
  };

  return (
    <div className="dialog-overlay" onMouseDown={onCancel}>
      <div className="dialog" onMouseDown={(e) => e.stopPropagation()}>
        <h2 className="dialog-title">Connection Details</h2>

        <div className="dialog-field">
          <label>Name:</label>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="dialog-field">
          <label>Host:</label>
          <input value={host} onChange={(e) => setHost(e.target.value)} />
        </div>
        <div className="dialog-field">
          <label>Port:</label>
          <input value={port} onChange={(e) => setPort(e.target.value)} />
        </div>
        <div className="dialog-field">
          <label>Database:</label>
          <input value={database} onChange={(e) => setDatabase(e.target.value)} />
        </div>
        <div className="dialog-field">
          <label>Username:</label>
          <input value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div className="dialog-field">
          <label>Password:</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>

        <div className="dialog-actions">
          <button className="btn btn-test" onClick={handleTest} disabled={testing}>
            {testing ? 'Testing...' : 'Test Connection'}
          </button>
          <div className="dialog-actions-right">
            <button className="btn btn-primary" onClick={handleSave}>
              Save
            </button>
            <button className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
