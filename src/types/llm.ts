// LLM'e giden istekleri ve ayarları temsil eden tip
export interface LLMRequest {
    archetypeId: string;
    userInput: string;
    timestamp: number;
    ragQuery?: string; // Eğer RAG kullanılıyorsa
}

// LLM'den gelen işlenmiş yanıt verisi
export interface LLMResponseData {
    id: string; // Yanıtın benzersiz ID'si
    model: string; // Kullanılan LLM modeli (plato-2, gemini-pro vb.)
    request: LLMRequest; // Hangi isteğe karşılık geldiği
    diffContent?: string; // Eğer kod farkı (diff) ürettiyse
    outputSummary: string; // LLM'in ana çıktısının özeti
    usedContext: { // LLM'e verilen kontekst bilgileri
        files: string[];
        symbols?: string[];
    };
    tokensUsed: number;
    timestamp: number;
}

// Global Store'da saklanacak ana yapı
export interface ExtensionStore {
    lastLLMResponse?: LLMResponseData; // En son LLM yanıtını tutar
    llmHistory: LLMResponseData[]; // Tüm yanıtların geçmişi
    // ... Diğer global durumlar buraya eklenebilir (örneğin: apiKey, scanStatus)
}