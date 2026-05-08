import React, { useState, useEffect } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import './Navbar.css';

const Navbar = ({ settings, setSettings, activeTab, setActiveTab }) => {
  const [showSettings, setShowSettings] = useState(false);
  const [tempSettings, setTempSettings] = useState(settings);
  const [availableVoices, setAvailableVoices] = useState([]);
  const [time, setTime] = useState(new Date());

  // Clock update
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch voices
  useEffect(() => {
    const fetchVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      // Only show English voices for the selector
      setAvailableVoices(voices.filter(v => v.lang.startsWith('en')));
    };

    fetchVoices();
    window.speechSynthesis.onvoiceschanged = fetchVoices;
  }, []);

  // Sync tempSettings when dropdown opens
  useEffect(() => {
    if (showSettings) setTempSettings(settings);
  }, [showSettings, settings]);

  const handleTempChange = (key, value) => {
    setTempSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    setSettings(tempSettings);
    setShowSettings(false);
  };

  return (
    <nav className="navbar">
      <div className="nav-logo-section">
        <div className="logo-dots">
          <div className="dot"></div>
          <div className="dot"></div>
          <div className="dot"></div>
        </div>
        <span className="logo-text">J.A.R.V.I.S</span>
      </div>

      <div className="nav-links-top">
        <button 
          className={`nav-link-item ${activeTab === 'HOME' ? 'active' : ''}`}
          onClick={() => setActiveTab('HOME')}
        >
          HOME
        </button>
        <button 
          className={`nav-link-item ${activeTab === 'SYSTEM' ? 'active' : ''}`}
          onClick={() => setActiveTab('SYSTEM')}
        >
          SYSTEM
        </button>
        <button 
          className={`nav-link-item ${activeTab === 'SECURITY' ? 'active' : ''}`}
          onClick={() => setActiveTab('SECURITY')}
        >
          SECURITY
        </button>

        <div className="settings-dropdown-container">
          <button
            className={`nav-link-item settings-btn ${showSettings ? 'active' : ''}`}
            onClick={() => setShowSettings(v => !v)}
          >
            SETTINGS {showSettings ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>

          {showSettings && (
            <div className="settings-panel">
              <div className="panel-header">
                <span className="panel-title">CORE CONFIGURATION</span>
              </div>

              {/* Color */}
              <div className="panel-row">
                <span className="panel-label">INTERFACE COLOR</span>
                <input
                  type="color"
                  className="color-swatch"
                  value={tempSettings.color}
                  onChange={e => handleTempChange('color', e.target.value)}
                />
              </div>

              {/* Size */}
              <div className="panel-row">
                <span className="panel-label">SPHERE SCALE</span>
                <input
                  type="range"
                  className="size-slider"
                  min="0.3"
                  max="2.5"
                  step="0.05"
                  value={tempSettings.size}
                  onChange={e => handleTempChange('size', parseFloat(e.target.value))}
                />
                <span className="panel-value">{tempSettings.size.toFixed(1)}x</span>
              </div>

              {/* Sensitivity */}
              <div className="panel-row">
                <span className="panel-label">VOICE GAIN</span>
                <input
                  type="range"
                  className="size-slider"
                  min="0.1"
                  max="0.95"
                  step="0.05"
                  value={tempSettings.sensitivity}
                  onChange={e => handleTempChange('sensitivity', parseFloat(e.target.value))}
                />
                <span className="panel-value">{(tempSettings.sensitivity * 100).toFixed(0)}%</span>
              </div>

              {/* Language */}
              <div className="panel-row">
                <span className="panel-label">INPUT LINGUA</span>
                <select 
                  className="lang-select"
                  value={tempSettings.language}
                  onChange={e => handleTempChange('language', e.target.value)}
                >
                  <option value="en-US">Audio Direct (US)</option>
                  <option value="en-GB">English (UK/JARVIS)</option>
                  <option value="ur-PK">Urdu (Pakistan)</option>
                </select>
              </div>

              {/* Native Voice Selector */}
              <div className="panel-row">
                <span className="panel-label">ACTIVE VOICE</span>
                <select 
                  className="lang-select"
                  value={tempSettings.voiceName || ''}
                  onChange={e => handleTempChange('voiceName', e.target.value)}
                >
                  <option value="">Default (Auto MCU)</option>
                  {availableVoices.map(voice => (
                    <option key={voice.name} value={voice.name}>
                      {voice.name}
                    </option>
                  ))}
                </select>
              </div>

              <button className="save-settings-btn" onClick={handleSave}>
                APPLY & SAVE CHANGES
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="nav-right">
        <div className="system-time tech-font">
          {time.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
