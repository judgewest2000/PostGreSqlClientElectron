import { useState, useCallback, useRef, useEffect, MouseEvent as ReactMouseEvent } from 'react';
import { ConnectionInfo, QueryResult, AppSettingsData } from './types';
import Toolbar from './components/Toolbar';
import Sidebar from './components/Sidebar';
import QueryEditor, { QueryEditorHandle } from './components/QueryEditor';
import ResultsPanel from './components/ResultsPanel';
import StatusBar from './components/StatusBar';
import ConnectionDialog from './components/ConnectionDialog';
import SettingsDialog from './components/SettingsDialog';
import AiAssistDialog from './components/AiAssistDialog';

type StatusColor = 'blue' | 'green' | 'red' | 'yellow';

export default function App() {
  const [connections, setConnections] = useState<ConnectionInfo[]>([]);
  const [connected, setConnected] = useState(false);
  const [connectedInfo, setConnectedInfo] = useState<ConnectionInfo | null>(null);
  const [tables, setTables] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<QueryResult | null>(null);
  const [messages, setMessages] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'results' | 'messages'>('results');
  const [statusText, setStatusText] = useState('Ready');
  const [statusColor, setStatusColor] = useState<StatusColor>('blue');
  const [connectionLabel, setConnectionLabel] = useState('Disconnected');
  const [timerText, setTimerText] = useState('');

  // Dialogs
  const [showConnectionDialog, setShowConnectionDialog] = useState(false);
  const [editingConnection, setEditingConnection] = useState<ConnectionInfo | null>(null);
  const [showSettingsDialog, setShowSettingsDialog] = useState(false);
  const [showAiDialog, setShowAiDialog] = useState(false);
  const [wizardLoading, setWizardLoading] = useState(false);
  const [settings, setSettings] = useState<AppSettingsData | null>(null);

  const queryRef = useRef(query);
  queryRef.current = query;
  const editorRef = useRef<QueryEditorHandle>(null);

  // Sidebar resize
  const [sidebarWidth, setSidebarWidth] = useState(340);
  const isResizing = useRef(false);

  const cleanupResize = useCallback(() => {
    isResizing.current = false;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, []);

  const handleResizeStart = useCallback((e: ReactMouseEvent) => {
    e.preventDefault();
    isResizing.current = true;
    const onMouseMove = (ev: globalThis.MouseEvent) => {
      if (!isResizing.current) return;
      const newWidth = Math.max(150, Math.min(ev.clientX, 600));
      setSidebarWidth(newWidth);
    };
    const onMouseUp = () => {
      cleanupResize();
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('blur', onMouseUp);
    };
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    window.addEventListener('blur', onMouseUp);
  }, [cleanupResize]);

  // Vertical resize (query editor / results panel)
  const [resultsPanelHeight, setResultsPanelHeight] = useState<number | null>(null);
  const isResizingVertical = useRef(false);
  const rightPanelRef = useRef<HTMLDivElement>(null);

  const handleVerticalResizeStart = useCallback((e: ReactMouseEvent) => {
    e.preventDefault();
    isResizingVertical.current = true;
    const onMouseMove = (ev: globalThis.MouseEvent) => {
      if (!isResizingVertical.current || !rightPanelRef.current) return;
      const panelRect = rightPanelRef.current.getBoundingClientRect();
      const newHeight = Math.max(80, panelRect.bottom - ev.clientY);
      setResultsPanelHeight(newHeight);
    };
    const onMouseUp = () => {
      isResizingVertical.current = false;
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('blur', onMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    document.body.style.cursor = 'row-resize';
    document.body.style.userSelect = 'none';
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    window.addEventListener('blur', onMouseUp);
  }, []);

  // Load settings on mount
  useEffect(() => {
    window.api.getSettings().then((s) => {
      setSettings(s);
      setConnections(s.connections);
    });
  }, []);

  const appendMessage = useCallback((msg: string) => {
    setMessages((prev) => [...prev, msg]);
  }, []);

  const loadTables = useCallback(async () => {
    const res = await window.api.getTables();
    if (res.success) {
      setTables(res.tables);
    } else {
      appendMessage(`Error loading objects: ${res.error}`);
    }
  }, [appendMessage]);

  const handleConnect = useCallback(
    async (conn: ConnectionInfo) => {
      setStatusText(`Connecting to ${conn.name}...`);
      setStatusColor('yellow');

      const res = await window.api.connect(conn);
      if (res.success) {
        setConnected(true);
        setConnectedInfo(conn);
        setStatusText(`Connected to ${conn.name}`);
        setConnectionLabel(`${conn.host}:${conn.port}/${conn.database}`);
        setStatusColor('green');
        await loadTables();
      } else {
        setStatusText(`Connection failed: ${res.error}`);
        setStatusColor('red');
        alert(`Failed to connect:\n${res.error}`);
      }
    },
    [loadTables]
  );

  const handleDisconnect = useCallback(async () => {
    await window.api.disconnect();
    setConnected(false);
    setConnectedInfo(null);
    setTables([]);
    setStatusText('Disconnected');
    setConnectionLabel('Disconnected');
    setStatusColor('blue');
  }, []);

  const handleExecuteQuery = useCallback(async () => {
    const selected = editorRef.current?.getSelectedText() || '';
    const sql = (selected || queryRef.current).trim();
    if (!sql) return;

    const isConn = await window.api.isConnected();
    if (!isConn) {
      alert('Please connect to a database first.');
      return;
    }

    setStatusText('Executing query...');
    appendMessage(`-- Executing at ${new Date().toLocaleTimeString()} --\n${sql}`);

    const res = await window.api.executeQuery(sql);
    setResult(res);
    setTimerText(`${res.executionTimeMs} ms`);

    if (res.isError) {
      setStatusText(`Error: ${res.errorMessage}`);
      setStatusColor('red');
      appendMessage(`❌ Error: ${res.errorMessage}`);
      setActiveTab('messages');
    } else {
      setStatusText(res.statusMessage);
      setStatusColor('green');
      appendMessage(`✅ ${res.statusMessage} (${res.executionTimeMs} ms)`);
      if (res.columns.length > 0) {
        setActiveTab('results');
      }
    }
  }, [appendMessage]);

  const handleTableClick = useCallback((tableName: string) => {
    const parts = tableName.split('.');
    const quoted = parts.map((p) => `"${p}"`).join('.');
    setQuery(`SELECT * FROM ${quoted} LIMIT 100;`);
  }, []);

  // Connection CRUD
  const handleSaveConnection = useCallback(
    async (conn: ConnectionInfo) => {
      let updated: ConnectionInfo[];
      const idx = connections.findIndex((c) => c.id === conn.id);
      if (idx >= 0) {
        updated = [...connections];
        updated[idx] = conn;
      } else {
        updated = [...connections, conn];
      }
      setConnections(updated);
      await window.api.saveSettings({ connections: updated });
      setShowConnectionDialog(false);
      setEditingConnection(null);
    },
    [connections]
  );

  const handleDeleteConnection = useCallback(
    async (conn: ConnectionInfo) => {
      if (!confirm(`Delete connection '${conn.name}'?`)) return;
      const updated = connections.filter((c) => c.id !== conn.id);
      setConnections(updated);
      await window.api.saveSettings({ connections: updated });
    },
    [connections]
  );

  const handleEditConnection = useCallback((conn: ConnectionInfo) => {
    setEditingConnection(conn);
    setShowConnectionDialog(true);
  }, []);

  const handleCloneConnection = useCallback((conn: ConnectionInfo) => {
    const cloned: ConnectionInfo = {
      ...conn,
      id: crypto.randomUUID(),
      name: `${conn.name} (copy)`,
    };
    setEditingConnection(cloned);
    setShowConnectionDialog(true);
  }, []);

  const handleSaveSettings = useCallback(
    async (apiKey: string, model: string) => {
      await window.api.saveSettings({ deepInfraApiKey: apiKey, deepInfraModel: model });
      setSettings((prev) => (prev ? { ...prev, deepInfraApiKey: apiKey, deepInfraModel: model } : prev));
      setShowSettingsDialog(false);
      setStatusText('Settings saved.');
    },
    []
  );

  const handleOpenAi = useCallback(() => {
    if (!settings?.deepInfraApiKey) {
      alert('Please configure your DeepInfra API key in Settings first.');
      setShowSettingsDialog(true);
      return;
    }
    setShowAiDialog(true);
  }, [settings]);

  const handleOpenAiWizard = useCallback(async () => {
    if (!settings?.deepInfraApiKey) {
      alert('Please configure your DeepInfra API key in Settings first.');
      setShowSettingsDialog(true);
      return;
    }

    const selected = editorRef.current?.getSelectedText() || '';
    const sql = (selected || queryRef.current).trim();
    if (!sql) {
      setStatusText('Nothing to rewrite — enter a query first.');
      setStatusColor('yellow');
      return;
    }

    setWizardLoading(true);
    setStatusText('🪄 AI Wizard rewriting query...');
    setStatusColor('yellow');

    try {
      let schemaContext = '';
      try {
        const schemaRes = await window.api.getSchemaInfo();
        if (schemaRes.success) schemaContext = schemaRes.schema;
      } catch {}

      let systemPrompt = await window.api.aiBuildSystemPrompt(schemaContext);
      systemPrompt += `\n\nYou are now in AI Wizard mode. The user has given you a SQL query (or attempt at one). Your job is to:
1. Fix any syntax errors
2. Convert it to valid PostgreSQL if it's from another dialect
3. Optimize it if possible
4. If the input is natural language, convert it to a proper PostgreSQL query\n\nOutput ONLY the corrected/improved SQL query — no explanations, no markdown fences, just pure SQL.`;

      if (messages.length > 0) {
        const recent = messages.slice(-10).join('\n');
        systemPrompt += `\n\nRecent execution log:\n${recent}`;
      }

      const apiMessages = [
        { role: 'system' as const, content: systemPrompt },
        { role: 'user' as const, content: sql },
      ];

      const res = await window.api.aiChat(apiMessages);
      if (res.success && res.result) {
        let cleaned = res.result.trim();
        if (cleaned.toLowerCase().startsWith('```sql')) cleaned = cleaned.substring(6);
        else if (cleaned.startsWith('```')) cleaned = cleaned.substring(3);
        if (cleaned.endsWith('```')) cleaned = cleaned.substring(0, cleaned.length - 3);
        setQuery(cleaned.trim());
        setStatusText('🪄 AI Wizard applied. Press F5 or ▶ Run to execute.');
        setStatusColor('green');
      } else {
        setStatusText(`AI Wizard error: ${res.error}`);
        setStatusColor('red');
      }
    } catch (err: any) {
      setStatusText(`AI Wizard error: ${err.message}`);
      setStatusColor('red');
    }
    setWizardLoading(false);
  }, [settings, messages]);

  const handleAiInsert = useCallback((sql: string) => {
    setQuery(sql);
    setShowAiDialog(false);
    setStatusText('AI query inserted. Press F5 or ▶ Run to execute.');
  }, []);

  return (
    <div className="app">
      <Toolbar
        onRun={handleExecuteQuery}
        onNewConnection={() => {
          setEditingConnection(null);
          setShowConnectionDialog(true);
        }}
        onAiChat={handleOpenAi}
        onAiWizard={handleOpenAiWizard}
        wizardLoading={wizardLoading}
        onDisconnect={handleDisconnect}
        onSettings={() => setShowSettingsDialog(true)}
      />

      <div className="main-content">
        <Sidebar
          connections={connections}
          tables={tables}
          onConnect={handleConnect}
          onEdit={handleEditConnection}
          onDelete={handleDeleteConnection}
          onClone={handleCloneConnection}
          onTableClick={handleTableClick}
          width={sidebarWidth}
        />
        <div className="sidebar-resize-handle" onMouseDown={handleResizeStart} />

        <div className="right-panel" ref={rightPanelRef}>
          <QueryEditor ref={editorRef} value={query} onChange={setQuery} onExecute={handleExecuteQuery} />
          <div className="vertical-resize-handle" onMouseDown={handleVerticalResizeStart} />
          <ResultsPanel result={result} messages={messages} activeTab={activeTab} onTabChange={setActiveTab} height={resultsPanelHeight} />
        </div>
      </div>

      <StatusBar statusText={statusText} statusColor={statusColor} connectionLabel={connectionLabel} timerText={timerText} />

      {showConnectionDialog && (
        <ConnectionDialog
          connection={editingConnection}
          onSave={handleSaveConnection}
          onCancel={() => {
            setShowConnectionDialog(false);
            setEditingConnection(null);
          }}
        />
      )}

      {showSettingsDialog && (
        <SettingsDialog
          apiKey={settings?.deepInfraApiKey ?? ''}
          model={settings?.deepInfraModel ?? ''}
          onSave={handleSaveSettings}
          onCancel={() => setShowSettingsDialog(false)}
        />
      )}

      {showAiDialog && (
        <AiAssistDialog
          currentQuery={editorRef.current?.getSelectedText() || query}
          executionMessages={messages}
          onInsert={handleAiInsert}
          onCancel={() => setShowAiDialog(false)}
        />
      )}
    </div>
  );
}
