// src/commands/removeDocumentFromRag.ts
import * as vscode from 'vscode';
import * as path from 'path';
import { getRagService } from '../services/ragService';
import { logInfo, logError } from '../logger';

export function registerRemoveDocumentFromRagCommand(context: vscode.ExtensionContext): vscode.Disposable {
    const commandName = 'codecortex.rag.removeDocument';

    return vscode.commands.registerCommand(commandName, async () => {
        logInfo('[Command] removeDocumentFromRag called.');

        // 1. RAG API istemcisini alıyoruz.
        const ragService = getRagService();
        if (!ragService) {
            vscode.window.showErrorMessage('RAG Service is not available.');
            return;
        }

        // 2. Aktif dosyanın yolunu alıyoruz.
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showWarningMessage('Please open the file you want to remove from the RAG database.');
            return;
        }
        const filePath = editor.document.uri.fsPath;
        const fileName = path.basename(filePath);

        // 3. Kullanıcıdan onay istiyoruz (Bu iyi bir kullanıcı deneyimidir).
        const userConfirmation = await vscode.window.showWarningMessage(
            `'${fileName}' will be permanently removed from ALL RAG collections. This cannot be undone.`,
            { modal: true },
            'Yes, Remove'
        );

        if (userConfirmation !== 'Yes, Remove') {
            vscode.window.showInformationMessage('Operation cancelled.');
            return;
        }

        // 4. Servisimizdeki 'removeDocument' metodunu çağırıyoruz.
        // Not: Hangi koleksiyondan sileceğimizi bilmemiz gerekiyor. Şimdilik 'project_files'
        // olarak varsayıyoruz. Daha gelişmiş bir versiyonda kullanıcıya bu da sorulabilir.
        const targetCollection = 'project_files'; // Bu varsayımı projenize göre değiştirebilirsiniz.

        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: `RAG DB: Removing ${fileName}`,
        }, async (progress) => {
            progress.report({ message: `Sending delete request to service...` });
            try {
                // Doküman ID'si olarak dosya yolunu kullanıyoruz.
                await ragService.removeDocument(targetCollection, filePath);
                vscode.window.showInformationMessage(`'${fileName}' successfully removed from the RAG database.`);
            } catch (error: any) {
                logError(`[RemoveDocFromRAG] Failed: ${error.message}`);
                vscode.window.showErrorMessage(`Failed to remove document from RAG: ${error.message}`);
            }
        });
    });
}