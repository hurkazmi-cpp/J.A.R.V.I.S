import React from 'react';
import { LayoutDashboard, Cpu, Shield, Settings, Zap, User } from 'lucide-react';
import './Sidebar.css';

const Sidebar = () => {
  const menuItems = [
    { icon: <LayoutDashboard size={24} />, label: 'Overview', active: true },
    { icon: <Cpu size={24} />, label: 'System' },
    { icon: <Shield size={24} />, label: 'Security' },
    { icon: <Zap size={24} />, label: 'Energy' },
    { icon: <User size={24} />, label: 'Profile' },
    { icon: <Settings size={24} />, label: 'Settings' },
  ];

  return (
    <div className="glass sidebar">
      <div className="logo-container">
        <Zap color="white" fill="white" size={28} />
      </div>
      
      <nav className="nav-links">
        {menuItems.map((item, index) => (
          <button
            key={index}
            className={`nav-item ${item.active ? 'active' : ''}`}
          >
            {item.icon}
            <span className="tooltip">
              {item.label}
            </span>
          </button>
        ))}
      </nav>
      
      <div className="sidebar-footer">
        <button className="nav-item">
          <User size={24} />
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
