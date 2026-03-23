import { useRef, useEffect, useImperativeHandle, forwardRef } from 'react';

interface QueryEditorProps {
  value: string;
  onChange: (value: string) => void;
  onExecute: () => void;
}

export interface QueryEditorHandle {
  getSelectedText: () => string;
}

const QueryEditor = forwardRef<QueryEditorHandle, QueryEditorProps>(({ value, onChange, onExecute }, ref) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useImperativeHandle(ref, () => ({
    getSelectedText: () => {
      const el = textareaRef.current;
      if (!el) return '';
      const { selectionStart, selectionEnd } = el;
      if (selectionStart !== selectionEnd) {
        return el.value.substring(selectionStart, selectionEnd);
      }
      return '';
    },
  }));

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F5' || (e.ctrlKey && e.key === 'Enter')) {
        e.preventDefault();
        onExecute();
      }
    };
    const el = textareaRef.current;
    el?.addEventListener('keydown', handleKeyDown);
    return () => el?.removeEventListener('keydown', handleKeyDown);
  }, [onExecute]);

  return (
    <div className="query-editor">
      <div className="panel-header">SQL QUERY</div>
      <textarea
        ref={textareaRef}
        className="query-textarea"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Enter SQL query here... (F5 or Ctrl+Enter to execute)"
        spellCheck={false}
      />
    </div>
  );
});

export default QueryEditor;
