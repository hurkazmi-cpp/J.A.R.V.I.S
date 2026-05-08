import React from 'react';
import './MetricCard.css';

const MetricCard = ({ title, value, icon, trend, progress }) => {
  return (
    <div className="glass metric-card glass-hover">
      <div className="metric-header">
        <div className="metric-icon">
          {icon}
        </div>
        <div className="metric-title">{title}</div>
      </div>
      
      <div className="metric-value">
        {value}
      </div>
      
      {progress !== undefined && (
        <div className="progress-bar">
          <div 
            className="progress-fill" 
            style={{ width: `${progress}%` }}
          ></div>
        </div>
      )}
      
      {trend && (
        <div className={`metric-footer ${trend.startsWith('+') ? 'trend-up' : 'trend-down'}`}>
          {trend} since last hour
        </div>
      )}
    </div>
  );
};

export default MetricCard;
