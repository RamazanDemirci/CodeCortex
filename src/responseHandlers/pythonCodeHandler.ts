// src/responseHandlers/pythonCodeHandler.ts

import * as vscode from 'vscode';
import { geminiOutputChannel } from '../logger';

/**
 * Handles an LLM Python code response. Displays the code in a new editor.
 * @param pythonCode The Python code string from the LLM.
 */
export async function handlePythonCodeResponse(pythonCode: string): Promise<void> {
    vscode.window.showInformationMessage('Gemini Python script response received. Check CodeCortex I/O Console for details.');
    const doc = await vscode.workspace.openTextDocument({ content: pythonCode, language: 'python' });
    await vscode.window.showTextDocument(doc, vscode.ViewColumn.Beside, true);
    geminiOutputChannel.appendLine(`\n--- Python Script Generated ---`);
    geminiOutputChannel.appendLine(pythonCode);
    geminiOutputChannel.show(true);
}