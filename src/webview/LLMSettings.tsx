// src/views/LLMSettings.tsx (Endpoint Alanı Her Zaman Görünür Hâle Getirildi)

import React, { useState, useEffect } from 'react';

interface LLMSettingsProps {
    postMessage: (message: any) => void;
}

interface LLMState {
    provider: string;
    apiKeys: { [key: string]: string };
    agentEndpoint: string;
}

export const LLMSettings: React.FC<LLMSettingsProps> = ({ postMessage }) => {
    const [state, setState] = useState<LLMState>({
        provider: 'Gemini',
        apiKeys: { Gemini: '', OpenAI: '' },
        agentEndpoint: '', 
    });

    useEffect(() => {
        postMessage({ command: 'get-llm-settings' });

        const handleMessage = (event: MessageEvent) => {
            if (event.data.command === 'update-llm-settings') {
                const payload = event.data.payload;
                setState({
                    provider: payload.provider || 'Gemini',
                    apiKeys: payload.apiKeys || { Gemini: '', OpenAI: '' },
                    agentEndpoint: payload.agentEndpoint || '', 
                });
            }
        };
        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [postMessage]);

    const handleProviderChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setState(s => ({ ...s, provider: e.target.value }));
    };

    const handleApiKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setState(s => ({ ...s, apiKeys: { ...s.apiKeys, [s.provider]: e.target.value } }));
    };
    
    const handleEndpointChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setState(s => ({ ...s, agentEndpoint: e.target.value }));
    };
    
    const handleSave = () => {
        postMessage({ 
            command: 'save-llm-settings', 
            payload: { 
                provider: state.provider, 
                apiKey: state.apiKeys[state.provider] || '',
                agentEndpoint: state.agentEndpoint
            } 
        });
    };

    return (
        <section className="section-container">
            <h2 className="section-title">LLM Agent Ayarları</h2>
            <div className="form-group">
                <label htmlFor="llm-provider">LLM Sağlayıcı</label>
                <select id="llm-provider" value={state.provider} onChange={handleProviderChange}>
                    <option value="Gemini">Gemini</option>
                    <option value="OpenAI">OpenAI</option>
                </select>
            </div>
            
            {/* ENDPOINT ALANI: KOŞULSUZ RENDER EDİLİYOR */}
            <div className="form-group">
                <label htmlFor="agent-endpoint">LLM Agent Endpoint URL</label>
                <input 
                    id="agent-endpoint" 
                    type="text" 
                    value={state.agentEndpoint} 
                    onChange={handleEndpointChange} 
                    placeholder="Örn: https://api.openai.com/ veya Yerel Sunucu URL'si"
                />
            </div>
            {/* ENDPOINT ALANI BİTİŞ */}
            
            <div className="form-group">
                <label htmlFor="api-key">{state.provider} API Anahtarı</label>
                <input 
                    id="api-key" 
                    type="password" 
                    value={state.apiKeys[state.provider] || ''} 
                    onChange={handleApiKeyChange} 
                    placeholder={`${state.provider} API anahtarınızı girin`} 
                />
            </div>
            <button onClick={handleSave} className="button">Ayarları Kaydet</button>
        </section>
    );
};