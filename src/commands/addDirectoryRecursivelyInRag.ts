// src/commands/addDirectoryRecursivelyInRag.ts
import * as vscode from 'vscode';
import * as path from 'path';
import * as fsp from 'fs/promises'; // fsp import edildi
import { getRagService } from '../services/ragService';
import { logError, logInfo } from '../logger';

// src/views/managementPanelView.ts dosyasından kopyalandı
// Bu fonksiyonu buraya da ekliyoruz ki bu komut da dizinleri yerel olarak işleyebilsin.
async function addDirectoryContentsRecursivelyLocally(ragService: any, collection: string, directoryPath: string, progress: vscode.Progress<{ message?: string; increment?: number }>) {
    const ignorePatterns = ['node_modules', '.git', '.vscode', 'dist', 'out', 'build', '__pycache__', '.env'];
    const allowedExtensions = ['.js', '.ts', '.jsx', '.tsx', '.py', '.go', '.rs', '.md', '.json', '.html', '.css', '.scss', '.yaml', '.yml'];

    let filesAdded = 0;
    let filesProcessed = 0;

    const traverseAndAdd = async (currentPath: string) => {
        const entries = await fsp.readdir(currentPath, { withFileTypes: true });
        for (const entry of entries) {
            const fullPath = path.join(currentPath, entry.name);

            if (entry.isDirectory()) {
                if (ignorePatterns.includes(entry.name)) {
                    logInfo(`Skipping directory: ${fullPath}`);
                    continue;
                }
                await traverseAndAdd(fullPath);
            } else if (entry.isFile()) {
                filesProcessed++;
                const fileExtension = path.extname(fullPath).toLowerCase();
                if (allowedExtensions.includes(fileExtension)) {
                    try {
                        const content = await fsp.readFile(fullPath, 'utf-8');
                        const stats = await fsp.stat(fullPath);
                        if (stats.size > 1 * 1024 * 1024) { // 1 MB'tan büyük dosyaları atla
                            logInfo(`Skipping large file (>${1}MB): ${fullPath}`);
                            progress.report({ message: `Skipping large file: ${path.basename(fullPath)}` });
                            continue;
                        }

                        await ragService.addOrUpdateDocument(collection, { id: fullPath, text: content, metadata: { filePath: fullPath, type: 'file', timestamp: new Date().toISOString() } });
                        filesAdded++;
                        logInfo(`Added file: ${fullPath} to collection ${collection}`);
                        progress.report({ message: `Adding ${path.basename(fullPath)}... Total: ${filesAdded}` });
                    } catch (fileError: any) {
                        logError(`Error adding file ${fullPath}: ${fileError.message}`);
                        progress.report({ message: `Failed: ${path.basename(fullPath)} - ${fileError.message}` });
                    }
                } else {
                    logInfo(`Skipping file (unallowed extension: ${fileExtension}): ${fullPath}`);
                }
            }
        }
    };

    await traverseAndAdd(directoryPath);
    return filesAdded;
}


export function registerAddDirectoryRecursivelyInRagCommand(context: vscode.ExtensionContext): vscode.Disposable {
    const commandName = 'codecortex.rag.addDirectoryRecursively';

    return vscode.commands.registerCommand(commandName, async () => {
        const ragService = getRagService();
        if (!ragService) { 
            vscode.window.showErrorMessage('RAG Service not initialized. Please ensure the backend is running and the extension is active.');
            return; 
        }
        // ragService'in addOrUpdateDocument metodunun varlığını kontrol et
        if (!ragService.addOrUpdateDocument) { 
             vscode.window.showErrorMessage('RAG Service is missing key functionality (addOrUpdateDocument). Please check the service implementation.');
            return; 
        }

        // 1. Kullanıcıdan dizin yolu al
        const rootFolder = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        const dirPath = await vscode.window.showInputBox({
            prompt: 'Enter the full path of the directory to scan recursively',
            value: rootFolder || '',
            title: 'Bulk Add Directory to RAG'
        });
        if (!dirPath) { return; }

        // 2. Kullanıcıdan koleksiyon adı al
        const collectionName = await vscode.window.showInputBox({
            prompt: `Enter collection name for the directory: ${path.basename(dirPath)}`,
            title: 'RAG Collection Name'
        });
        if (!collectionName) { return; }

        // 3. Tek tek dosyaları eklemek için yerel rekürsif fonksiyonu çağır
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: `RAG: Processing directory '${path.basename(dirPath)}'`,
            cancellable: false
        }, async (progress) => {
            progress.report({ message: 'Starting directory scan. This may take a while...' });
            try {
                // Değişiklik: ragService.upsertDirectory yerine yerel fonksiyonu çağırıyoruz
                const addedFilesCount = await addDirectoryContentsRecursivelyLocally(ragService, collectionName, dirPath, progress);
                vscode.window.showInformationMessage(`Bulk import complete! Added ${addedFilesCount} files to '${collectionName}'.`);
            } catch (error: any) {
                logError(`[AddDirectoryToRAG] Failed: ${error.message}`);
                vscode.window.showErrorMessage(`Failed to process directory: ${error.message}`);
            }
        });
    });
}