// src/commands/startScanCommand.ts

import * as vscode from 'vscode';
import * as path from 'path'; // path kullanımı için import gerekli
import { logInfo, logError } from '../logger';
import { SymbolGraphService } from '../services/symbolGraphService';

// Fonksiyon imzası 2. argümanı alacak şekilde güncellendi.
export function registerStartScanCommand(
    context: vscode.ExtensionContext, 
    symbolGraphService: SymbolGraphService
): vscode.Disposable {

    const commandName = 'codecortex.startRepositoryScan';

    const disposable = vscode.commands.registerCommand(commandName, async () => {
        logInfo(`[Command] '${commandName}' triggered: Repository symbol scan initiated.`);

        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders) {
            vscode.window.showErrorMessage('Please open a project folder to scan for symbols.');
            return;
        }
        const projectRoot = workspaceFolders[0];

        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: `CodeCortex: Scanning symbols in '${projectRoot.name}'`,
            cancellable: true
        }, async (progress, token) => {
            try {
                // Projedeki ilgili dosyaları bul (ör: Python, TS, JS). node_modules'ü hariç tut.
                const files = await vscode.workspace.findFiles('**/*.{py,ts,js,tsx,jsx}', '**/node_modules/**');
                
                if (files.length === 0) {
                    vscode.window.showInformationMessage('No scannable files found in the project.');
                    return;
                }
                
                logInfo(`[Scanner] Found ${files.length} files to process.`);
                const totalFiles = files.length;
                let processedFiles = 0;

                for (const file of files) {
                    if (token.isCancellationRequested) {
                        logInfo('[Scanner] Scan was cancelled by the user.');
                        break;
                    }

                    processedFiles++;
                    progress.report({ 
                        increment: 100 / totalFiles, 
                        message: `Processing ${path.basename(file.fsPath)} (${processedFiles}/${totalFiles})`
                    });

                    // Her dosya için sembol grafiği servisini çalıştır.
                    await symbolGraphService.processFile(file.fsPath);
                }

                if (token.isCancellationRequested) {
                    vscode.window.showInformationMessage('Symbol scan cancelled.');
                } else {
                    logInfo(`[Scanner] Scan complete. Processed ${processedFiles} files.`);
                    // Tarama sonrası oluşan grafiği loglayarak kontrol edelim.
                    symbolGraphService.displayGraph(); 
                    const graphSize = symbolGraphService.getGraph().nodes.size;
                    vscode.window.showInformationMessage(`Symbol scan complete. Found ${graphSize} symbols.`);
                }

            } catch (error: any) {
                logError(`[Command] Symbol scan failed: ${error.message}`);
                vscode.window.showErrorMessage(`Symbol scan failed: ${error.message}`);
            }
        });
    });

    return disposable;
}