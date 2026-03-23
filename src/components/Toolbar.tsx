interface ToolbarProps {
  onRun: () => void;
  onNewConnection: () => void;
  onAiChat: () => void;
  onAiWizard: () => void;
  wizardLoading?: boolean;
  onDisconnect: () => void;
  onSettings: () => void;
}

export default function Toolbar({ onRun, onNewConnection, onAiChat, onAiWizard, wizardLoading, onDisconnect, onSettings }: ToolbarProps) {
  return (
    <div className="toolbar">
      <button className="toolbar-btn" onClick={onNewConnection}>
        ➕ Connection
      </button>
      <div className="toolbar-separator" />
      <button className="toolbar-btn btn-run" onClick={onRun}>
        ▶ Run
      </button>
      <button className="toolbar-btn btn-ai" onClick={onAiChat}>
        💬 AI Chat
      </button>
      <button className="toolbar-btn btn-ai-wizard" onClick={onAiWizard} disabled={wizardLoading}>
        🪄 {wizardLoading ? 'Rewriting...' : 'AI Wizard'}
      </button>
      <div className="toolbar-separator" />
      <button className="toolbar-btn btn-disconnect" onClick={onDisconnect}>
        ⏏ Disconnect
      </button>
      <div className="toolbar-spacer" />
      <button className="toolbar-btn btn-settings" onClick={onSettings}>
        ⚙ Settings
      </button>
    </div>
  );
}
