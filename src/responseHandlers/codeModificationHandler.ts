// src/responseHandlers/codeModificationHandler.ts

import * as vscode from 'vscode';
import { logInfo, logError } from '../logger';
import { applyGitPatch } from '../git';

// Arayüzlerimizi daha net tanımlayalım
interface CodeModification {
    file_path: string;
    action: 'UPDATE_BY_DIFF' | 'CREATE_FILE';
    payload: string;
}

interface CodeModificationPayload {
    summary: string;
    modifications: CodeModification[];
}

/**
 * Handles a code modification request.
 * Applies the given diffs or creates files.
 * @param payload The payload containing modification details.
 * @returns A promise that resolves to `true` if all modifications were successful, `false` otherwise.
 */
export async function handleCodeModificationResponse(payload: CodeModificationPayload): Promise<boolean> {
    try {
        logInfo(`[CodeModificationHandler] Processing code modification: ${payload.summary}`);

        for (const mod of payload.modifications) {
            if (mod.action === 'UPDATE_BY_DIFF') {
                logInfo(`[CodeModificationHandler] Applying diff to ${mod.file_path}`);
                // applyGitPatch'in hata fırlatabileceğini varsayıyoruz.
                await applyGitPatch(mod.payload);
            } else {
                logError(`[CodeModificationHandler] Unsupported action: ${mod.action}`);
                // Desteklenmeyen bir eylem varsa başarısız kabul edelim.
                return false; 
            }
        }
        
        vscode.window.showInformationMessage(`CodeCortex: Code modifications applied successfully.`);
        // Tüm işlemler başarılı olursa true dön.
        return true;

    } catch (error) {
        logError(`[CodeModificationHandler] Error processing code modification response: ${error}`);
        vscode.window.showErrorMessage('Failed to apply code modifications from LLM. See logs for details.');
        // Hata durumunda false dön.
        return false;
    }
}