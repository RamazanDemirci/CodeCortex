// src/responseHandlers/userApprovalManager.ts

import * as vscode from 'vscode';
import { geminiOutputChannel } from '../logger';

interface UserApprovalResult {
    confirmed: boolean;
    autoApprove: boolean;
}

/**
 * Prompts the user for approval for an automated action.
 * @param action The action requested by the LLM (e.g., 'getFileContent').
 * @param reason The reason provided by the LLM for the action.
 * @param iteration The current iteration count in the auto-request loop.
 * @param maxIterations The maximum allowed iterations for the loop.
 * @param currentAutoApproveMode The current state of auto-approval.
 * @returns A UserApprovalResult indicating if confirmed and if auto-approve mode should be enabled.
 */
export async function requestUserApproval(
    action: string,
    reason: string,
    iteration: number,
    maxIterations: number,
    currentAutoApproveMode: boolean
): Promise<UserApprovalResult> {
    if (currentAutoApproveMode) {
        vscode.window.setStatusBarMessage(`$(sync) CodeCortex: Auto-approving action... (${action})`, 2000);
        return { confirmed: true, autoApprove: true };
    }

    const approvalResult = await vscode.window.showInformationMessage(
        `CodeCortex: LLM wants to perform an action. (${action}) [${reason}]\nApprove? (Iteration: ${iteration}/${maxIterations})`,
        { modal: true },
        'Yes (Continue)',
        'Auto-Approve All',
        'No (Stop)'
    );

    if (approvalResult === 'Yes (Continue)') {
        return { confirmed: true, autoApprove: false };
    } else if (approvalResult === 'Auto-Approve All') {
        return { confirmed: true, autoApprove: true };
    } else {
        vscode.window.showWarningMessage('CodeCortex: LLM request denied by user. Operation stopped.');
        geminiOutputChannel.appendLine(`User denial: LLM request '${action}' stopped.`);
        return { confirmed: false, autoApprove: false };
    }
}