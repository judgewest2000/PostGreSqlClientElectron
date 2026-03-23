import { useState, useEffect, useCallback } from 'react';

interface AiWizardDialogProps {
  currentQuery: string;
  executionMessages: string[];
  onInsert: (text: string) => void;
  onCancel: () => void;
}

export default function AiWizardDialog({ currentQuery, executionMessages, onInsert, onCancel }: AiWizardDialogProps) {
  const [original] = useState(currentQuery);
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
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
4. If the input is natural language, convert it to a proper PostgreSQL query

Output ONLY the corrected/improved SQL query — no explanations, no markdown fences, just pure SQL.`;

        if (executionMessages.length > 0) {
          const recent = executionMessages.slice(-10).join('\n');
          systemPrompt += `\n\nRecent execution log (may contain error messages that explain what went wrong):\n${recent}`;
        }

        const messages = [
          { role: 'system' as const, content: systemPrompt },
          { role: 'user' as const, content: original },
        ];

        const res = await window.api.aiChat(messages);
        if (res.success && res.result) {
          // Strip any markdown fences the LLM might have added
          let cleaned = res.result.trim();
          if (cleaned.toLowerCase().startsWith('```sql')) cleaned = cleaned.substring(6);
          else if (cleaned.startsWith('```')) cleaned = cleaned.substring(3);
          if (cleaned.endsWith('```')) cleaned = cleaned.substring(0, cleaned.length - 3);
          setResult(cleaned.trim());
        } else {
          setError(res.error || 'Unknown error');
        }
      } catch (err: any) {
        setError(err.message);
      }
      setLoading(false);
    })();
  }, [original, executionMessages]);

  const handleAccept = useCallback(() => {
    onInsert(result);
  }, [result, onInsert]);

  return (
    <div className="dialog-overlay" onMouseDown={onCancel}>
      <div className="dialog dialog-large" onMouseDown={(e) => e.stopPropagation()}>
        <h2 className="dialog-title">🪄 AI Wizard</h2>

        <div className="wizard-panels">
          <div className="wizard-panel">
            <div className="wizard-panel-header">Original:</div>
            <pre className="wizard-code">{original || '(empty)'}</pre>
          </div>

          <div className="wizard-arrow">⬇</div>

          <div className="wizard-panel">
            <div className="wizard-panel-header wizard-panel-header-result">
              {loading ? 'Rewriting...' : error ? 'Error' : 'Improved:'}
            </div>
            {loading ? (
              <div className="wizard-loading">Analyzing and rewriting query...</div>
            ) : error ? (
              <div className="wizard-error">{error}</div>
            ) : (
              <textarea
                className="wizard-result"
                value={result}
                onChange={(e) => setResult(e.target.value)}
                spellCheck={false}
              />
            )}
          </div>
        </div>

        <div className="dialog-actions">
          <span className="ai-status ai-status-info">
            {loading ? 'Processing...' : error ? '' : 'Review the result, edit if needed, then accept.'}
          </span>
          <div className="dialog-actions-right">
            <button className="btn btn-success" onClick={handleAccept} disabled={loading || !!error}>
              ✅ Accept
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
