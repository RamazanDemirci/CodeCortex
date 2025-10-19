// src/commands/getFileContent.ts (PLAN YÜRÜTÜCÜYE UYUMLU DÜZELTME)

import * as vscode from 'vscode';
import * as fs from 'fs/promises';
import * as path from 'path';
import { geminiOutputChannel, logError } from '../logger';
// Geri bildirim mantığını bozmamak için, şimdilik handleLLMResponse ve callAgent kaldırıldı.

// NOT: ArchetypeKeys, handleLLMResponse ve callAgent burada kullanılmıyor,
// çünkü Tool'un görevi sadece çıktıyı döndürmektir.

export function registerGetFileContentCommand(context: vscode.ExtensionContext): vscode.Disposable {
    const commandName = 'codecortex.getFileContent';

    // Argümanlar sadece filePath içerir, çünkü userPrompt ve archetypeKey Executor'a aittir.
    const disposable = vscode.commands.registerCommand(commandName, async (args?: { filePath: string }) => {
        
        if (!args || !args.filePath) {
            logError('[GetFileContent] Command triggered with missing arguments.');
            throw new Error('getFileContent command was called without necessary filePath argument.');
        }

        const { filePath } = args;

        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders) {
            throw new Error('Please open a project folder first.');
        }
        const projectRoot = workspaceFolders[0].uri.fsPath;
        const fullPath = path.join(projectRoot, filePath);

        geminiOutputChannel.appendLine(`\n--- File Content Request: ${fullPath} ---`);

        try {
            const content = await fs.readFile(fullPath, 'utf8');
            geminiOutputChannel.appendLine(`File content successfully read.`);
            
            // DÜZELTME: Bu komut bir Tool olduğu için, okunan içeriği doğrudan döndürür.
            // Executor bu çıktıyı alıp State Manager'a kaydedecektir.
            
            // LLM'in okuduğu içeriği etiketli bir formatta görmesini sağlamak için yapılandırılmış döndürülmelidir.
            return {
                filePath: filePath,
                content: content
            };

        } catch (error: any) {
            logError(`[GetFileContent] Failed to read file: ${fullPath}. Error: ${error.message}`);
            
            // Hata durumunda, hatayı Executor'a fırlatıyoruz.
            // Executor, bu hatayı yakalayıp LLM'e bir 'systemError' FEEDBACK'i göndermelidir.
            // Bu mantık Tool'da değil, Executor'da olmalıdır.
            throw new Error(`FILE_READ_FAILED: ${error.message}. Path: ${filePath}`);
        }
    });

    return disposable; 
}