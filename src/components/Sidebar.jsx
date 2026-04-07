import { useState } from 'react';
import './Sidebar.css';

function getBadge(subject) {
  const lowerSubject = subject.toLowerCase();
  if (lowerSubject.startsWith('create.') || lowerSubject.startsWith('session.') || lowerSubject.startsWith('session-app.')) {
    return { cls: 'badge-post', text: 'POST' };
  }
  if (lowerSubject.startsWith('read.') || lowerSubject.startsWith('select.') || lowerSubject.startsWith('get.') || lowerSubject.startsWith('authorization.')) {
    return { cls: 'badge-get', text: 'GET' };
  }
  if (lowerSubject.startsWith('update.') || lowerSubject.startsWith('revert.') || lowerSubject.startsWith('close.') || lowerSubject.startsWith('integrate.')) {
    return { cls: 'badge-put', text: 'PUT' };
  }
  if (lowerSubject.startsWith('delete.') || lowerSubject.startsWith('cancel.')) {
    return { cls: 'badge-del', text: 'DEL' };
  }
  return { cls: 'badge-msg', text: 'MSG' };
}

function ServiceGroup({ name, items, selectedSubject, onSelect, search }) {
  const [isOpen, setIsOpen] = useState(true);

  const filteredItems = items.filter((item) =>
    item.subject.toLowerCase().includes(search) ||
    item.constant.toLowerCase().includes(search)
  );

  if (filteredItems.length === 0) return null;

  return (
    <div className="service-group">
      <button className="service-group-header" onClick={() => setIsOpen(!isOpen)}>
        <svg className={`chevron ${isOpen ? 'open' : ''}`} width="10" height="10" viewBox="0 0 10 10">
          <path d="M3 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <span className="service-name">{name}</span>
        <span className="service-count">{filteredItems.length}</span>
      </button>
      {isOpen && (
        <div className="service-items">
          {filteredItems.map((item) => {
            const badge = getBadge(item.subject);
            return (
              <button
                key={item.subject}
                className={`subject-item ${selectedSubject === item.subject ? 'active' : ''}`}
                onClick={() => onSelect(item.subject)}
                title={item.constant}
              >
                <span className={`subject-badge ${badge.cls}`}>{badge.text}</span>
                <span className="subject-name">{item.subject}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function Sidebar({ subjects, selectedSubject, onSelect, history, onLoadHistory, onClearHistory }) {
  const [activeTab, setActiveTab] = useState('subjects');
  const [search, setSearch] = useState('');

  return (
    <aside className="sidebar">
      <div className="sidebar-tabs">
        <button
          className={`stab ${activeTab === 'subjects' ? 'active' : ''}`}
          onClick={() => setActiveTab('subjects')}
        >
          Subjects
        </button>
        <button
          className={`stab ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          History
          {history.length > 0 && <span className="stab-badge">{history.length}</span>}
        </button>
      </div>

      <div className="sidebar-search">
        <svg className="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
        </svg>
        <input
          type="text"
          placeholder={activeTab === 'subjects' ? 'Filter subjects...' : 'Filter history...'}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="sidebar-body">
        {activeTab === 'subjects' ? (
          Object.entries(subjects).map(([service, items]) => (
            <ServiceGroup
              key={service}
              name={service}
              items={items}
              selectedSubject={selectedSubject}
              onSelect={onSelect}
              search={search.toLowerCase()}
            />
          ))
        ) : (
          <div className="history-list">
            {history.length > 0 && (
              <button className="history-clear" onClick={onClearHistory}>Clear all</button>
            )}
            {[...history].reverse()
              .filter((historyItem) => historyItem.subject.toLowerCase().includes(search.toLowerCase()))
              .map((item, index) => {
                const badge = getBadge(item.subject);
                return (
                  <button key={index} className="history-item" onClick={() => onLoadHistory(item)}>
                    <div className="history-top">
                      <span className={`subject-badge ${badge.cls}`}>{badge.text}</span>
                      <span className="history-subject">{item.subject}</span>
                    </div>
                    <div className="history-meta">
                      <span className={`history-status ${item.ok ? 'ok' : 'err'}`}>
                        {item.ok ? 'OK' : 'ERR'}
                      </span>
                      <span>{item.elapsed}ms</span>
                      <span>{item.method.toUpperCase()}</span>
                      <span>{new Date(item.time).toLocaleTimeString()}</span>
                    </div>
                  </button>
                );
              })}
            {history.length === 0 && (
              <div className="sidebar-empty">No history yet</div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
