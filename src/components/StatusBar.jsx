import React, { useState, useEffect } from 'react';
import './StatusBar.css';

const STATUS_ITEMS = [
  { id: 'online',   label: 'J.A.R.V.I.S ONLINE',    color: '#00e5ff', alwaysOn: true },
  { id: 'sys',      label: 'SYSTEM READY',            color: '#00ff88', alwaysOn: true },
  { id: 'neural',   label: 'NEURAL CORE ACTIVE',      color: '#00e5ff', alwaysOn: true },
  { id: 'shield',   label: 'SHIELD ARMED',            color: '#00ff88', alwaysOn: true },
  { id: 'net',      label: 'NET LINK SECURE',         color: '#00e5ff', alwaysOn: true },
  { id: 'mic',      label: 'AUDIO INPUT',             color: '#ffcc00', alwaysOn: false, micDependent: true },
  { id: 'voice',    label: 'VOICE ANALYSIS',          color: '#ff6600', alwaysOn: false, micDependent: true },
];

const Dot = ({ color, active, fast }) => (
  <span
    className={`status-dot ${active ? (fast ? 'blink-fast' : 'blink') : 'dim'}`}
    style={{ '--dot-color': color }}
  />
);

const StatusBar = ({ micActive }) => {
  // Staggered blink cycle for non-mic items so they feel alive
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 1800);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="status-bar">
      <div className="status-bar-header">
        <span className="status-bar-title">SYS STATUS</span>
        <span className={`status-bar-badge ${micActive ? 'badge-active' : 'badge-idle'}`}>
          {micActive ? 'ACTIVE' : 'STANDBY'}
        </span>
      </div>

      <div className="status-list">
        {STATUS_ITEMS.map((item, i) => {
          const isActive = item.alwaysOn
            ? true
            : item.micDependent
              ? micActive
              : false;

          return (
            <div key={item.id} className="status-row">
              <Dot color={item.color} active={isActive} fast={item.micDependent && micActive} />
              <span
                className="status-label"
                style={{ color: isActive ? item.color : 'rgba(255,255,255,0.28)' }}
              >
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default StatusBar;
