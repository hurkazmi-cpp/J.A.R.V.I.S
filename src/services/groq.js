const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;
const API_URL = 'https://api.groq.com/openai/v1/chat/completions';

export const getGroqResponseStreaming = async (messages, onChunk, onComplete) => {
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content: `You are J.A.R.V.I.S., a highly advanced, loyal, and witty AI assistant. Your tone is professional, sophisticated, and occasionally slightly sarcastic. You are integrated into a holographic core. Keep responses concise but impactful. Address the user with respect.
            STRICT REQUIREMENT: Respond ONLY in the language requested by the user. If the user's current preference is Urdu, respond ONLY in Urdu script. If English, respond ONLY in English. 
            Do not mix languages.`
          },
          ...messages
        ],
        temperature: 0.7,
        max_tokens: 1024,
        stream: true,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Groq Response Error:', errorData);
      const msg = errorData.error?.message || `HTTP Error ${response.status}`;
      throw new Error(msg);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let fullText = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n').filter(line => line.trim() !== '');

      for (const line of lines) {
        if (line.includes('[DONE]')) continue;
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.replace('data: ', ''));
            const content = data.choices[0]?.delta?.content || '';
            fullText += content;
            if (content) onChunk(fullText);
          } catch (e) {
            console.error('Error parsing streaming chunk', e);
          }
        }
      }
    }
    if (onComplete) onComplete(fullText);
    return fullText;
  } catch (error) {
    console.error('Detailed Groq Error:', error);
    onChunk(`CORE_ERROR: ${error.message}`);
    return "Error";
  }
};
