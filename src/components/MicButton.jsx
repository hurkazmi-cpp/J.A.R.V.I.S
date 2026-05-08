import React from 'react';
import { Mic, MicOff } from 'lucide-react';
import './MicButton.css';

const MicButton = ({ isActive, onClick }) => {
  return (
    <div className="mic-button-container">
      <button 
        className={`mic-button ${isActive ? 'active' : ''}`}
        onClick={onClick}
      >
        {isActive ? (
          <>
            <MicOff size={20} />
            <span>DEACTIVATE MIC</span>
          </>
        ) : (
          <>
            <Mic size={20} />
            <span>ENABLE MICROPHONE</span>
          </>
        )}
      </button>
      {isActive && <div className="mic-pulse"></div>}
    </div>
  );
};

export default MicButton;
