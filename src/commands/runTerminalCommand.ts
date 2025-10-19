import * as vscode from 'vscode';
import * as path from 'path';
import { runCommandInProject } from '../utils/commandRunner';
import { geminiOutputChannel, LogMetadata } from '../logger';
import { handleLLMResponse } from '../responseHandlers/llmResponseHandler'; // DEĞİŞİKLİK
import { callAgent,AgentResponseWithUsage } from '../agent'; // DEĞİŞİKLİK
import { ArchetypeKeys } from '../archetypes';
import * as fs from 'fs';
import { createFeedbackPrompt } from '../prompt';

export function registerRunTerminalCommand(context: vscode.ExtensionContext): vscode.Disposable {
    const commandName = 'codecortex.runTerminalCommand';
    const disposable = vscode.commands.registerCommand(commandName, async (args?: { command: string, cwd?: string, userPrompt: string, archetypeKey: ArchetypeKeys }) => {
        let commandToRun: string | undefined;
        let cwd: string | undefined;
        let userPrompt: string;
        let targetArchetypeKey: ArchetypeKeys; 

        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            vscode.window.showErrorMessage('Lütfen önce bir proje klasörü açın.');
            return;
        }
        const projectRoot = workspaceFolders[0].uri.fsPath;

        if (args && args.command && args.archetypeKey) { 
            commandToRun = args.command;
            cwd = args.cwd;
            userPrompt = args.userPrompt;
            targetArchetypeKey = args.archetypeKey;
        } else {
            commandToRun = await vscode.window.showInputBox({
                prompt: "Çalıştırılacak terminal komutunu girin:",
                placeHolder: "make generate_context"
            });
            if (!commandToRun) {
                vscode.window.showWarningMessage('Komut belirtilmedi, işlem iptal edildi.');
                return;
            }

            userPrompt = await vscode.window.showInputBox({
                prompt: "Bu komut çıktısını LLM'e hangi prompt ile geri besleyeceksiniz?",
                placeHolder: "Orijinal kullanıcı isteği veya LLM için bağlam"
            }) || ''; 
            if (!userPrompt) { 
                 vscode.window.showWarningMessage('User prompt not provided. Operation cancelled.');
                 return;
            }

            const configPath = path.join(projectRoot, 'archetype_config.json');
            const fileContent = fs.readFileSync(configPath, 'utf-8');
            const archetypesFromFile: { label: string, value: string }[] = JSON.parse(fileContent);
            const archetypeOptions = archetypesFromFile.map(a => a.label);

            const selectedArchetypeLabel = await vscode.window.showQuickPick(archetypeOptions, {
                placeHolder: "Which archetype should this feedback be for?",
                title: "CodeCortex: Archetype Selection"
            });

            if (!selectedArchetypeLabel) {
                vscode.window.showWarningMessage('Archetype selection cancelled.');
                return;
            }
            // Find the full archetype key (value) from the selected label
            const selectedArchetype = archetypesFromFile.find(a => a.label === selectedArchetypeLabel);
            if (!selectedArchetype) {
                vscode.window.showErrorMessage('Selected archetype could not be found.');
                return;
            }
            targetArchetypeKey = selectedArchetype.value as ArchetypeKeys;
        }

        
        const effectiveCwd = cwd ? path.join(projectRoot, cwd) : projectRoot;

        geminiOutputChannel.appendLine(`\n--- Terminal Command Running: '${commandToRun}' (Working directory: ${effectiveCwd}) ---`);
        geminiOutputChannel.show(true);

        try {
            const output = await runCommandInProject(commandToRun, effectiveCwd, geminiOutputChannel);

            geminiOutputChannel.appendLine(`Command output successfully received.`);
            geminiOutputChannel.appendLine("```");
            geminiOutputChannel.appendLine(output.substring(0, 2000) + (output.length > 2000 ? "\n..." : ""));
            geminiOutputChannel.appendLine("```");

            const metadata: LogMetadata = {
                command: 'runTerminalCommand',
                type: 'QUERY',
                file: commandToRun
            };
            
            const llmPromptContent = `
            USER_PROVIDED_TERMINAL_OUTPUT:
            Command: ${commandToRun}
            Output:
            \`\`\`
            ${output}
            \`\`\`
            Now, based on this terminal output and our previous conversation, please provide the requested script for: "${userPrompt}"
            `;
            const finalPrompt = await createFeedbackPrompt(llmPromptContent, targetArchetypeKey);

            const geminiResponse:AgentResponseWithUsage = await callAgent(finalPrompt, metadata); // DEĞİŞİKLİK
            await handleLLMResponse(geminiResponse.text, userPrompt, targetArchetypeKey, true);

        } catch (error: any) {
            vscode.window.showErrorMessage(`Error running command: ${error.message}`);
            geminiOutputChannel.appendLine(`ERROR: Error running command: ${error.message}`);
            
            const errorFeedbackContent = `
                TERMINAL_COMMAND_FAILED_FEEDBACK:
                Attempted to execute command: "${commandToRun}" but it failed. Error: ${error.message}.
                Given this failure, re-evaluate your strategy and either try a different command, request project structure, or provide a response based on your current knowledge.
                Original user request: "${userPrompt}"
                `;
            const finalErrorPrompt = await createFeedbackPrompt(errorFeedbackContent, targetArchetypeKey);
            const recoveryResponse:AgentResponseWithUsage = await callAgent(finalErrorPrompt, { command: 'systemError', type: 'FEEDBACK' });
            await handleLLMResponse(recoveryResponse.text, userPrompt, targetArchetypeKey, true);
        }
    });

    return disposable;
}