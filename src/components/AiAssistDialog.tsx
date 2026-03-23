import { useState, useRef, useEffect, useCallback } from 'react';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface AiAssistDialogProps {
  currentQuery: string;
  executionMessages: string[];
  onInsert: (text: string) => void;
  onCancel: () => void;
}

export default function AiAssistDialog({ currentQuery, executionMessages, onInsert, onCancel }: AiAssistDialogProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Build system prompt on mount (includes schema if connected)
  useEffect(() => {
    (async () => {
      let schemaContext = '';
      try {
        const schemaRes = await window.api.getSchemaInfo();
        if (schemaRes.success) schemaContext = schemaRes.schema;
      } catch {}
      let prompt = await window.api.aiBuildSystemPrompt(schemaContext);
      if (executionMessages.length > 0) {
        const recent = executionMessages.slice(-20).join('\n');
        prompt += `\n\nRecent execution log from the user's session:\n${recent}`;
      }
      setSystemPrompt(prompt);
    })();
  }, [executionMessages]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = { role: 'user', content: text };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput('');
    setLoading(true);

    try {
      // Build full message list with system prompt
      const apiMessages: ChatMessage[] = [
        { role: 'system', content: systemPrompt },
        ...updatedMessages,
      ];

      const res = await window.api.aiChat(apiMessages);
      if (res.success && res.result) {
        setMessages((prev) => [...prev, { role: 'assistant', content: res.result! }]);
      } else {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: `Error: ${res.error || 'Unknown error'}` },
        ]);
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `Error: ${err.message}` },
      ]);
    }
    setLoading(false);
  }, [input, loading, messages, systemPrompt]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Extract SQL code blocks from a message
  const extractSqlBlocks = (content: string): string[] => {
    const blocks: string[] = [];
    const regex = /```(?:sql)?\s*\n?([\s\S]*?)```/gi;
    let match;
    while ((match = regex.exec(content)) !== null) {
      const sql = match[1].trim();
      if (sql) blocks.push(sql);
    }
    return blocks;
  };

  // Render message content with formatted code blocks
  const renderContent = (content: string) => {
    const parts: React.ReactNode[] = [];
    const regex = /```(\w*)\s*\n?([\s\S]*?)```/g;
    let lastIndex = 0;
    let match;
    let key = 0;

    while ((match = regex.exec(content)) !== null) {
      // Text before code block
      if (match.index > lastIndex) {
        parts.push(<span key={key++}>{content.slice(lastIndex, match.index)}</span>);
      }
      const code = match[2].trim();
      parts.push(
        <pre key={key++} className="chat-code-block">
          <code>{code}</code>
        </pre>
      );
      lastIndex = match.index + match[0].length;
    }

    // Remaining text
    if (lastIndex < content.length) {
      parts.push(<span key={key++}>{content.slice(lastIndex)}</span>);
    }

    return parts;
  };

  return (
    <div className="dialog-overlay" onMouseDown={onCancel}>
      <div className="dialog dialog-large" onMouseDown={(e) => e.stopPropagation()}>
        <h2 className="dialog-title">AI Assistant</h2>

        <div className="chat-messages">
          {messages.length === 0 && (
            <div className="chat-empty">
              Ask anything — SQL questions, query conversion, explanations, debugging help...
              {currentQuery && (
                <button
                  className="btn btn-secondary chat-context-btn"
                  onClick={() => setInput(`Help me with this query:\n${currentQuery}`)}
                >
                  📋 Use current query as context
                </button>
              )}
            </div>
          )}
          {messages.map((msg, i) => (
            <div key={i} className={`chat-message chat-message-${msg.role}`}>
              <div className="chat-message-role">{msg.role === 'user' ? 'You' : 'AI'}</div>
              <div className="chat-message-content">{renderContent(msg.content)}</div>
              {msg.role === 'assistant' && extractSqlBlocks(msg.content).length > 0 && (
                <div className="chat-message-actions">
                  {extractSqlBlocks(msg.content).map((sql, j) => (
                    <button
                      key={j}
                      className="btn btn-success btn-sm"
                      onClick={() => onInsert(sql)}
                    >
                      ✅ Use {extractSqlBlocks(msg.content).length > 1 ? `Query ${j + 1}` : 'Query'}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="chat-message chat-message-assistant">
              <div className="chat-message-role">AI</div>
              <div className="chat-message-content chat-typing">Thinking...</div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="chat-input-area">
          <textarea
            ref={inputRef}
            className="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question... (Enter to send, Shift+Enter for new line)"
            rows={2}
            spellCheck={false}
          />
          <button className="btn btn-primary" onClick={sendMessage} disabled={loading || !input.trim()}>
            {loading ? '...' : 'Send'}
          </button>
        </div>

        <div className="dialog-actions">
          <span className="ai-status ai-status-info">
            {messages.length > 0 ? `${messages.length} messages` : 'Start a conversation'}
          </span>
          <div className="dialog-actions-right">
            <button className="btn btn-secondary" onClick={onCancel}>Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}
