import { useState } from 'react';
import './JsonViewer.css';

function JsonNode({ name, value, depth = 0, defaultOpen = true }) {
  const [isOpen, setIsOpen] = useState(defaultOpen && depth < 3);

  if (value === null) {
    return (
      <div className="jv-line" style={{ paddingLeft: depth * 20 }}>
        {name !== undefined && <span className="jv-key">&quot;{name}&quot;</span>}
        {name !== undefined && <span className="jv-colon">: </span>}
        <span className="jv-null">null</span>
      </div>
    );
  }

  if (typeof value === 'boolean') {
    return (
      <div className="jv-line" style={{ paddingLeft: depth * 20 }}>
        {name !== undefined && <span className="jv-key">&quot;{name}&quot;</span>}
        {name !== undefined && <span className="jv-colon">: </span>}
        <span className="jv-bool">{String(value)}</span>
      </div>
    );
  }

  if (typeof value === 'number') {
    return (
      <div className="jv-line" style={{ paddingLeft: depth * 20 }}>
        {name !== undefined && <span className="jv-key">&quot;{name}&quot;</span>}
        {name !== undefined && <span className="jv-colon">: </span>}
        <span className="jv-number">{value}</span>
      </div>
    );
  }

  if (typeof value === 'string') {
    const isLongString = value.length > 200;
    const displayValue = isLongString ? value.substring(0, 200) + '...' : value;
    return (
      <div className="jv-line" style={{ paddingLeft: depth * 20 }}>
        {name !== undefined && <span className="jv-key">&quot;{name}&quot;</span>}
        {name !== undefined && <span className="jv-colon">: </span>}
        <span className="jv-string">&quot;{displayValue}&quot;</span>
        {isLongString && <span className="jv-length"> ({value.length} chars)</span>}
      </div>
    );
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return (
        <div className="jv-line" style={{ paddingLeft: depth * 20 }}>
          {name !== undefined && <span className="jv-key">&quot;{name}&quot;</span>}
          {name !== undefined && <span className="jv-colon">: </span>}
          <span className="jv-bracket">[]</span>
        </div>
      );
    }

    return (
      <div style={{ paddingLeft: depth * 20 }}>
        <button className="jv-toggle" onClick={() => setIsOpen(!isOpen)}>
          <svg className={`jv-arrow ${isOpen ? 'open' : ''}`} width="10" height="10" viewBox="0 0 10 10">
            <path d="M3 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          {name !== undefined && <span className="jv-key">&quot;{name}&quot;</span>}
          {name !== undefined && <span className="jv-colon">: </span>}
          <span className="jv-bracket">[</span>
          {!isOpen && <span className="jv-preview"> {value.length} items </span>}
          {!isOpen && <span className="jv-bracket">]</span>}
        </button>
        {isOpen && (
          <>
            {value.map((item, index) => (
              <JsonNode key={index} name={index} value={item} depth={depth + 1} defaultOpen={depth < 2} />
            ))}
            <div className="jv-line" style={{ paddingLeft: depth * 20 }}>
              <span className="jv-bracket">]</span>
            </div>
          </>
        )}
      </div>
    );
  }

  if (typeof value === 'object') {
    const objectKeys = Object.keys(value);
    if (objectKeys.length === 0) {
      return (
        <div className="jv-line" style={{ paddingLeft: depth * 20 }}>
          {name !== undefined && <span className="jv-key">&quot;{name}&quot;</span>}
          {name !== undefined && <span className="jv-colon">: </span>}
          <span className="jv-bracket">{'{}'}</span>
        </div>
      );
    }

    return (
      <div style={{ paddingLeft: depth * 20 }}>
        <button className="jv-toggle" onClick={() => setIsOpen(!isOpen)}>
          <svg className={`jv-arrow ${isOpen ? 'open' : ''}`} width="10" height="10" viewBox="0 0 10 10">
            <path d="M3 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          {name !== undefined && <span className="jv-key">&quot;{name}&quot;</span>}
          {name !== undefined && <span className="jv-colon">: </span>}
          <span className="jv-bracket">{'{'}</span>
          {!isOpen && <span className="jv-preview"> {objectKeys.length} keys </span>}
          {!isOpen && <span className="jv-bracket">{'}'}</span>}
        </button>
        {isOpen && (
          <>
            {objectKeys.map((key) => (
              <JsonNode key={key} name={key} value={value[key]} depth={depth + 1} defaultOpen={depth < 2} />
            ))}
            <div className="jv-line" style={{ paddingLeft: depth * 20 }}>
              <span className="jv-bracket">{'}'}</span>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="jv-line" style={{ paddingLeft: depth * 20 }}>
      {name !== undefined && <span className="jv-key">&quot;{name}&quot;</span>}
      {name !== undefined && <span className="jv-colon">: </span>}
      <span>{String(value)}</span>
    </div>
  );
}

export default function JsonViewer({ data }) {
  if (data === undefined || data === null) return null;

  if (typeof data === 'string') {
    try {
      const parsedData = JSON.parse(data);
      return (
        <div className="json-viewer">
          <JsonNode value={parsedData} />
        </div>
      );
    } catch {
      return <div className="json-viewer"><pre className="jv-raw">{data}</pre></div>;
    }
  }

  return (
    <div className="json-viewer">
      <JsonNode value={data} />
    </div>
  );
}
