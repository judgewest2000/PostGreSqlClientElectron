import { useState, useCallback } from 'react';
import { ConnectionInfo } from '../types';

interface SidebarProps {
  connections: ConnectionInfo[];
  tables: string[];
  onConnect: (conn: ConnectionInfo) => void;
  onEdit: (conn: ConnectionInfo) => void;
  onDelete: (conn: ConnectionInfo) => void;
  onClone: (conn: ConnectionInfo) => void;
  onTableClick: (tableName: string) => void;
  width?: number;
}

export default function Sidebar({ connections, tables, onConnect, onEdit, onDelete, onClone, onTableClick, width }: SidebarProps) {
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; conn: ConnectionInfo } | null>(null);
  const [expandedSchemas, setExpandedSchemas] = useState<Set<string>>(new Set());

  // Group tables by schema
  const grouped = tables.reduce<Record<string, string[]>>((acc, t) => {
    const [schema, ...rest] = t.split('.');
    const tableName = rest.join('.');
    if (!acc[schema]) acc[schema] = [];
    acc[schema].push(tableName);
    return acc;
  }, {});

  // Auto-expand all schemas when tables change
  useState(() => {
    setExpandedSchemas(new Set(Object.keys(grouped)));
  });

  const toggleSchema = useCallback((schema: string) => {
    setExpandedSchemas((prev) => {
      const next = new Set(prev);
      if (next.has(schema)) next.delete(schema);
      else next.add(schema);
      return next;
    });
  }, []);

  const handleContextMenu = useCallback((e: React.MouseEvent, conn: ConnectionInfo) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, conn });
  }, []);

  const closeContextMenu = useCallback(() => setContextMenu(null), []);

  return (
    <div className="sidebar" style={width ? { width } : undefined} onClick={closeContextMenu}>
      <div className="sidebar-section-header">CONNECTIONS</div>
      <div className="connections-list">
        {connections.map((conn) => (
          <div
            key={conn.id}
            className="connection-item"
            onDoubleClick={() => onConnect(conn)}
            onContextMenu={(e) => handleContextMenu(e, conn)}
          >
            {conn.name} ({conn.host}:{conn.port}/{conn.database})
          </div>
        ))}
        {connections.length === 0 && <div className="empty-hint">No connections. Click ➕ to add one.</div>}
      </div>

      <div className="sidebar-section-header">DATABASE OBJECTSSs</div>
      <div className="objects-tree">
        {Object.entries(grouped).map(([schema, schemaTables]) => (
          <div key={schema} className="tree-schema">
            <div className="tree-schema-label" onClick={() => toggleSchema(schema)}>
              <span className="tree-toggle">{expandedSchemas.has(schema) ? '▼' : '▶'}</span>
              📁 {schema}
            </div>
            {expandedSchemas.has(schema) &&
              schemaTables.map((table) => (
                <div key={table} className="tree-table" onDoubleClick={() => onTableClick(`${schema}.${table}`)}>
                  📋 {table}
                </div>
              ))}
          </div>
        ))}
        {tables.length === 0 && <div className="empty-hint">Connect to see objects.</div>}
      </div>

      {contextMenu && (
        <div
          className="context-menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="context-menu-item"
            onClick={() => {
              onConnect(contextMenu.conn);
              closeContextMenu();
            }}
          >
            Connect
          </div>
          <div
            className="context-menu-item"
            onClick={() => {
              onEdit(contextMenu.conn);
              closeContextMenu();
            }}
          >
            Edit
          </div>
          <div
            className="context-menu-item"
            onClick={() => {
              onClone(contextMenu.conn);
              closeContextMenu();
            }}
          >
            Clone
          </div>
          <div
            className="context-menu-item context-menu-danger"
            onClick={() => {
              onDelete(contextMenu.conn);
              closeContextMenu();
            }}
          >
            Delete
          </div>
        </div>
      )}
    </div>
  );
}
