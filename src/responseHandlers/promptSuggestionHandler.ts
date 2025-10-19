// src/responseHandlers/promptSuggestionHandler.ts

import * as vscode from 'vscode';
import { geminiOutputChannel } from '../logger';

/**
 * Handles an LLM prompt suggestion response. Displays it to the user and offers to copy it.
 * @param suggestedPrompt The suggested prompt text from the LLM.
 */
export async function handlePromptSuggestion(suggestedPrompt: string): Promise<void> {
    geminiOutputChannel.appendLine(`\n--- LLM Prompt Suggestion ---`);
    geminiOutputChannel.appendLine(suggestedPrompt);
    geminiOutputChannel.show(true);

    const copyOption = 'Copy Suggestion';
    const result = await vscode.window.showInformationMessage(
        `CodeCortex: LLM suggests a way to improve your prompt.`,
        copyOption
    );
    
    if (result === copyOption) {
        await vscode.env.clipboard.writeText(suggestedPrompt);
        vscode.window.showInformationMessage('Suggested prompt copied to clipboard. You can run `CodeCortex: Ask Active Archetype` again with the new prompt.');
    }
}