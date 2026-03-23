import { useRef, useEffect, useCallback } from 'react';
import { QueryResult } from '../types';

interface ResultsPanelProps {
  result: QueryResult | null;
  messages: string[];
  activeTab: 'results' | 'messages';
  onTabChange: (tab: 'results' | 'messages') => void;
  height?: number | null;
}

export default function ResultsPanel({ result, messages, activeTab, onTabChange, height }: ResultsPanelProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const exportCsv = useCallback(() => {
    if (!result || result.columns.length === 0) return;

    const escape = (val: any) => {
      if (val === null || val === undefined) return '';
      const str = String(val);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const header = result.columns.map(escape).join(',');
    const rows = result.rows.map((row) => row.map(escape).join(','));
    const csv = [header, ...rows].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `query_results_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [result]);

  const panelStyle = height ? { flex: 'none' as const, height } : undefined;

  return (
    <div className="results-panel" style={panelStyle}>
      <div className="tab-bar">
        <button
          className={`tab-btn ${activeTab === 'results' ? 'active' : ''}`}
          onClick={() => onTabChange('results')}
        >
          Results
        </button>
        <button
          className={`tab-btn ${activeTab === 'messages' ? 'active' : ''}`}
          onClick={() => onTabChange('messages')}
        >
          Messages
        </button>
        {activeTab === 'results' && result && result.columns.length > 0 && (
          <button className="tab-btn tab-btn-export" onClick={exportCsv}>
            📥 Export CSV
          </button>
        )}
      </div>

      {activeTab === 'results' && (
        <div className="results-grid-container">
          {result && result.columns.length > 0 ? (
            <table className="results-table">
              <thead>
                <tr>
                  <th className="row-number-header">#</th>
                  {result.columns.map((col, i) => (
                    <th key={i}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row, ri) => (
                  <tr key={ri}>
                    <td className="row-number">{ri + 1}</td>
                    {row.map((cell, ci) => (
                      <td key={ci} className={cell === null ? 'null-value' : ''}>
                        {cell === null ? 'NULL' : String(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-results">No results to display. Execute a query to see data here.</div>
          )}
        </div>
      )}

      {activeTab === 'messages' && (
        <div className="messages-container">
          {messages.map((msg, i) => (
            <div key={i} className="message-line">
              {msg}
            </div>
          ))}
          <div ref={messagesEndRef} />
          {messages.length === 0 && <div className="empty-results">No messages yet.</div>}
        </div>
      )}
    </div>
  );
}
