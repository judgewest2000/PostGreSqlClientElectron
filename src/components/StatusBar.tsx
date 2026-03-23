interface StatusBarProps {
  statusText: string;
  statusColor: 'blue' | 'green' | 'red' | 'yellow';
  connectionLabel: string;
  timerText: string;
}

const colorMap: Record<string, string> = {
  blue: '#0064b4',
  green: '#007838',
  red: '#b40000',
  yellow: '#646400',
};

export default function StatusBar({ statusText, statusColor, connectionLabel, timerText }: StatusBarProps) {
  return (
    <div className="status-bar" style={{ backgroundColor: colorMap[statusColor] }}>
      <span className="status-text">{statusText}</span>
      <span className="status-divider" />
      <span className="status-connection">{connectionLabel}</span>
      {timerText && (
        <>
          <span className="status-divider" />
          <span className="status-timer">{timerText}</span>
        </>
      )}
    </div>
  );
}
