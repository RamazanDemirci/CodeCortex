// src/commands/runSonarAnalysisCommand.ts

import * as vscode from 'vscode';
import axios from 'axios';
import { logInfo, logError } from '../logger';
import { createFeedbackPrompt } from '../prompt';
import { callAgent, AgentResponseWithUsage } from '../agent';
import { handleLLMResponse } from '../responseHandlers/llmResponseHandler';
import { ArchetypeKeys } from '../archetypes';

// Token'ı buraya hard-code ETMEYİN! Ayarlardan okuyun.
const getSonarToken = (): string => {
    return vscode.workspace.getConfiguration('codecortex').get('sonar.token') || '';
};

const getSonarUrl = (): string => {
    return vscode.workspace.getConfiguration('codecortex').get('sonar.url') || '';
};

export function registerRunSonarAnalysisCommand(context: vscode.ExtensionContext): vscode.Disposable {
    const commandName = 'codecortex.runSonarAnalysis';

    const disposable = vscode.commands.registerCommand(commandName, async (args?: { filePath: string; userPrompt: string; archetypeKey: ArchetypeKeys; originalTaskForFeedback: string; }) => {
        if (!args || !args.filePath || !args.userPrompt || !args.archetypeKey) {
            return vscode.window.showErrorMessage('Internal Error: runSonarAnalysis called without args.');
        }

        const { filePath, userPrompt, archetypeKey, originalTaskForFeedback } = args;
        const sonarToken = getSonarToken();
        if (!sonarToken) {
            return vscode.window.showErrorMessage('SonarQube token not configured in settings. Please set "codecortex.sonar.token".');
        }

        logInfo(`[SonarTool] Fetching issues for ${filePath} from SonarQube.`);

        try {
            // SonarQube'da bir dosya, projenin anahtarı ile birlikte anılır.
            const projectKey = "my-codecortex-project"; // sonar-project.properties'den
            const componentKey = `${projectKey}:${filePath}`;

            const response = await axios.get(`${getSonarUrl()}/api/issues/search`, {
                params: {
                    componentKeys: componentKey, // Sadece bu dosyaya odaklan
                    severities: 'CRITICAL,BLOCKER,MAJOR,MINOR', // İlgilendiğimiz seviyeler
                    types: 'CODE_SMELL,BUG,VULNERABILITY' // İlgilendiğimiz türler
                },
                auth: {
                    username: sonarToken,
                    password: '' // Token ile şifreye gerek yok
                }
            });

            const issues = response.data.issues.map((issue: any) => ({
                rule: issue.rule,
                severity: issue.severity,
                message: issue.message,
                line: issue.line,
                type: issue.type
            }));

            logInfo(`[SonarTool] Found ${issues.length} issues in ${filePath}.`);

            const llmPromptContent = `
                HERE_IS_THE_STATIC_ANALYSIS_REPORT_FROM_SONARQUBE:
                File: "${filePath}"
                Issues Found:
                \`\`\`json
                ${JSON.stringify(issues, null, 2)}
                \`\`\`
                ---
                Now, using this report as a guide, please perform your original task: "${originalTaskForFeedback}"
            `;

            const finalPrompt = await createFeedbackPrompt(llmPromptContent, archetypeKey);
            const geminiResponse:AgentResponseWithUsage = await callAgent(finalPrompt, { command: 'runSonarAnalysis', type: 'FEEDBACK' });
            await handleLLMResponse(geminiResponse.text, userPrompt, archetypeKey, false);


        } catch (error: any) {
            logError(`[SonarTool] Failed to fetch SonarQube issues: ${error.message}`);
            vscode.window.showErrorMessage(`Could not connect to SonarQube API: ${error.message}`);
            // Hata durumunda LLM'e bilgi verilebilir.
        }
    });

    return disposable;
}