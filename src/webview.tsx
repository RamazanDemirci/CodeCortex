import React, { useEffect, useState } from 'react';
import * as ReactDOM from 'react-dom';

declare function acquireVsCodeApi(): {
  postMessage: (message: any) => void;
  getState: () => any;
  setState: (state: any) => void;
};

const vscode = acquireVsCodeApi();

const App = () => {
  const [prompt, setPrompt] = useState('');
  const [response, setResponse] = useState<string | null>(null);

  const handleSubmit = () => {
    vscode.postMessage({ type: 'geminiPrompt', prompt });
    setResponse('Yanıt bekleniyor...');
  };

  // Extension'dan gelen mesajı dinle
  window.addEventListener('message', (event) => {
    const message = event.data;
    if (message.type === 'geminiResponse') {
      setResponse(message.text);
    }
  });

  return (
    <div style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <h2>CodeCortex Gemini Paneli</h2>
      <textarea
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="Gemini'ye sor..."
        rows={5}
        style={{ width: '100%', marginBottom: 10 }}
      />
      <br />
      <button onClick={handleSubmit}>Gönder</button>

      <div style={{ marginTop: 20 }}>
        <h3>Yanıt:</h3>
        <div
          style={{
            whiteSpace: 'pre-wrap',
            backgroundColor: '#f5f5f5',
            padding: 10,
            borderRadius: 5,
            border: '1px solid #ccc',
            minHeight: '100px'
          }}
        >
          {response ?? 'Henüz bir yanıt yok.'}
        </div>
      </div>
    </div>
  );
};

ReactDOM.render(<App />, document.getElementById('root'));
