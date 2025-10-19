// src/services/repositoryScanner.ts

import * as vscode from 'vscode';
import { SymbolGraphService } from './symbolGraphService';
import { logInfo, logError } from '../logger';

export class RepositoryScanner {
    private graphService: SymbolGraphService;

    constructor(symbolGraphService: SymbolGraphService) {
        this.graphService = symbolGraphService;
    }

    /**
     * Tüm çalışma alanını tarar, ilgili dosyaları bulur ve işler.
     */
    public async startIndexing(): Promise<SymbolGraphService> {
        logInfo('[RepositoryScanner] Starting repository indexing...');
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders) {
            const errorMessage = 'No workspace folder open.';
            logError(`[RepositoryScanner] ${errorMessage}`);
            throw new Error(errorMessage);
        }

        // Projedeki tüm ilgili dosyaları bul (daha kapsamlı hale getirildi)
        const filesToIndex = await vscode.workspace.findFiles('**/*.{py,ts,js,tsx,jsx}', '**/node_modules/**');
        
        if (filesToIndex.length === 0) {
            logInfo('[RepositoryScanner] No relevant files found to index.');
            return this.graphService;
        }

        logInfo(`[RepositoryScanner] Found ${filesToIndex.length} files. Starting analysis...`);

        for (const fileUri of filesToIndex) {
            try {
                // Dosya içeriğini okumaya gerek yok.
                // DÜZELTİLDİ: processFile artık sadece mutlak dosya yolunu (tek argüman) alıyor.
                await this.graphService.processFile(fileUri.fsPath);
            } catch (error: any) {
                logError(`[RepositoryScanner] Failed to process file ${fileUri.fsPath}: ${error.message}`);
            }
        }

        logInfo('[RepositoryScanner] Repository indexing complete.');
        this.graphService.displayGraph(); // Sonucu göstermek için
        return this.graphService;
    }
}