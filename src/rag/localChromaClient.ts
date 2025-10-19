// src/rag/localChromaClient.ts (Basitleştirilmiş Yerel Vektör Deposu)

import * as path from 'path';
import * as os from 'os';
// Çöken paketler kaldırıldı/basitleştirildi
import * as use from '@tensorflow-models/universal-sentence-encoder';
import * as tf from '@tensorflow/tfjs-node';
import { logInfo, logError } from '../logger';

// --- Basit Vektör Deposu Tipi ---
interface DocumentEntry {
    id: string;
    text: string;
    metadata: Record<string, any>;
    embedding?: number[];
}

// Kalıcı istemci yerine bellek içi depolama kullanıyoruz
class LocalVectorStore {
    private store = new Map<string, DocumentEntry>();
    private model: use.UniversalSentenceEncoder | null = null;
    
    public async initialize() {
        if (this.model) return;

        // TensorFlow backend'ini CPU'ya zorla
        tf.setBackend('cpu');
        if (tf.getBackend() !== 'cpu') {
             // Bu noktada hâlâ hata varsa, TF'yi kullanmak imkansızdır.
             throw new Error("TensorFlow CPU backend başlatılamadı. Yerel RAG imkansız.");
        }
        
        logInfo("Loading Universal Sentence Encoder model (TensorFlow)...");
        this.model = await use.load();
        logInfo("Model loaded.");
    }

    public async upsert(doc: { id: string; text: string; metadata: Record<string, any> }) {
        if (!this.model) await this.initialize();
        
        const embeddingTensor = await this.model!.embed([doc.text]);
        const embedding = embeddingTensor.arraySync()[0] as number[];

        this.store.set(doc.id, { ...doc, embedding });
        return { status: "success", id: doc.id };
    }

    public async query(queryText: string, topK: number): Promise<string> {
        if (!this.model) await this.initialize();
        
        const queryEmbeddingTensor = await this.model!.embed([queryText]);
        const queryEmbedding = queryEmbeddingTensor.arraySync()[0] as number[];

        // Basit Cosine Benzerliği Hesaplama (Çok Basitleştirilmiş)
        const entries = Array.from(this.store.values());
        
        if (entries.length === 0) return "// No relevant context found in local store.";

        const scores = entries.map(entry => {
            const similarity = calculateCosineSimilarity(queryEmbedding, entry.embedding || []);
            return { entry, similarity };
        });

        scores.sort((a, b) => b.similarity - a.similarity);

        const relevantEntries = scores.slice(0, topK).filter(s => s.similarity > 0.5); // Eşik değeri
        
        if (relevantEntries.length === 0) return "// No relevant context found with sufficient similarity.";
        
        const summaries = relevantEntries.map(s => s.entry.text.substring(0, 400) + '...');
        return summaries.join("\n\n---\n\n");
    }
    
    public listDocumentIds(): string[] {
        return Array.from(this.store.keys());
    }

    public getDocumentById(id: string): DocumentEntry | undefined {
        return this.store.get(id);
    }
    
    public removeDocument(id: string): boolean {
        return this.store.delete(id);
    }
}

// Basit Kosinüs Benzerliği Hesaplama Fonksiyonu
function calculateCosineSimilarity(vecA: number[], vecB: number[]): number {
    if (vecA.length !== vecB.length) return 0;
    
    let dotProduct = 0;
    let magnitudeA = 0;
    let magnitudeB = 0;

    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        magnitudeA += vecA[i] * vecA[i];
        magnitudeB += vecB[i] * vecB[i];
    }

    magnitudeA = Math.sqrt(magnitudeA);
    magnitudeB = Math.sqrt(magnitudeB);

    if (magnitudeA === 0 || magnitudeB === 0) return 0;

    return dotProduct / (magnitudeA * magnitudeB);
}

// Singleton Dışa Aktarma
let localStoreInstance: LocalVectorStore | undefined;
export function getLocalVectorStoreInstance(): LocalVectorStore {
    if (!localStoreInstance) {
        localStoreInstance = new LocalVectorStore();
    }
    return localStoreInstance;
}