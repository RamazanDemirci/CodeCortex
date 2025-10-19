import React, { useState, useEffect } from 'react';

// Prop olarak postMessage fonksiyonunu alacak şekilde arayüzü tanımla
interface RAGSettingsProps {
    postMessage: (message: any) => void;
}

export const RAGSettings: React.FC<RAGSettingsProps> = ({ postMessage }) => {
    const [ragUrl, setRagUrl] = useState('');
    const [authToken, setAuthToken] = useState(''); // YENİ STATE

    useEffect(() => {
        postMessage({ command: 'get-rag-settings' });

        const handleMessage = (event: MessageEvent) => {
            if (event.data.command === 'update-rag-settings') {
                // YENİ: Hem URL hem de Token'ı al
                setRagUrl(event.data.payload.url || 'http://localhost:8000');
                setAuthToken(event.data.payload.authToken || '');
            }
        };
        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [postMessage]);

    const handleSave = () => {
        // YENİ: Token'ı da payload'a ekle
        postMessage({ command: 'save-rag-settings', payload: { url: ragUrl, authToken: authToken } });
    };

    return (
        <section className="section-container">
            <h2 className="section-title">RAG Servis Ayarları</h2>
            <div className="form-group">
                <label htmlFor="rag-url">Servis URL</label>
                <input id="rag-url" type="text" value={ragUrl} onChange={(e) => setRagUrl(e.target.value)} placeholder="http://localhost:8000" />
            </div>
            {/* YENİ TOKEN ALANI */}
            <div className="form-group">
                <label htmlFor="auth-token">Bearer Token (İsteğe Bağlı)</label>
                <input 
                    id="auth-token" 
                    type="password" 
                    value={authToken} 
                    onChange={(e) => setAuthToken(e.target.value)} 
                    placeholder="Eğer gerekiyorsa Bearer Token'ınızı girin" 
                />
            </div>
            <button onClick={handleSave} className="button">Ayarları Kaydet</button>
        </section>
    );
};