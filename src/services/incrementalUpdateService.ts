// src/services/incrementalUpdateService.ts

import * as fs from 'fs/promises';
import * as path from 'path';
import * as vscode from 'vscode';
import { SymbolGraphService } from './symbolGraphService';
import { logInfo, logError } from '../logger';

export class IncrementalUpdateService {
    private graphService: SymbolGraphService;

    constructor(graphService: SymbolGraphService) {
        this.graphService = graphService;
    }

    /**
     * Değişen bir dosyayı yeniden analiz ederek graph veritabanını günceller.
     * @param relativePath Değişikliğin yapıldığı dosyanın göreli yolu.
     */
    public async updateGraphForFile(relativePath: string): Promise<void> {
        logInfo(`[IncrementalUpdater] Starting update for changed file: ${relativePath}`);

        try {
            const workspaceFolders = vscode.workspace.workspaceFolders;
            if (!workspaceFolders) throw new Error("No workspace open.");
            
            // Hem temizleme hem de işleme için mutlak dosya yolunu kullanmak daha güvenilirdir.
            const absolutePath = path.join(workspaceFolders[0].uri.fsPath, relativePath);

            // 1. Önce, bu dosyayla ilgili tüm eski veriyi veritabanından sil.
            this.graphService.clearDataForFile(absolutePath);
            logInfo(`[IncrementalUpdater] Cleared old graph data for ${absolutePath}.`);

            // 2. Dosyanın güncel içeriğini okumaya gerek yok, servis bunu kendi hallediyor.

            // 3. Dosyayı SymbolGraphService ile yeniden işle.
            // DÜZELTİLDİ: processFile artık sadece dosya yolunu (tek argüman) alıyor.
            await this.graphService.processFile(absolutePath);
            logInfo(`[IncrementalUpdater] Re-indexed ${absolutePath}. Graph is now up-to-date.`);

        } catch (error: any) {
            logError(`[IncrementalUpdater] Failed to update graph for ${relativePath}: ${error.message}`);
        }
    }
}