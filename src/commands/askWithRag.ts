// src/commands/askWithRag.ts
import * as vscode from 'vscode';
import { getRagService } from '../services/ragService';
import { logInfo, logError } from '../logger';

// Yapay zekanın bu komutu çağırırken göndereceği argümanların tipi
interface AskWithRagArgs {
    question: string;
    db_collections: string[]; 
}

// Artık RagChunk interface'ine burada doğrudan ihtiyacımız yok, çünkü ragService.query string döndürüyor.

export function registerAskWithRagCommand(context: vscode.ExtensionContext): vscode.Disposable {
    const commandName = 'codecortex.askWithRag';

    return vscode.commands.registerCommand(commandName, async (args: AskWithRagArgs): Promise<string> => {
        if (!args || !args.question || !args.db_collections || args.db_collections.length === 0) {
            throw new Error('[askWithRag] Command called without a "question" or "db_collections" parameter.');
        }

        const ragService = getRagService();
        if (!ragService) {
            const errorMessage = 'RAG Service is not available.';
            logError(`[askWithRag] ${errorMessage}`);
            return errorMessage;
        }

        const { question, db_collections } = args;
        logInfo(`[Tool] askWithRag called with question: "${question}" on collections: [${db_collections.join(', ')}]`);

        try {
            // KRİTİK DÜZELTME: relevantChunks artık string tipinde
            const relevantChunks: string = await ragService.query(db_collections[0], question, 3);

            // Loglama için doğrudan string'i kullanın
            logInfo(`::::::: Raw Relevant Chunks (summary) from RAG (in askWithRag): ${relevantChunks}`);
            
            // String'i kontrol edin: boş mu yoksa bilinen bir "no context" mesajı mı?
            if (!relevantChunks.trim() || relevantChunks.startsWith('// No relevant context found')) {
                logInfo(`[Tool] No relevant context found in collection: ${db_collections[0]}`);
                return `// No relevant context found for "${question}" in collection '${db_collections[0]}'.`; 
            }

            // Gelen string zaten API'den formatlanmış bir özet olduğu için doğrudan döndürülüyor.
            return relevantChunks; 

        } catch (error: any) {
            logError(`[askWithRag] Error during RAG query: ${error.message}`);
            return `// Error while querying RAG via askWithRag: ${error.message}`;
        }
    });
}