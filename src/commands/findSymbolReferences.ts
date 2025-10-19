// src/commands/findSymbolReferences.ts

import * as vscode from 'vscode';
import { logInfo, logError } from '../logger';

// Arayüzü sadeleştiriyoruz: Artık sadece 'functionName' alıyor.
interface FindReferencesArgs {
    functionName: string;
}

interface Reference {
    filePath: string;
    line: number;
    character: number;
    preview: string;
}

export function registerFindSymbolReferencesCommand(context: vscode.ExtensionContext): vscode.Disposable {
    const commandName = 'codecortex.findSymbolReferences';

    return vscode.commands.registerCommand(commandName, async (args: FindReferencesArgs): Promise<string> => {
        // Kontrolü de sadeleştiriyoruz.
        if (!args || !args.functionName) {
            throw new Error('[findSymbolReferences] Command called without functionName.');
        }

        const { functionName } = args;
        logInfo(`[Tool] findSymbolReferences called for function: '${functionName}' project-wide.`);

        const referencesByFile = new Map<string, string[]>();

        try {
            // ... (dosya arama ve bulma mantığı aynı kalır) ...
            const allPythonFiles = await vscode.workspace.findFiles('**/*.py', '{**/node_modules/**,**/venv/**}');
            logInfo(`[Tool] Searching for '${functionName}' in ${allPythonFiles.length} Python files.`);

            for (const fileUri of allPythonFiles) {
                const fileContent = await vscode.workspace.fs.readFile(fileUri);
                const contentStr = Buffer.from(fileContent).toString('utf-8');
                const lines = contentStr.split('\n');
                const regex = new RegExp(`\\b${functionName}\\b`, 'g');

                lines.forEach((lineContent, lineIndex) => {
                    if (regex.test(lineContent)) {
                        const relativePath = vscode.workspace.asRelativePath(fileUri.fsPath, false);
                        if (!referencesByFile.has(relativePath)) {
                            referencesByFile.set(relativePath, []);
                        }
                        referencesByFile.get(relativePath)!.push(
                            `${lineIndex + 1} # ${lineContent.trim()}`
                        );
                    }
                });
            }

            let payload = "";
            for (const [filePath, refLines] of referencesByFile.entries()) {
                payload += `@@ ${filePath} @@\n`;
                payload += refLines.join('\n') + '\n';
            }
            
            logInfo(`[Tool] Found references in ${referencesByFile.size} files.`);
            return payload.trim();

        } catch (error: any) {
            logError(`[findSymbolReferences] Failed during project-wide search: ${error.message}`);
            throw error;
        }
    });
}