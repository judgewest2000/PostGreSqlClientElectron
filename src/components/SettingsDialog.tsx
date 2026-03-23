import { useState } from 'react';

interface SettingsDialogProps {
  apiKey: string;
  model: string;
  onSave: (apiKey: string, model: string) => void;
  onCancel: () => void;
}

export default function SettingsDialog({ apiKey, model, onSave, onCancel }: SettingsDialogProps) {
  const [key, setKey] = useState(apiKey);
  const [mdl, setMdl] = useState(model);

  return (
    <div className="dialog-overlay" onMouseDown={onCancel}>
      <div className="dialog" onMouseDown={(e) => e.stopPropagation()}>
        <h2 className="dialog-title">Settings</h2>

        <div className="dialog-field">
          <label>DeepInfra API Key:</label>
          <input type="password" value={key} onChange={(e) => setKey(e.target.value)} />
        </div>
        <div className="dialog-field">
          <label>Model:</label>
          <input value={mdl} onChange={(e) => setMdl(e.target.value)} />
        </div>

        <div className="dialog-actions">
          <div className="dialog-actions-right">
            <button className="btn btn-primary" onClick={() => onSave(key, mdl)}>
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
