import React, { useState, useEffect, useRef, useCallback } from 'react'
import Navbar from './components/Navbar'
import PlasmaSphere from './components/PlasmaSphere'
import MicButton from './components/MicButton'
import StatusBar from './components/StatusBar'
import Terminal from './components/Terminal'
import WeatherPanel from './components/WeatherPanel'
import SystemTab from './components/SystemTab'
import SecurityTab from './components/SecurityTab'
import { getGroqResponseStreaming } from './services/groq'
import './App.css'

function App() {
  const [micActive, setMicActive] = useState(false);
  const [voiceLevel, setVoiceLevel] = useState(0);
  const [transcript, setTranscript] = useState([]); // array of {id, text, interim, role}
  const [isProcessing, setIsProcessing] = useState(false);
  const [settings, setSettings] = useState({
    color: '#00e5ff',
    size: 0.8,
    sensitivity: 0.15, // voice threshold/sensitivity
    language: 'en-US',
    voiceName: '' // User selected native voice
  });
  const [activeTab, setActiveTab] = useState('HOME');

  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const dataArrayRef = useRef(null);
  const animFrameRef = useRef(null);
  const recognitionRef = useRef(null);
  const transcriptIdRef = useRef(0);
  const chatHistoryRef = useRef([]);
  const processVoiceInputRef = useRef(null);
  const isProcessingRef = useRef(false);
  const jarvisSpeakingTextRef = useRef('');
  const isJarvisSpeakingRef = useRef(false);
  const lastProcessedTextRef = useRef('');

  // ── TTS Implementation (EXACT SYNC FROM JARVIS.HTML) ───────────────────
  const speak = (text) => {
    if (!text || !window.speechSynthesis) return;

    // Stop recognition to prevent Jarvis from hearing himself
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch(e) {}
    }
    
    isJarvisSpeakingRef.current = true;
    window.speechSynthesis.cancel();
    jarvisSpeakingTextRef.current = text.toLowerCase().replace(/[^a-z0-9 ]/g, '');
    
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    
    const preferredVoice = voices.find(v => 
      v.name.includes("Natural") || 
      v.name.includes("Neural") || 
      v.name.includes("Google UK English Male") ||
      v.name.includes("Microsoft James")
    ) || voices[0];
    
    if (preferredVoice) utterance.voice = preferredVoice;
    utterance.pitch = 0.9;
    utterance.rate = 1.0;

    utterance.onend = () => {
      isJarvisSpeakingRef.current = false;
      if (micActive && recognitionRef.current) {
        try { recognitionRef.current.start(); } catch(e) {}
      }
    };

    utterance.onerror = (e) => {
      isJarvisSpeakingRef.current = false;
      console.error('Speech error:', e);
      if (micActive && recognitionRef.current) {
        try { recognitionRef.current.start(); } catch(e) {}
      }
    };

    window.speechSynthesis.speak(utterance);
  };

  // Ensure voices are loaded (Chrome/Safari fix)
  useEffect(() => {
    const loadVoices = () => { window.speechSynthesis.getVoices(); };
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  // ── Groq LLM Processing ────────────────────────────────────────────────────
  const processVoiceInput = async (userInput) => {
    if (!userInput.trim() || isProcessingRef.current) return;
    
    const lowerInput = userInput.toLowerCase();
    
    const sendDirectResponse = (responseText) => {
      isProcessingRef.current = true;
      setIsProcessing(true);
      const aiMessageId = ++transcriptIdRef.current;
      setTranscript(prev => [
        ...prev,
        { id: aiMessageId, text: responseText, interim: false, role: 'assistant' }
      ]);
      chatHistoryRef.current = [...chatHistoryRef.current, { role: 'user', content: userInput }, { role: 'assistant', content: responseText }];
      speak(responseText);
      isProcessingRef.current = false;
      setIsProcessing(false);
    };

    // Intercept "Wake up Jarvis"
    const wakePhrases = ["wake up jarvis", "wakeup jarvis", "wake up, jarvis"];
    if (wakePhrases.some(phrase => lowerInput.includes(phrase))) {
      sendDirectResponse("At your service, sir, all functions have been under optimal parameters. What do you want me to do?");
      return;
    }
    
    if (lowerInput.includes("open youtube")) {
      sendDirectResponse("Opening YouTube");
      window.open("https://www.youtube.com", "_blank");
      return;
    }
    if (lowerInput.includes("open instagram")) {
      sendDirectResponse("Opening Instagram");
      window.open("https://www.instagram.com", "_blank");
      return;
    }
    if (lowerInput.includes("open facebook")) {
      sendDirectResponse("Opening Facebook");
      window.open("https://www.facebook.com", "_blank");
      return;
    }

    isProcessingRef.current = true;
    setIsProcessing(true);
    const aiMessageId = ++transcriptIdRef.current;
    
    // Add AI placeholder
    setTranscript(prev => [
      ...prev,
      { id: aiMessageId, text: '...', interim: true, role: 'assistant' }
    ]);

    const messages = [...chatHistoryRef.current, { role: 'user', content: userInput }];
    chatHistoryRef.current = messages;

    try {
      await getGroqResponseStreaming(
        messages,
        (chunk) => {
          setTranscript(prev => prev.map(line => 
            line.id === aiMessageId ? { ...line, text: chunk } : line
          ));
        },
        (fullText) => {
          setTranscript(prev => prev.map(line => 
            line.id === aiMessageId ? { ...line, text: fullText, interim: false } : line
          ));
          chatHistoryRef.current = [...chatHistoryRef.current, { role: 'assistant', content: fullText }];
          
          // Use try-finally to ensure isProcessing is always reset even if speak() throws
          try {
            speak(fullText);
          } finally {
            isProcessingRef.current = false;
            setIsProcessing(false);
          }
        }
      );
    } catch (err) {
      console.error('LLM error:', err);
      isProcessingRef.current = false;
      setIsProcessing(false);
    }
  };

  // Keep the ref updated with the latest version of the function
  useEffect(() => {
    processVoiceInputRef.current = processVoiceInput;
  }, [processVoiceInput]);

  // Update analyser smoothing when sensitivity changes
  useEffect(() => {
    if (analyserRef.current) {
      analyserRef.current.smoothingTimeConstant = settings.sensitivity;
    }
  }, [settings.sensitivity]);

  // Restart recognition if language changes while mic is active
  useEffect(() => {
    if (micActive && recognitionRef.current) {
      setTranscript(prev => [...prev, { 
        id: ++transcriptIdRef.current, 
        text: `SYSTEM: RECONFIGURING NEURAL CORE FOR ${settings.language.toUpperCase()}...`, 
        interim: false, 
        role: 'assistant' 
      }]);
      recognitionRef.current.onend = null;
      recognitionRef.current.stop();
      startRecognition();
    }
  }, [settings.language]);

  // ── Recognition Logic ──────────────────────────────────────────────────────
  const startRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = settings.language;
    recognitionRef.current = rec;

    rec.onresult = (e) => {
      let interimText = '';
      let latestFinal = '';
      
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          latestFinal = t.trim();
        } else {
          interimText += t;
        }
      }

      // ── ECHO IGNORING & INTERRUPTION LOGIC ──
      if (isJarvisSpeakingRef.current) return; // Hard block while Jarvis speaks
      
      if ((latestFinal || interimText.trim()) && window.speechSynthesis.speaking) {
        const spokenWords = jarvisSpeakingTextRef.current.split(' ');
        const transcribedWords = (latestFinal || interimText.trim()).toLowerCase().replace(/[^a-z0-9 ]/g, '').split(' ').filter(w => w);
        
        let matchCount = 0;
        transcribedWords.forEach(w => {
           if (spokenWords.includes(w)) matchCount++;
        });
        
        // If more than 40% of the words heard match what Jarvis is currently saying, it's an echo feedback loop.
        if (transcribedWords.length > 0 && (matchCount / transcribedWords.length) > 0.4) {
           return; // Ignore the echo entirely so it doesn't print to terminal or trigger Groq
        } else {
           window.speechSynthesis.cancel(); // User is genuinely interrupting with something else!
        }
      }

      setTranscript(prev => {
        // Filter out old interim user messages to keep it smooth
        const next = prev.filter(l => !l.interim || l.role === 'assistant');
        
        if (latestFinal) {
          if (latestFinal === lastProcessedTextRef.current) return prev;
          lastProcessedTextRef.current = latestFinal;
          
          const finalLine = { id: ++transcriptIdRef.current, text: latestFinal, interim: false, role: 'user' };
          if (processVoiceInputRef.current) processVoiceInputRef.current(latestFinal);
          return [...next, finalLine].slice(-50);
        }
        
        if (interimText.trim()) {
          return [...next, { id: 'interim', text: interimText.trim(), interim: true, role: 'user' }].slice(-50);
        }
        
        return next.slice(-50);
      });
    };

    rec.onerror = (e) => { 
      if (e.error !== 'no-speech' && e.error !== 'aborted') {
        console.warn('SR error:', e.error);
      }
    };
    
    rec.onend = () => {
      // Auto-restart if mic is still active and not speaking
      if (micActive && !window.speechSynthesis.speaking) {
        try { rec.start(); } catch(e) {}
      }
    };

    try { rec.start(); } catch(e) { console.error('Start rec error:', e); }
  };

  // ── Mic toggle ──────────────────────────────────────────────────────────────
  const toggleMic = async () => {
    if (micActive) {
      cancelAnimationFrame(animFrameRef.current);
      if (audioCtxRef.current) { audioCtxRef.current.close(); audioCtxRef.current = null; }
      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
      analyserRef.current = null;
      dataArrayRef.current = null;
      setMicActive(false);
      setVoiceLevel(0);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = settings.sensitivity;
      audioCtx.createMediaStreamSource(stream).connect(analyser);
      audioCtxRef.current = audioCtx;
      analyserRef.current = analyser;
      dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount);
      setMicActive(true);

      startRecognition();
    } catch (err) {
      console.error('Mic access denied:', err);
    }
  };

  // ── Volume polling ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!micActive) return;
    const tick = () => {
      if (analyserRef.current && dataArrayRef.current) {
        analyserRef.current.getByteFrequencyData(dataArrayRef.current);
        let sum = 0;
        for (let i = 0; i < dataArrayRef.current.length; i++) sum += dataArrayRef.current[i];
        
        // Apply sensitivity as a gain multiplier
        const gain = settings.sensitivity * 10.0; // amplify the signal
        const level = (sum / dataArrayRef.current.length) / 255;
        setVoiceLevel(Math.min(1.0, level * gain));
      }
      animFrameRef.current = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [micActive]);

  // ── Trackpad/scroll size sync callback (from PlasmaSphere) ─────────────────
  const handleWheelSize = useCallback((delta) => {
    setSettings(prev => ({
      ...prev,
      size: Math.min(2.5, Math.max(0.3, prev.size - delta * 0.001))
    }));
  }, []);

  return (
    <div className="app-root">
      <Navbar
        settings={settings}
        setSettings={setSettings}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      <main className="content-area">
        {activeTab === 'HOME' && (
          <>
            <StatusBar micActive={micActive} />
            <div className="scifi-overlay">
              <div className="scifi-core-link">
                <div className="link-status">
                  <div className="link-dot"></div>
                  <span>CORE LINK SECURE</span>
                </div>
                <div className="link-data">NEURAL FEED: ACTIVE</div>
              </div>
              <div className="scifi-bottom-left">
                <div className="scifi-circle"></div>
                <div className="scifi-text">SYSTEM NOMINAL</div>
                <div className="scifi-grid"></div>
              </div>
            </div>
            <WeatherPanel />
            <PlasmaSphere
              voiceLevel={voiceLevel}
              params={settings}
              onWheelSize={handleWheelSize}
            />
            <div className="wake-prompt">Say "Wake up, Jarvis"</div>
            <MicButton isActive={micActive} onClick={toggleMic} />
            <Terminal transcript={transcript} micActive={micActive} />
          </>
        )}

        {activeTab === 'SYSTEM' && <SystemTab />}
        {activeTab === 'SECURITY' && <SecurityTab />}
      </main>
    </div>
  )
}

export default App
