import React, { useState, useEffect } from 'react';
import { Cpu, Database, Globe, Layers, Activity } from 'lucide-react';
import './SystemTab.css';

const SystemTab = () => {
  const [cpuLoad, setCpuLoad] = useState(24);
  const [ramUsage, setRamUsage] = useState(42);
  const [time, setTime] = useState(new Date());

  // CPU Fluctuation
  useEffect(() => {
    const interval = setInterval(() => {
      setCpuLoad(prev => {
        const delta = (Math.random() * 6 - 3);
        const next = prev + delta;
        return Math.min(40, Math.max(15, Math.round(next)));
      });
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // Time Sync
  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const workspaces = [
    { name: 'Antigravity-Core', status: 'ACTIVE', color: '#00e5ff' },
    { name: 'Cursor-IDE', status: 'RUNNING', color: '#00ff88' },
    { name: 'Gemini-Flash-3', status: 'STANDBY', color: '#ffcc00' }
  ];

  // SVG circular path for CPU
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (cpuLoad / 100) * circumference;

  return (
    <div className="system-tab-container">
      <div className="system-grid">
        
        {/* 1. CPU/Neural Processing */}
        <div className="system-card cpu-card">
          <div className="card-header">
            <Cpu size={18} />
            <span>COGNITIVE CORE</span>
          </div>
          <div className="cpu-visual">
            <svg width="120" height="120" viewBox="0 0 100 100">
              <circle 
                cx="50" cy="50" r={radius} 
                className="cpu-bg-ring"
              />
              <circle 
                cx="50" cy="50" r={radius} 
                className="cpu-progress-ring"
                style={{ 
                  strokeDasharray: circumference,
                  strokeDashoffset: strokeDashoffset
                }}
              />
              <text x="50" y="55" className="cpu-text">{cpuLoad}%</text>
            </svg>
            <div className="cpu-label">NEURAL LOAD</div>
          </div>
        </div>

        {/* 2. Memory/RAM Allocation */}
        <div className="system-card ram-card">
          <div className="card-header">
            <Database size={18} />
            <span>MEMORY ALLOCATION</span>
          </div>
          <div className="ram-visual">
            <div className="ram-bar-container">
              {[...Array(20)].map((_, i) => (
                <div 
                  key={i} 
                  className={`ram-segment ${i < (ramUsage / 5) ? 'active' : ''}`}
                />
              ))}
            </div>
            <div className="ram-stats">
              <span>USAGE: {ramUsage}%</span>
              <span>BUFFER: 1.2 GB</span>
            </div>
          </div>
        </div>

        {/* 3. Environment Module */}
        <div className="system-card env-card">
          <div className="card-header">
            <Globe size={18} />
            <span>ENVIRONMENT MODULE</span>
          </div>
          <div className="env-content">
            <div className="env-time">
              {time.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </div>
            <div className="env-weather">
              <div className="weather-city">LAHORE // PK</div>
              <div className="weather-stats">
                <span className="sync-pulse">SYNCING...</span>
                <span>34°C / CLEAR</span>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Active Workspaces */}
        <div className="system-card workspace-card">
          <div className="card-header">
            <Layers size={18} />
            <span>ACTIVE WORKSPACES</span>
          </div>
          <div className="workspace-list">
            {workspaces.map((ws, i) => (
              <div key={i} className="workspace-item">
                <div className="ws-dot" style={{ background: ws.color }}></div>
                <span className="ws-name">{ws.name}</span>
                <span className="ws-status">{ws.status}</span>
              </div>
            ))}
          </div>
        </div>

      </div>
      
      <div className="system-footer-telemetry">
        <Activity size={14} />
        <span>NEURAL_BUS_BANDWIDTH: 1.4 TB/s</span>
        <div className="telemetry-shimmer"></div>
      </div>
    </div>
  );
};

export default SystemTab;
