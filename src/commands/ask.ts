// src/commands/ask.ts (Son Hali)
import * as vscode from 'vscode';
import { getCorePrinciples } from '../contextManager';
import { createPrimedPrompt } from '../prompt';
import { callAgent, AgentResponseWithUsage } from '../agent'; 
import { LogMetadata, logError, logInfo } from '../logger';
import { handleLLMResponse } from '../responseHandlers/llmResponseHandler';
import { getArchetypePrompt, ArchetypeKeys } from '../archetypes';

async function fetchInfoFromRagAndFormat(
    queryText: string,
    collectionName: string,
    logPrefix: string // Yeni logPrefix parametresi eklendi
): Promise<string> {
    try {
        logInfo(`${logPrefix} Fetching from '${collectionName}' for query: "${queryText.substring(0, Math.min(queryText.length, 50))}..."`);
        const fetchedContent = await vscode.commands.executeCommand(
            'codecortex.askWithRag',
            {
                question: queryText,
                db_collections: [collectionName]
            }
        ) as string;

        if (!fetchedContent.trim() || fetchedContent.startsWith('// No relevant context found')) {
            logInfo(`${logPrefix} No relevant content found in RAG from '${collectionName}'. Returning empty.`);
            return ''; // Değişiklik burada: Boş string döndürülüyor.
        } else {
            logInfo(`${logPrefix} Successfully fetched from '${collectionName}'.`);
            return fetchedContent;
        }
    } catch (error: any) {
        logError(`${logPrefix} Error fetching from '${collectionName}': ${error.message}. Returning empty.`);
        return ''; // Değişiklik burada: Hata durumunda da boş string döndürülüyor.
    }
}

export function registerAskCommand(context: vscode.ExtensionContext): vscode.Disposable {
    const askCommand = vscode.commands.registerCommand('codecortex.ask', async () => {
        const userPrompt = await vscode.window.showInputBox({ prompt: `What would you like CodeCortex to do?` });
        if (!userPrompt) return;

        const orchestratorArchetypeKey: ArchetypeKeys = 'ORCHESTRATOR';
        const corePrinciples = getCorePrinciples();

        try {
            let orchestratorPromptTemplate = await getArchetypePrompt(orchestratorArchetypeKey);
            if (!orchestratorPromptTemplate) {
                throw new Error("Orchestrator prompt could not be loaded.");
            }

            // 1. Tool tanımlarını RAG'den çek
            const queryForToolDefinitions = `Provide the full definition, rationale, parameters, and output schema for all CodeCortex tools relevant to the user's request: "${userPrompt}". Ensure each tool's definition is clearly separated and includes all necessary details for its usage.`;
            const toolDefinitionsFromRag = await fetchInfoFromRagAndFormat(
                queryForToolDefinitions,
                'rag_collection_tool_definitions', // Araç tanımlarının olduğu koleksiyon
                '[AskCommand] Tool Fetcher' // Log öneki
            );

            // 2. Arketip özetlerini RAG'den çekmek için yeni kısım
            const queryForArchetypeSummaries = `Provide the very brief purpose and definition for all CodeCortex archetypes. Ensure each archetype's definition is clearly separated.`;
            const archetypeSummariesFromRag = await fetchInfoFromRagAndFormat(
                queryForArchetypeSummaries,
                'rag_collection_archetype_summaries', // Arketip özetlerinin olduğu yeni koleksiyon adı
                '[AskCommand] Archetype Fetcher' // Log öneki
            );

            // 3. Orchestrator prompt'una tool ve arketip tanımlarını enjekte et
            orchestratorPromptTemplate = orchestratorPromptTemplate.replace(
                '{TOOL_DEFINITIONS_PLACEHOLDER}',
                toolDefinitionsFromRag
            );
            orchestratorPromptTemplate = orchestratorPromptTemplate.replace(
                '{ARCHETYPE_SUMMARIES_PLACEHOLDER}',
                archetypeSummariesFromRag
            );
            
            const finalPrompt = createPrimedPrompt(
                corePrinciples || '',
                userPrompt,
                orchestratorPromptTemplate
            );

            vscode.window.showInformationMessage("CodeCortex is thinking...");

            logInfo('[AskCommand] Waiting for 10 seconds before calling Gemini API...');
            await new Promise(resolve => setTimeout(resolve, 10000));
            logInfo('[AskCommand] Resuming Gemini API call.');

            const metadata: LogMetadata = { command: 'ask.orchestrator', type: 'QUERY' };

            // KRİTİK DEĞİŞİKLİK: callAgent'nin dönüş tipini yakalayın
            const AgentResponseWithUsage: AgentResponseWithUsage = await callAgent(finalPrompt, metadata);

            // Token kullanım bilgilerini burada loglayabilir veya daha ileri işleyebilirsiniz
            if (AgentResponseWithUsage.tokenUsage) {
                logInfo(`[AskCommand] Gemini Total Tokens Used for this step: ${AgentResponseWithUsage.tokenUsage.totalTokens}`);
                // Örneğin, bu bilgiyi bir merkezi metriğe ekleyebilirsiniz.
            }

            // handleLLMResponse'a sadece LLM'in metin yanıtını gönderin
            await handleLLMResponse(AgentResponseWithUsage.text, userPrompt, orchestratorArchetypeKey);

        } catch (error: any) {
            logError(error);
            vscode.window.showErrorMessage(`An error occurred: ${error.message}`);
        }
    });
    return askCommand;
}