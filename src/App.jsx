import React, { useState, useEffect, useRef } from 'react';
import {
  Globe, Upload, Download, Trash2, Send, Cpu,
  CheckCircle2, AlertCircle, Sun, Moon,
  Layers, FileText, Settings, Layout,
  Copy, RefreshCcw, Check, ArrowRight, Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import GeminiService from './services/gemini';
import { parseCSV, downloadCSV } from './utils/csv';

function App() {
  const [apiKey, setApiKey] = useState(localStorage.getItem('gemini_api_key') || '');
  const [isKeySet, setIsKeySet] = useState(!!localStorage.getItem('gemini_api_key'));
  const [activeTab, setActiveTab] = useState('single');
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');

  // Single Entity State
  const [entity, setEntity] = useState('');
  const [locale, setLocale] = useState('');
  const [entityType, setEntityType] = useState('person');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Bulk State
  const [csvData, setCsvData] = useState([]);
  const [localizedData, setLocalizedData] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);

  const gemini = apiKey ? new GeminiService(apiKey) : null;

  useEffect(() => {
    document.body.className = theme === 'light' ? 'light-theme' : '';
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');

  const handleSaveApiKey = () => {
    if (apiKey.trim()) {
      localStorage.setItem('gemini_api_key', apiKey);
      setIsKeySet(true);
    }
  };

  const handleLocalizeSingle = async () => {
    if (!entity || !locale) return;
    setLoading(true);
    try {
      const res = await gemini.localizeEntity(entity, locale, entityType);
      setResult(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    const contentToCopy = typeof text === 'object' ? JSON.stringify(text, null, 2) : text;
    navigator.clipboard.writeText(contentToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = await parseCSV(file);
      setCsvData(data);
    } catch (err) {
      alert("Invalid CSV format");
    }
  };

  const processBulk = async () => {
    if (!csvData.length || !locale) return;
    setIsProcessing(true);
    setProgress(0);
    const results = [];
    const targetLocales = locale.split(',').map(l => l.trim());
    const batchSize = 5;

    for (let i = 0; i < csvData.length; i += batchSize) {
      const batch = csvData.slice(i, i + batchSize);
      const entitiesToLocalize = batch.map(row => row.entity || Object.values(row)[0]);

      try {
        const localizedBatch = await gemini.localizeBatch(entitiesToLocalize, targetLocales);

        batch.forEach(row => {
          const original = row.entity || Object.values(row)[0];
          const localizedRow = { ...row };

          targetLocales.forEach(loc => {
            localizedRow[`localized_${loc}`] = localizedBatch[loc]?.[original] || "Error";
          });

          results.push(localizedRow);
        });
        setProgress(Math.round(((i + batch.length) / csvData.length) * 100));
      } catch (err) {
        console.error("Batch error", err);
      }
    }

    setLocalizedData(results);
    setIsProcessing(false);
  };

  if (!isKeySet) {
    return (
      <div className="app-shell" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <motion.div
          className="card"
          style={{ maxWidth: '480px', width: '100%', textAlign: 'center' }}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }}>
            <div style={{
              width: '64px', height: '64px', borderRadius: '16px',
              background: 'var(--primary-glow)', display: 'flex',
              alignItems: 'center', justifyContent: 'center'
            }}>
              <Zap size={32} color="var(--primary)" />
            </div>
          </div>
          <h1 style={{ fontSize: '2rem', marginBottom: '12px' }}>Bhashantara</h1>
          <p style={{ color: 'var(--text-muted)', marginBottom: '32px' }}>
            A world-class localization engine powered by Gemini 3.0 Flash.
            Enter your API Key to begin.
          </p>

          <div className="input-group">
            <span className="input-label">Gemini API Key</span>
            <input
              type="password"
              placeholder="AIzaSy..."
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
          </div>

          <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleSaveApiKey}>
            Initialize Engine <ArrowRight size={18} />
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px' }}>
          <div style={{
            width: '40px', height: '40px', borderRadius: '10px',
            background: 'var(--primary-glow)', display: 'flex',
            alignItems: 'center', justifyContent: 'center'
          }}>
            <Zap size={24} color="var(--primary)" />
          </div>
          <h2 style={{ fontSize: '1.25rem' }}>Bhashantara</h2>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div
            className={`nav-item ${activeTab === 'single' ? 'active' : ''}`}
            onClick={() => setActiveTab('single')}
          >
            <Layout size={20} /> Single Entity
          </div>
          <div
            className={`nav-item ${activeTab === 'bulk' ? 'active' : ''}`}
            onClick={() => setActiveTab('bulk')}
          >
            <Layers size={20} /> Bulk Processing
          </div>
        </nav>

        <div className="theme-toggle-sidebar" onClick={toggleTheme}>
          {theme === 'dark' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Sun size={18} /> <span>Light Mode</span>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Moon size={18} /> <span>Dark Mode</span>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1 style={{ fontSize: '1.5rem' }}>
            {activeTab === 'single' ? 'Entity Localization' : 'Bulk Batch Processor'}
          </h1>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)', fontWeight: 600 }}>ENGINE STATUS</span>
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--success)' }}></div>
          </div>
        </header>

        <AnimatePresence mode="wait">
          {activeTab === 'single' ? (
            <motion.div
              key="single"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="dashboard-grid"
            >
              <div className="card">
                <h3 style={{ marginBottom: '20px', fontSize: '1.1rem' }}>Configuration</h3>

                <div className="input-group">
                  <span className="input-label">Classification</span>
                  <select value={entityType} onChange={(e) => setEntityType(e.target.value)}>
                    <option value="person">Person Name</option>
                    <option value="sport event">Sport Event</option>
                    <option value="organization">Organization</option>
                    <option value="location">Location</option>
                  </select>
                </div>

                <div className="input-group">
                  <span className="input-label">English Entity</span>
                  <textarea
                    rows="3"
                    placeholder="Enter entity name..."
                    value={entity}
                    onChange={(e) => setEntity(e.target.value)}
                    style={{ resize: 'none' }}
                  />
                </div>

                <div className="input-group">
                  <span className="input-label">Target Locale</span>
                  <input
                    type="text"
                    placeholder="e.g. Japanese (Katakana)"
                    value={locale}
                    onChange={(e) => setLocale(e.target.value)}
                  />
                </div>

                <button
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: '10px' }}
                  onClick={handleLocalizeSingle}
                  disabled={loading || !entity || !locale}
                >
                  {loading ? <RefreshCcw className="loading" size={18} /> : <Zap size={18} />}
                  {loading ? 'Processing...' : 'Run Localization'}
                </button>
              </div>

              <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
                <h3 style={{ marginBottom: '16px', fontSize: '1.1rem' }}>Result</h3>
                <div className="result-display" style={{ flexGrow: 1, minHeight: '200px' }}>
                  <AnimatePresence>
                    {loading ? (
                      <motion.div
                        className="loading-shimmer"
                        style={{ width: '100%', height: '100%', borderRadius: '12px' }}
                      />
                    ) : result ? (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        style={{ width: '100%' }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%', maxHeight: '400px', overflowY: 'auto' }}>
                          {typeof result === 'string' ? (
                            <div>
                              <span style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 700, textTransform: 'uppercase' }}>Localized Output</span>
                              <div className="result-text">{result}</div>
                            </div>
                          ) : (
                            Object.entries(result).map(([loc, val]) => (
                              <div key={loc} style={{ borderBottom: '1px solid var(--glass-stroke)', paddingBottom: '12px' }}>
                                <span style={{ fontSize: '0.7rem', color: 'var(--primary)', fontWeight: 700, textTransform: 'uppercase' }}>{loc}</span>
                                <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{val}</div>
                              </div>
                            ))
                          )}
                        </div>

                        <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                          <button className="btn btn-primary" onClick={() => copyToClipboard(result)}>
                            {copied ? <Check size={18} /> : <Copy size={18} />}
                            {copied ? 'Copied' : 'Copy All'}
                          </button>
                          <button className="btn btn-ghost" onClick={() => setResult('')}>
                            Clear
                          </button>
                        </div>
                      </motion.div>
                    ) : (
                      <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-dim)' }}>
                        <Globe size={48} style={{ opacity: 0.2, marginBottom: '16px' }} />
                        <p>Waiting for input...</p>
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="bulk"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
                  <div>
                    <h3 style={{ fontSize: '1.1rem' }}>Bulk Localization</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Upload CSV and localize instantly.</p>
                  </div>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <input
                      type="file"
                      id="bulk-upload"
                      hidden
                      accept=".csv"
                      onChange={handleFileUpload}
                    />
                    <label htmlFor="bulk-upload" className="btn btn-ghost" style={{ marginBottom: 0 }}>
                      <Upload size={18} /> Select File
                    </label>
                    {csvData.length > 0 && (
                      <button className="btn btn-ghost" style={{ color: 'var(--error)' }} onClick={() => setCsvData([])}>
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                </div>

                {!csvData.length ? (
                  <div style={{
                    padding: '80px 0', border: '2px dashed var(--glass-stroke)',
                    borderRadius: '20px', textAlign: 'center'
                  }}>
                    <FileText size={48} color="var(--text-dim)" style={{ marginBottom: '16px' }} />
                    <p style={{ color: 'var(--text-muted)' }}>Drop your CSV file here to start</p>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Must contain an 'entity' column</span>
                  </div>
                ) : (
                  <div className="bulk-processor-box">
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '32px' }}>
                      <div className="input-group" style={{ marginBottom: 0 }}>
                        <span className="input-label">Target Locale</span>
                        <input
                          type="text"
                          placeholder="e.g. Japanese, Hindi, Arabic"
                          value={locale}
                          onChange={(e) => setLocale(e.target.value)}
                        />
                      </div>
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
                        <button
                          className="btn btn-primary"
                          style={{ flexGrow: 1 }}
                          onClick={processBulk}
                          disabled={isProcessing || !locale}
                        >
                          {isProcessing ? <RefreshCcw className="loading" size={18} /> : <Zap size={18} />}
                          {isProcessing ? `Processing ${progress}%` : 'Start Processing'}
                        </button>
                        {localizedData.length > 0 && (
                          <button className="btn btn-ghost" style={{ borderColor: 'var(--success)', color: 'var(--success)' }} onClick={() => downloadCSV(localizedData)}>
                            <Download size={18} /> Export
                          </button>
                        )}
                      </div>
                    </div>

                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 8px' }}>
                        <thead>
                          <tr style={{ textAlign: 'left' }}>
                            <th style={{ padding: '12px', color: 'var(--text-dim)', fontSize: '0.8rem', textTransform: 'uppercase' }}>Source Entity</th>
                            {localizedData.length > 0 && Object.keys(localizedData[0])
                              .filter(key => key.startsWith('localized_'))
                              .map(key => (
                                <th key={key} style={{ padding: '12px', color: 'var(--text-dim)', fontSize: '0.8rem', textTransform: 'uppercase' }}>
                                  {key.replace('localized_', '')}
                                </th>
                              ))
                            }
                          </tr>
                        </thead>
                        <tbody>
                          {(localizedData.length > 0 ? localizedData : csvData).slice(0, 10).map((row, i) => (
                            <tr key={i} style={{ background: 'var(--bg-main)', borderRadius: '8px' }}>
                              <td style={{ padding: '16px', borderRadius: '12px 0 0 12px', fontWeight: 500 }}>
                                {row.entity || Object.values(row)[0]}
                              </td>
                              {localizedData.length > 0 && Object.keys(row)
                                .filter(key => key.startsWith('localized_'))
                                .map(key => (
                                  <td key={key} style={{ padding: '16px', color: 'var(--secondary)', fontWeight: 600 }}>
                                    {row[key]}
                                  </td>
                                ))
                              }
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {csvData.length > 10 && (
                        <p style={{ marginTop: '20px', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-dim)' }}>
                          Previewing 10 of {csvData.length} records
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <footer style={{ marginTop: 'auto', textAlign: 'center', padding: '24px', color: 'var(--text-dim)', fontSize: '0.85rem' }}>
          Developed by Bhashantara Labs • Running on Gemini 3.0 Flash Engine
        </footer>
      </main>
    </div>
  );
}

export default App;
