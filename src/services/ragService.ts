// src/services/ragService.ts (Yerel Depo Entegrasyonu)

import * as vscode from 'vscode';
import { logInfo, logError } from '../logger';
import { getLocalVectorStoreInstance } from '../rag/localChromaClient'; // Yeni import

// Artık sadece yerel depoya özgü tipler kullanılacak

interface RawRagApiResponse {
    summary?: string;
}

export class RagService {
    private localStore = getLocalVectorStoreInstance();
    private static instance: RagService;

    private constructor() {}

    public static getInstance(): RagService {
        if (!RagService.instance) {
            RagService.instance = new RagService();
        }
        return RagService.instance;
    }

    public async ensureInitialized() {
        // LocalVectorStore'u başlat
        await this.localStore.initialize();
    }

    async addOrUpdateDocument(collectionName: string, document: { id: string; text: string; metadata: Record<string, any> }) {
        try {
            // CollectionName burada bir etiket olarak kalır, ancak gerçek depolama tekil (in-memory)
            const result = await this.localStore.upsert(document);

            logInfo(`[RagService] Upserted document '${document.id}' to collection '${collectionName}'.`);
            return result;
        } catch (e) {
            logError(`Error upserting document: ${e}`);
            throw new Error(`Failed to upsert document: ${e}`);
        }
    }

    async query(collectionName: string, queryText: string, topK: number = 5): Promise<string> {
        try {
            const summary = await this.localStore.query(queryText, topK);
            return summary;
        } catch (e: any) {
            logError(`Error querying collection: ${e}`);
            return "// Error querying Local RAG: " + e.message;
        }
    }

    async listCollections(): Promise<string[]> {
        // Yerel depo tekil olduğu için, sadece mevcut koleksiyon adlarını döndürürüz (hardcode veya cache'ten).
        // Ancak bu fonksiyonun amacı, web arayüzüne koleksiyon sağlamak olduğu için
        // burada mevcut arketip listesini döndürmek mantıklı olacaktır.
        // Şimdilik sadece tek bir sanal koleksiyon döndürüyoruz.
        return ["local_store_cache"]; 
    }

    async getDocuments(collectionName: string): Promise<Record<string, any>[]> {
        // Dokümanları yerel depodan al
        const ids = this.localStore.listDocumentIds();
        const documents: Record<string, any>[] = [];
        
        for (const id of ids) {
            const entry = this.localStore.getDocumentById(id);
            if (entry) {
                documents.push({
                    id: entry.id,
                    filePath: entry.metadata.filePath || entry.id,
                    text_preview: entry.text.substring(0, 100) + '...',
                    metadata: entry.metadata
                });
            }
        }
        return documents;
    }

    async removeDocument(collectionName: string, docId: string): Promise<void> {
        this.localStore.removeDocument(docId);
        logInfo(`[RagService] Deleted document '${docId}'.`);
    }
}

// ... (initializeRagService ve getRagService aynı kalır, sadece ensureInitialized çağrılır)

let ragServiceInstance: RagService | undefined;
export async function initializeRagService(context: vscode.ExtensionContext) {
    if (!ragServiceInstance) {
        ragServiceInstance = RagService.getInstance();
        await ragServiceInstance.ensureInitialized();
        logInfo('[Extension] Local RAG (Lite) service has been initialized.');
    }
}

export function getRagService(): RagService | undefined {
    return ragServiceInstance;
}