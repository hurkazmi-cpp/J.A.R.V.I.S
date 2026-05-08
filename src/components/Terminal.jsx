import React, { useRef, useEffect } from 'react';
import './Terminal.css';

const Terminal = ({ transcript, micActive }) => {
  const bottomRef = useRef(null);

  // Auto-scroll to the latest line
  useEffect(() => {
    if (bottomRef.current) {
      // Use auto scroll for interim results (faster), smooth for final
      const isInterim = transcript.length > 0 && transcript[transcript.length - 1].interim;
      bottomRef.current.scrollIntoView({ behavior: isInterim ? 'auto' : 'smooth' });
    }
  }, [transcript]);

  return (
    <div className="terminal">
      <div className="terminal-header">
        <div className="terminal-dots">
          <span className="t-dot red"></span>
          <span className="t-dot yellow"></span>
          <span className="t-dot green"></span>
        </div>
        <span className="terminal-title">JARVIS // AUDIO TERMINAL</span>
        <span className={`terminal-status ${micActive ? 'ts-live' : 'ts-idle'}`}>
          {micActive ? '● REC' : '○ IDLE'}
        </span>
      </div>

      <div className="terminal-body">
        {transcript.length === 0 ? (
          <p className="terminal-placeholder">
            {micActive
              ? '_ Listening for input...'
              : '_ Enable microphone to begin dictation...'}
          </p>
        ) : (
          transcript.map((line) => (
            <div
              key={line.id}
              className={`terminal-line ${line.interim ? 'interim' : 'final'} role-${line.role}`}
            >
              <span className="t-prompt">{line.role === 'assistant' ? '[JARVIS]' : '>'}</span>
              <span className="t-text">{line.text}</span>
              {line.interim && line.role === 'user' && <span className="t-cursor">▌</span>}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};

export default Terminal;
