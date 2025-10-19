// src/responseHandlers/planExecutor.ts

import * as vscode from 'vscode';
import { getMissionState, storeOutput, resetMission } from './missionStateManager';
import { callAgent, AgentResponseWithUsage } from '../agent';
import { handleLLMResponse } from './llmResponseHandler';
import { createArchetypePrompt } from '../prompt';
import { logInfo, logError } from '../logger';
import { PlanStep } from '../types/execution';
import { ArchetypeKeys } from '../archetypes';

/**
 * Bir görevin planını baştan sona, basitçe ve sırayla yürütür.
 */
export async function executePlan(): Promise<void> {
    const mission = getMissionState();
    if (!mission || !mission.isActive) {
        logInfo('[Executor] No active mission to execute.');
        return;
    }

    logInfo(`[Executor] Starting simple execution of plan for prompt: "${mission.userPrompt}"`);

    // Plan adımlarını sırayla işle
    for (const step of mission.plan) {
        if (!getMissionState()?.isActive) {
            logInfo(`[Executor] Mission was aborted. Halting execution.`);
            break;
        }

        try {
            logInfo(`[Executor] Executing Step ${step.step}: ${step.description}`);

            if (step.action) {
                // Herhangi bir parametre değişikliği yapmadan aracı doğrudan çalıştır.
                const action = step.action!;
                const fullCommandName = `codecortex.${action.tool}`;
                logInfo(`[Executor]  -> Calling Tool: '${fullCommandName}' with params: ${JSON.stringify(action.params)}`);
                
                const result = await vscode.commands.executeCommand(fullCommandName, action.params);
                
                storeOutput(action.output_id, result);
               logInfo(`[Executor]  -> Tool '${String(action.tool)}' executed. Stored output as '${String(action.output_id)}'.`);

            } else if (step.archetype) {
                // Arketip adımında, hafızadaki tüm istenen verileri topla ve gönder.
                const archetype = step.archetype!;
                logInfo(`[Executor]  -> Calling Archetype: ${String(archetype.name)}`);


                const contextData: Record<string, any> = {};
                if (archetype.input_ids) {
                    for (const id of archetype.input_ids) {
                        if (mission.executionState.hasOwnProperty(id)) {
                            contextData[id] = mission.executionState[id];
                        } else {
                            // Kullanıcının isteği: Hata verme, logla ve devam et.
                            logError(`[Executor] Input state '${String(id)}' not found in memory for archetype ${String(archetype.name)}. It will be omitted from the context.`);
                        }
                    }
                }

                // Görevi ve bağlamı birleştirip LLM'e gönder.
                const finalPrompt = await createArchetypePrompt(contextData, mission.userPrompt, archetype.name as ArchetypeKeys);
                const llmResponse:AgentResponseWithUsage = await callAgent(finalPrompt, { command: String(archetype.name), type: 'QUERY' });
                await handleLLMResponse(llmResponse.text, mission.userPrompt, archetype.name as ArchetypeKeys, true);

            } else {
                throw new Error(`Step ${step.step} has no 'action' or 'archetype' defined.`);
            }

        } catch (error: any) {
            logError(`[Executor] FAILED at step ${step.step}: "${step.description}". Reason: ${error.message}`);
            resetMission(`Mission failed at step ${step.step}. Reason: ${error.message}`);
            break; 
        }
    }

    if (getMissionState()?.isActive) {
        logInfo('[Executor] Plan execution completed successfully.');
        resetMission('Plan completed successfully.');
    }
}