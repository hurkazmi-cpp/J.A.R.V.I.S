import React, { useState, useEffect, useRef } from 'react';
import { Shield, ShieldAlert, Activity, Terminal as TerminalIcon, Fingerprint, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import './SecurityTab.css';

const SecurityTab = () => {
  const [breachMode, setBreachMode] = useState(false);
  const [logs, setLogs] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [scanComplete, setScanComplete] = useState(false);
  const [packets, setPackets] = useState(Array(15).fill(20));
  const logEndRef = useRef(null);

  // 1. Mock Traffic Generator
  useEffect(() => {
    const interval = setInterval(() => {
      setPackets(prev => {
        const nextValue = Math.floor(Math.random() * (breachMode ? 60 : 40)) + 10;
        return [...prev.slice(1), nextValue];
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [breachMode]);

  // 2. Threat Log Generator
  useEffect(() => {
    const interval = setInterval(() => {
      const ips = ['192.168.1.1', '10.0.0.45', '172.16.0.5', '203.0.113.1'];
      const randomIp = ips[Math.floor(Math.random() * ips.length)];
      const newLog = `[SEC] Packet Inspected: ${randomIp} - ${breachMode ? 'THREAT DETECTED' : 'CLEAN'}`;
      
      setLogs(prev => [...prev, newLog].slice(-20));
    }, 3000);
    return () => clearInterval(interval);
  }, [breachMode]);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // 3. Biometric Scan Handler
  const startScan = () => {
    setIsScanning(true);
    setScanComplete(false);
    setTimeout(() => {
      setIsScanning(false);
      setScanComplete(true);
    }, 2000);
  };

  const toggleBreach = () => {
    setBreachMode(!breachMode);
  };

  return (
    <div className={`security-tab-container ${breachMode ? 'breach-active' : ''}`}>
      <div className="security-grid">
        
        {/* 1. Firewall Status */}
        <div className="security-card status-card">
          <div className="card-header">
            {breachMode ? <ShieldAlert size={18} color="#ff3333" /> : <Shield size={18} />}
            <span>FIREWALL PROTOCOLS</span>
          </div>
          <div className="status-content">
            <div className={`shield-badge ${breachMode ? 'alert' : 'active'}`}>
              <Zap size={14} />
              <span>{breachMode ? 'THREAT DETECTED' : 'SHIELD: ACTIVE'}</span>
            </div>
            <button className="breach-btn" onClick={toggleBreach}>
              {breachMode ? 'TERMINATE PROTOCOL' : 'BREACH SIMULATION'}
            </button>
          </div>
        </div>

        {/* 2. Network Traffic Graph */}
        <div className="security-card traffic-card">
          <div className="card-header">
            <Activity size={18} />
            <span>NETWORK TRAFFIC // REAL-TIME</span>
          </div>
          <div className="traffic-visual">
            <div className="graph-container">
              {packets.map((val, i) => (
                <motion.div 
                  key={i}
                  className="graph-bar"
                  animate={{ height: `${val}%` }}
                  transition={{ type: 'spring', stiffness: 100 }}
                  style={{ 
                    background: breachMode ? '#ff3333' : 'var(--accent-primary)',
                    boxShadow: `0 0 10px ${breachMode ? '#ff3333' : 'var(--accent-primary)'}`
                  }}
                />
              ))}
            </div>
            <div className="graph-labels">
              <span>INBOUND: 1.4 GB/S</span>
              <span>OUTBOUND: 840 MB/S</span>
            </div>
          </div>
        </div>

        {/* 3. Threat Log Terminal */}
        <div className="security-card log-card">
          <div className="card-header">
            <TerminalIcon size={18} />
            <span>THREAT_LOG // ANALYSIS</span>
          </div>
          <div className="terminal-log">
            {logs.map((log, i) => (
              <div key={i} className={`log-line ${log.includes('THREAT') ? 'warning' : ''}`}>
                <span className="log-timestamp">{new Date().toLocaleTimeString()}</span>
                <span className="log-text">{log}</span>
              </div>
            ))}
            <div ref={logEndRef} />
          </div>
        </div>

        {/* 4. Identity Verification */}
        <div className="security-card scan-card">
          <div className="card-header">
            <Fingerprint size={18} />
            <span>BIOMETRIC AUTHENTICATION</span>
          </div>
          <div className="scan-content">
            <div className={`fingerprint-box ${isScanning ? 'scanning' : ''} ${scanComplete ? 'verified' : ''}`}>
              <Fingerprint size={60} />
              {isScanning && <div className="scan-line"></div>}
              {scanComplete && <div className="scan-overlay">ACCESS GRANTED</div>}
            </div>
            <button 
              className="scan-btn" 
              onClick={startScan}
              disabled={isScanning}
            >
              {isScanning ? 'SCANNING...' : 'INITIATE BIOMETRIC SCAN'}
            </button>
          </div>
        </div>

      </div>
      
      <AnimatePresence>
        {breachMode && (
          <motion.div 
            className="breach-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.2, 0] }}
            transition={{ repeat: Infinity, duration: 1 }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default SecurityTab;
