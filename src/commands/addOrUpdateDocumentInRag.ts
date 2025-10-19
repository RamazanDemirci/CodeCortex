// src/commands/addOrUpdateDocumentInRag.ts
import * as vscode from 'vscode';
import * as path from 'path';
import { getRagService } from '../services/ragService';
import { logError } from '../logger';

export function registerAddOrUpdateDocumentInRagCommand(context: vscode.ExtensionContext): vscode.Disposable {
    const commandName = 'codecortex.rag.addOrUpdateDocument';

    return vscode.commands.registerCommand(commandName, async (filePath?: string) => {
        const ragService = getRagService();
        if (!ragService) { return; }

        let targetFilePath = filePath;
        if (!targetFilePath) {
            const activeEditorPath = vscode.window.activeTextEditor?.document.uri.fsPath;
            targetFilePath = await vscode.window.showInputBox({
                prompt: 'Enter the full path of the file to add',
                value: activeEditorPath || '',
            });
        }
        
        if (!targetFilePath) { return; }

        const collectionName = await vscode.window.showInputBox({ prompt: 'Enter collection name to add this file to' });
        if (!collectionName) { return; }
        
        try {
            // Artık sadece dosya yolunu ve koleksiyon adını servise yolluyoruz.
            // Dosyayı okuma işini Python servisi yapacak.
            await ragService.addOrUpdateDocument(collectionName, {
                id: targetFilePath,
                text: '', // Text'i boş yolluyoruz, servis dosyayı kendisi okuyacak.
                metadata: { filePath: targetFilePath }
            });
            vscode.window.showInformationMessage(`Request to add '${path.basename(targetFilePath)}' to '${collectionName}' sent.`);
        } catch (error: any) {
            logError(`[AddDocToRAG] Failed: ${error.message}`);
            vscode.window.showErrorMessage(`Failed to add document: ${error.message}`);
        }
    });
}