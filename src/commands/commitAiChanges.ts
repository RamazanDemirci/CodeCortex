// src/commands/commitAiChanges.ts


import * as vscode from 'vscode';
import { getStagedDiff, getCurrentBranchName, runCommand } from '../git';
import { callAgent, AgentResponseWithUsage } from '../agent';
import { logInfo, logError, LogMetadata } from '../logger';
import { createFeedbackPrompt } from '../prompt'; // YENİ IMPORT

const TEMP_BRANCH_NAME = 'gemini_temp';

async function generateCommitMessage(diff: string, userRequest: string): Promise<string> {
    const promptContent = `
    You are an expert at writing conventional git commit messages.
    Based on the user's original request and the following git diff, generate a concise and descriptive commit message.
    The commit message should start with a type like 'feat:', 'fix:', 'refactor:', 'docs:', etc.
    Do not include any other explanatory text, only the commit message itself.

    Original User Request: "${userRequest}"

    Git Diff:
    \`\`\`diff
    ${diff}
    \`\`\`

    Commit Message:
    `;

    const metadata: LogMetadata = { command: 'generateCommitMessage', type: 'QUERY' };
    const finalPrompt = await createFeedbackPrompt(promptContent, 'CODE_ANALYST');
    const commitMessage: AgentResponseWithUsage =  await callAgent(finalPrompt, metadata); // DEĞİŞİKLİK
    return commitMessage.text.trim().replace(/^"|"$/g, '').replace(/^`|`$/g, '');
}

export function registerCommitAiChangesCommand(context: vscode.ExtensionContext): vscode.Disposable {
    const commandName = 'codecortex.commitAiChanges';

    return vscode.commands.registerCommand(commandName, async () => {
        logInfo(`[CommitAI] Command triggered.`);
        const projectRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!projectRoot) return;

        try {
            const currentBranch = await getCurrentBranchName();
            if (currentBranch !== TEMP_BRANCH_NAME) {
                vscode.window.showWarningMessage(`This command must be run on the '${TEMP_BRANCH_NAME}' branch.`);
                return;
            }

            const stagedDiff = await getStagedDiff();
            if (!stagedDiff) {
                vscode.window.showInformationMessage('No changes staged for commit. Please stage the changes you want to commit first.');
                return;
            }
            
            const lastUserRequest = "Refactor file as requested by CodeCortex user.";

            const aiCommitMessage = await generateCommitMessage(stagedDiff, lastUserRequest);

            const finalCommitMessage = await vscode.window.showInputBox({
                prompt: "Review and confirm the commit message",
                value: aiCommitMessage,
                title: "AI Generated Commit Message"
            });

            if (finalCommitMessage) {
                await runCommand(`git commit -m "${finalCommitMessage.replace(/"/g, '\\"')}"`, projectRoot);
                vscode.window.showInformationMessage('AI changes have been committed successfully!');
            } else {
                vscode.window.showInformationMessage('Commit cancelled by user.');
            }

        } catch (error: any) {
            logError(`[CommitAI] Error: ${error.message}`);
            vscode.window.showErrorMessage(`Failed to commit AI changes: ${error.message}`);
        }
    });
}