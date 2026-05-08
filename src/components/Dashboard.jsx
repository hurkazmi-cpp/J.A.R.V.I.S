import React from 'react';
import Sidebar from './Sidebar';
import MetricCard from './MetricCard';
import { Cpu, Activity, Database, HardDrive, Bell } from 'lucide-react';
import './Dashboard.css';

const Dashboard = () => {
  const logs = [
    { time: '20:23:45', message: 'System core online.' },
    { time: '20:24:12', message: 'Primary power grid stable.' },
    { time: '20:25:01', message: 'Network firewall active.' },
    { time: '20:26:33', message: 'User MG authenticated.' },
  ];

  return (
    <div className="dashboard-container">
      <Sidebar />
      
      <main className="main-content">
        <header className="dashboard-header">
          <div>
            <h1 className="gradient-text glow-text">J.A.R.V.I.S</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
              Just A Rather Very Intelligent System
            </p>
          </div>
          
          <div className="status-badge">
            <div className="status-dot"></div>
            SYSTEM OPTIMAL
          </div>
        </header>
        
        <section className="metrics-grid">
          <MetricCard 
            title="CPU Usage" 
            value="14.2%" 
            icon={<Cpu size={20} />} 
            trend="+2.1%" 
            progress={14.2}
          />
          <MetricCard 
            title="Memory" 
            value="4.8 GB" 
            icon={<Activity size={20} />} 
            trend="-0.5%" 
            progress={30}
          />
          <MetricCard 
            title="Storage" 
            value="892 GB" 
            icon={<HardDrive size={20} />} 
            progress={82}
          />
          <MetricCard 
            title="Network" 
            value="128 MB/s" 
            icon={<Database size={20} />} 
            trend="+12.4%" 
          />
        </section>
        
        <div className="bottom-section">
          <div className="glass chart-placeholder">
            <div className="tech-font" style={{ opacity: 0.3, fontSize: '12px' }}>
              REAL-TIME ANALYTICS STREAMING...
            </div>
            {/* Visual aesthetic lines */}
            <div style={{ position: 'absolute', bottom: '20%', left: '10%', right: '10%', height: '2px', background: 'var(--accent-primary)', opacity: 0.2 }}></div>
            <div style={{ position: 'absolute', bottom: '40%', left: '20%', right: '15%', height: '2px', background: 'var(--accent-secondary)', opacity: 0.2 }}></div>
          </div>
          
          <div className="glass system-logs">
            <div className="tech-font" style={{ fontSize: '14px', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Bell size={16} color="var(--accent-primary)" />
              System Logs
            </div>
            {logs.map((log, index) => (
              <div key={index} className="log-entry">
                <span className="log-time">[{log.time}]</span>
                <span>{log.message}</span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
