// src/commands/inspectRagDatabase.ts
import * as vscode from 'vscode';
import { getRagService } from '../services/ragService';
import { logInfo, logError } from '../logger';

export function registerInspectRagDatabaseCommand(context: vscode.ExtensionContext): vscode.Disposable {
    const commandName = 'codecortex.inspectRagDatabase';

    return vscode.commands.registerCommand(commandName, async () => {
        logInfo('[Command] inspectRagDatabase called.');
        
        // 1. RAG API istemcisini alıyoruz.
        const ragService = getRagService();
        if (!ragService) {
            vscode.window.showErrorMessage('RAG Service is not available.');
            return;
        }

        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: "Inspecting RAG Database...",
            cancellable: false
        }, async (progress) => {
            try {
                // 2. Servisten tüm koleksiyonları istiyoruz.
                progress.report({ message: "Listing collections..." });
                const collections = await ragService.listCollections();

                let finalReport = `RAG DATABASE STATUS REPORT\n============================\n`;
                if (collections.length === 0) {
                    finalReport += "No collections found in the database.";
                } else {
                    finalReport += `Found ${collections.length} collections: ${collections.join(', ')}\n\n`;
                }

                // 3. Her koleksiyon için dokümanları istiyoruz.
                for (const collectionName of collections) {
                    progress.report({ message: `Scanning '${collectionName}'...` });
                    const docs = await ragService.getDocuments(collectionName);
                    
                    finalReport += `--- Collection: ${collectionName} (${docs.length} docs) ---\n`;
                    if (docs.length > 0) {
                        // Gelen metadata objelerinden filePath'i alıp listeliyoruz.
                        docs.forEach((metadata: any) => {
                            finalReport += `  - ${metadata.filePath || 'N/A'}\n`;
                        });
                    } else {
                        finalReport += `  - This collection is empty.\n`;
                    }
                    finalReport += `\n`;
                }

                // 4. Sonucu yeni bir dökümanda gösteriyoruz.
                const document = await vscode.workspace.openTextDocument({ content: finalReport, language: 'markdown' });
                await vscode.window.showTextDocument(document, vscode.ViewColumn.Beside);

            } catch (error: any) {
                logError(`[InspectRAG] Failed: ${error.message}`);
                vscode.window.showErrorMessage(`Failed to inspect RAG Database: ${error.message}`);
            }
        });
    });
}