// src/commands/getFunctionBody.ts (Mutlak Satır Etiketli Çıktı)

import * as vscode from 'vscode';
import * as fs from 'fs/promises';
import * as path from 'path';
import { logError, logInfo } from '../logger';

/**
 * Finds and extracts the full source code of a specific function, labeling each line
 * with its absolute line number from the start of the file.
 * * @param fileContent The full content of the source file.
 * @param functionName The name of the function to extract.
 * @returns A string block where each line is prefixed with '[LineNumber] Code...', or null if not found.
 */
function findFunctionInContent(fileContent: string, functionName:string): string | null {
    const lines = fileContent.split('\n');
    let functionLines: string[] = [];
    let functionIndentation = -1;

    // Fonksiyon tanımını ve girintiyi yakala
    const functionStartRegex = new RegExp(`^(\\s*)def\\s+${functionName}\\s*\\(`, 'm');
    const match = fileContent.match(functionStartRegex);

    if (!match) {
        return null; // Fonksiyon tanımı bulunamadı
    }

    const initialIndentText = match[1] || '';
    functionIndentation = initialIndentText.length;
    
    // Fonksiyonun mutlak başlangıç satır numarasını (0-tabanlı index) bul
    let startLineIndex = -1;
    for (let i = 0; i < lines.length; i++) {
        if (lines[i].match(functionStartRegex)) {
            startLineIndex = i;
            break;
        }
    }
    
    if (startLineIndex === -1) return null;

    const labeledLines: string[] = [];
    
    for (let i = startLineIndex; i < lines.length; i++) {
        const line = lines[i];
        const lineNumber = i + 1; // 1-tabanlı numara

        // Boş satırları içeri al
        if (line.trim() === '') {
            labeledLines.push(`[${lineNumber}]`); // Boş satırları da numaralandırıyoruz
            continue;
        }

        // Fonksiyonun ilk satırını veya girintisi devam eden satırları işleme al
        const currentIndentation = line.match(/^(\s*)/)?.[1]?.length ?? 0;

        if (i === startLineIndex || currentIndentation > functionIndentation) {
            // Satırın içeriğini alın (başı ve sonu boşluksuz)
            const lineContent = line.replace(initialIndentText, '');
            labeledLines.push(`[${lineNumber}] ${line}`);
        } else {
            // Girinti azaldıysa veya fonksiyonun ana seviyesine döndüyse, dur
            // Ancak fonksiyonun hemen bitişindeki boş satırları yoksaymak için, sadece dolu satırlarda break yaparız.
            if (line.trim().length > 0) {
                 break;
            }
        }
    }

    return labeledLines.length > 0 ? labeledLines.join('\n') : null;
}


export function registerGetFunctionBodyCommand(context: vscode.ExtensionContext): vscode.Disposable {
    const commandName = 'codecortex.getFunctionBody';

    const disposable = vscode.commands.registerCommand(commandName, async (args?: { filePath: string; functionName: string; }) => {

        if (!args || !args.filePath || !args.functionName) {
            logError('[GetFunctionBody] Command triggered with missing arguments.');
            throw new Error('GetFunctionBody command was called without necessary arguments.');
        }

        const { filePath, functionName } = args;
        logInfo(`[Tool] getFunctionBody called for: ${filePath}, function: ${functionName}`);

        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders) {
            throw new Error('Please open a project folder first.');
        }
        const fullPath = path.isAbsolute(filePath) ? filePath : path.join(workspaceFolders[0].uri.fsPath, filePath);

        try {
            const fileContent = await fs.readFile(fullPath, 'utf8');
            // ÇIKTIYI Mutlak Satır Etiketli Metin olarak al
            const labeledFunctionContext = findFunctionInContent(fileContent, functionName);

            if (!labeledFunctionContext) {
                throw new Error(`Function '${functionName}' not found in file '${filePath}'.`);
            }
            
            logInfo(`[GetFunctionBody] Successfully extracted function context for '${functionName}'.`);
            
            // <<< LLM ARTIK SADECE BU ETİKETLİ METNİ ALACAK >>>
            return labeledFunctionContext;

        } catch (error: any) {
            logError(`[GetFunctionBody] Failed. Error: ${error.message}`);
            throw error;
        }
    });

    return disposable;
}