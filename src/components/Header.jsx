import { useState } from 'react';
import './Header.css';

export default function Header({ connected, server, onConnect, onDisconnect, theme, onToggleTheme }) {
  const [url, setUrl] = useState('nats://localhost:4222');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleToggle = async () => {
    setLoading(true);
    setError('');
    if (connected) {
      await onDisconnect();
    } else {
      const result = await onConnect(url);
      if (!result.ok) {
        setError(result.error);
      }
    }
    setLoading(false);
  };

  return (
    <header className="header">
      <div className="header-brand">
        <div className="header-logo">N</div>
        <div>
          <h1>NATS Client</h1>
          <span className="header-subtitle">Microservices Debug Tool</span>
        </div>
      </div>

      <div className="header-connection">
        <div className={`status-indicator ${connected ? 'connected' : ''}`}>
          <div className="status-dot" />
          <span>{connected ? 'Connected' : 'Disconnected'}</span>
        </div>

        <input
          type="text"
          className="connection-input"
          value={connected ? server : url}
          onChange={(e) => setUrl(e.target.value)}
          disabled={connected}
          placeholder="nats://host:port"
          onKeyDown={(e) => e.key === 'Enter' && handleToggle()}
        />

        <button
          className={`btn ${connected ? 'btn-danger' : 'btn-primary'}`}
          onClick={handleToggle}
          disabled={loading}
        >
          {loading ? (
            <span className="spinner" />
          ) : connected ? 'Disconnect' : 'Connect'}
        </button>
      </div>

      {error && <div className="header-error">{error}</div>}

      <button className="theme-toggle" onClick={onToggleTheme} title="Alternar tema">
        {theme === 'dark' ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="5" />
            <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
        )}
      </button>

      <div className="header-shortcuts">
        <kbd>Ctrl</kbd>+<kbd>Enter</kbd> Send
      </div>
    </header>
  );
}
