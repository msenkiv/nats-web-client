import { useEffect, useRef, useState } from 'react';
import JsonViewer from './JsonViewer';
import './RequestPanel.css';

export default function RequestPanel({
  subject, onSubjectChange,
  method, onMethodChange,
  body, onBodyChange,
  nestjsFormat, onNestjsFormatChange,
  timeout, onTimeoutChange,
  response, sending, onSend, connected,
}) {
  const [activeTab, setActiveTab] = useState('body');
  const [responseView, setResponseView] = useState('pretty');
  const editorRef = useRef(null);

  useEffect(() => {
    if (response) {
      setActiveTab('response');
    }
  }, [response]);

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        onSend();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onSend]);

  const formatBody = () => {
    try {
      const parsedBody = JSON.parse(body);
      onBodyChange(JSON.stringify(parsedBody, null, 2));
    } catch {
      /* JSON invalido, ignora */
    }
  };

  const handleEditorKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const textarea = e.target;
      const { selectionStart, selectionEnd, value } = textarea;
      textarea.value = value.substring(0, selectionStart) + '  ' + value.substring(selectionEnd);
      textarea.selectionStart = selectionStart + 2;
      textarea.selectionEnd = selectionStart + 2;
      onBodyChange(textarea.value);
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'F') {
      e.preventDefault();
      formatBody();
    }
  };

  const copyResponse = () => {
    const responseText = typeof response?.data === 'object'
      ? JSON.stringify(response.data, null, 2)
      : String(response?.data || response?.error || '');
    navigator.clipboard.writeText(responseText);
  };

  return (
    <div className="request-panel">
      <div className="request-bar">
        <select
          className={`method-select method-${method}`}
          value={method}
          onChange={(e) => onMethodChange(e.target.value)}
        >
          <option value="request">REQUEST</option>
          <option value="publish">PUBLISH</option>
        </select>

        <input
          type="text"
          className="subject-input"
          value={subject}
          onChange={(e) => onSubjectChange(e.target.value)}
          placeholder="Enter NATS subject..."
        />

        <button
          className="send-button"
          onClick={onSend}
          disabled={sending || !connected || !subject}
        >
          {sending ? (
            <span className="spinner" />
          ) : (
            <>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
              </svg>
              Send
            </>
          )}
        </button>
      </div>

      <div className="options-bar">
        <label className="option-check">
          <input
            type="checkbox"
            checked={nestjsFormat}
            onChange={(e) => onNestjsFormatChange(e.target.checked)}
          />
          <span className="checkmark" />
          NestJS format
        </label>

        <div className="option-field">
          <span>Timeout</span>
          <input
            type="number"
            value={timeout}
            onChange={(e) => onTimeoutChange(Number(e.target.value))}
            min={1000}
            step={1000}
          />
          <span className="option-unit">ms</span>
        </div>

        <button className="format-btn" onClick={formatBody} title="Format JSON (Ctrl+Shift+F)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 7h16M4 12h10M4 17h6" />
          </svg>
          Format
        </button>
      </div>

      <div className="panel-tabs">
        <button
          className={`ptab ${activeTab === 'body' ? 'active' : ''}`}
          onClick={() => setActiveTab('body')}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
          Body
        </button>
        <button
          className={`ptab ${activeTab === 'response' ? 'active' : ''}`}
          onClick={() => setActiveTab('response')}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          Response
          {response && (
            <span className={`ptab-dot ${response.ok ? 'ok' : 'err'}`} />
          )}
        </button>
      </div>

      <div className="panel-content">
        {activeTab === 'body' ? (
          <div className="editor-wrap">
            <textarea
              ref={editorRef}
              className="code-editor"
              value={body}
              onChange={(e) => onBodyChange(e.target.value)}
              onKeyDown={handleEditorKeyDown}
              placeholder='{ "key": "value" }'
              spellCheck={false}
            />
            <div className="editor-footer">
              <span>JSON</span>
              <span>Ctrl+Shift+F to format</span>
            </div>
          </div>
        ) : (
          <div className="response-wrap">
            {sending ? (
              <div className="response-empty">
                <div className="spinner-lg" />
                <p>Waiting for response...</p>
              </div>
            ) : response ? (
              <>
                <div className="response-header">
                  <span className={`response-badge ${response.ok ? 'ok' : 'err'}`}>
                    {response.ok ? 'SUCCESS' : 'ERROR'}
                  </span>
                  <span className="response-time">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
                    </svg>
                    {response.elapsed}ms
                  </span>
                  <div className="response-actions">
                    <button
                      className={`view-toggle ${responseView === 'pretty' ? 'active' : ''}`}
                      onClick={() => setResponseView('pretty')}
                    >
                      Pretty
                    </button>
                    <button
                      className={`view-toggle ${responseView === 'raw' ? 'active' : ''}`}
                      onClick={() => setResponseView('raw')}
                    >
                      Raw
                    </button>
                    <button className="copy-btn" onClick={copyResponse} title="Copy response">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                    </button>
                  </div>
                </div>
                <div className="response-body">
                  {response.error && !response.data ? (
                    <div className="response-error">
                      <JsonViewer data={response.error} />
                    </div>
                  ) : responseView === 'pretty' ? (
                    <JsonViewer data={response.data} />
                  ) : (
                    <pre className="raw-output">
                      {typeof response.data === 'object'
                        ? JSON.stringify(response.data, null, 2)
                        : String(response.data)}
                    </pre>
                  )}
                </div>
              </>
            ) : (
              <div className="response-empty">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--border-light)" strokeWidth="1">
                  <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                </svg>
                <p>Send a request to see the response</p>
                <span>Select a subject and click Send</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
