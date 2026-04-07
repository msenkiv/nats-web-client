import { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import RequestPanel from './components/RequestPanel';
import './App.css';

export default function App() {
  const [connected, setConnected] = useState(false);
  const [server, setServer] = useState('');
  const [subjects, setSubjects] = useState({});
  const [selectedSubject, setSelectedSubject] = useState('');
  const [body, setBody] = useState('{\n  \n}');
  const [method, setMethod] = useState('request');
  const [nestjsFormat, setNestjsFormat] = useState(true);
  const [requestTimeout, setRequestTimeout] = useState(30000);
  const [response, setResponse] = useState(null);
  const [sending, setSending] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('nats-theme') || 'dark');
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('nats-history') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('nats-theme', theme);
  }, [theme]);

  useEffect(() => {
    fetch('/api/status')
      .then((r) => r.json())
      .then((data) => {
        setConnected(data.connected);
        setServer(data.server || '');
      })
      .catch(() => {});

    fetch('/api/subjects')
      .then((r) => r.json())
      .then(setSubjects)
      .catch(() => {});
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('nats-history', JSON.stringify(history.slice(-100)));
    } catch {
      /* localStorage indisponivel */
    }
  }, [history]);

  const handleConnect = async (url) => {
    try {
      const res = await fetch('/api/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (data.ok) {
        setConnected(true);
        setServer(data.server);
      }
      return data;
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const handleDisconnect = async () => {
    await fetch('/api/disconnect', { method: 'POST' });
    setConnected(false);
    setServer('');
  };

  const handleSend = useCallback(async () => {
    if (sending || !connected || !selectedSubject) return;

    let payload;
    try {
      payload = body.trim() ? JSON.parse(body) : {};
    } catch (err) {
      setResponse({ ok: false, error: `Invalid JSON: ${err.message}`, elapsed: 0 });
      return;
    }

    setSending(true);
    setResponse(null);

    try {
      const res = await fetch(`/api/${method}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: selectedSubject,
          payload,
          timeout: requestTimeout,
          nestjsFormat,
        }),
      });
      const data = await res.json();
      const result = {
        ok: data.ok,
        data: data.data || data.raw || data.message,
        error: data.error,
        elapsed: data.elapsed || 0,
        raw: data.raw,
      };
      setResponse(result);

      setHistory((prev) => [...prev, {
        subject: selectedSubject,
        method,
        body,
        ok: data.ok,
        elapsed: data.elapsed || 0,
        time: Date.now(),
        response: result,
      }]);
    } catch (err) {
      setResponse({ ok: false, error: err.message, elapsed: 0 });
    }

    setSending(false);
  }, [sending, connected, selectedSubject, body, method, requestTimeout, nestjsFormat]);

  const handleLoadHistory = (item) => {
    setSelectedSubject(item.subject);
    setMethod(item.method);
    setBody(item.body);
    if (item.response) {
      setResponse(item.response);
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
    localStorage.removeItem('nats-history');
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <>
      <Header
        connected={connected}
        server={server}
        onConnect={handleConnect}
        onDisconnect={handleDisconnect}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
      <div className="app-main">
        <Sidebar
          subjects={subjects}
          selectedSubject={selectedSubject}
          onSelect={setSelectedSubject}
          history={history}
          onLoadHistory={handleLoadHistory}
          onClearHistory={handleClearHistory}
        />
        <RequestPanel
          subject={selectedSubject}
          onSubjectChange={setSelectedSubject}
          method={method}
          onMethodChange={setMethod}
          body={body}
          onBodyChange={setBody}
          nestjsFormat={nestjsFormat}
          onNestjsFormatChange={setNestjsFormat}
          timeout={requestTimeout}
          onTimeoutChange={setRequestTimeout}
          response={response}
          sending={sending}
          onSend={handleSend}
          connected={connected}
        />
      </div>
    </>
  );
}
