// src/commands/getSymbolsForFile.ts

import * as vscode from 'vscode';
import * as path from 'path';
import { logInfo, logError } from '../logger';
import { SymbolGraphService } from '../services/symbolGraphService';
import { SymbolNode } from '../types/symbolGraph'; // SymbolNode tipini import ettiğinizden emin olun

/**
 * 'codecortex.getSymbolsForFile' komutunu kaydeder.
 * Bu komut, belirtilen veya aktif olan dosyadaki tüm kod sembollerini
 * (fonksiyonlar, sınıflar, değişkenler vb.) listeler.
 */
export function registerGetSymbolsForFileCommand(context: vscode.ExtensionContext): vscode.Disposable {
    const commandName = 'codecortex.getSymbolsForFile';

    // Komut, bir dosya yolu argümanı alabilir veya aktif editörü kullanır.
    const commandHandler = async (filePath?: string) => {
        logInfo(`[Command] getSymbolsForFile called for: ${filePath || 'active editor'}`);

        let targetFilePath: string | undefined = filePath;

        // Eğer dışarıdan bir dosya yolu verilmediyse, aktif editörü kullan.
        if (!targetFilePath) {
            const editor = vscode.window.activeTextEditor;
            if (editor) {
                targetFilePath = editor.document.uri.fsPath;
            } else {
                vscode.window.showWarningMessage('Sembolleri listelemek için lütfen bir dosya açın.');
                return; // Komutu sonlandır
            }
        }
        
        if (!targetFilePath) {
            logError('[getSymbolsForFile] Hedef dosya yolu belirlenemedi.');
            return;
        }

        try {
            // Singleton servis örneğini al
            const symbolGraphService = SymbolGraphService.getInstance();
            const symbols: SymbolNode[] = symbolGraphService.getSymbolsForFile(targetFilePath);

            if (symbols.length === 0) {
                vscode.window.showInformationMessage(`'${path.basename(targetFilePath)}' içinde sembol bulunamadı.`);
                return `// No symbols found in ${targetFilePath}`;
            }

            // Sembolleri hem insan hem de yapay zeka için okunabilir bir formata dönüştür
            const formattedSymbols = symbols
                .map(s => `[${s.type}] ${s.name} (Line: ${s.position.start.line + 1})`)
                .join('\n');

            const reportContent = `Symbols in ${path.basename(targetFilePath)}:\n\n${formattedSymbols}`;

            // Manuel testler için sonucu yeni bir dökümanda göster
            const document = await vscode.workspace.openTextDocument({ content: reportContent, language: 'plaintext' });
            await vscode.window.showTextDocument(document, vscode.ViewColumn.Beside);
            
            // Programatik kullanım için formatlanmış string'i döndür
            return formattedSymbols;

        } catch (error: any) {
            logError(`[getSymbolsForFile] Error: ${error.message}`);
            vscode.window.showErrorMessage(`Semboller alınırken bir hata oluştu: ${error.message}`);
        }
    };

    return vscode.commands.registerCommand(commandName, commandHandler);
}