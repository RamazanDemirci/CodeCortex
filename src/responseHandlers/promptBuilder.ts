// src/responseHandlers/promptBuilder.ts

import { ArchetypeKeys, getArchetypePrompt } from '../archetypes'; 
// DÜZELTME 2: PlanStep, merkezi tipler dosyasından import edildi.
import { PlanStep } from '../types/execution';
// DÜZELTME 1: MissionStatusLog, doğru adı olan MissionState ile değiştirildi.
import { MissionState } from './missionStateManager';

/**
 * Bu fonksiyon, plan içindeki bir archetype adımını çalıştırmak için
 * gerekli olan prompt'u oluşturur.
 * DEĞİŞİKLİK: Fonksiyon artık 'async' ve bir 'Promise<string>' döndürüyor.
 */
export async function createSpecialistPrompt(step: PlanStep, statusLog: MissionState): Promise<string> {
    if (!step.archetype || !step.archetype.name) {
        throw new Error(`Step ${step.step} in createSpecialistPrompt is missing a valid archetype definition.`);
    }
    
    // DEĞİŞİKLİK: 'await' artık geçerli çünkü fonksiyon 'async' olarak işaretlendi.
    const baseArchetypeDefinition = await getArchetypePrompt(step.archetype.name as ArchetypeKeys);

    if (!baseArchetypeDefinition) {
        // DEĞİŞİKLİK: 'symbol' olabilecek değişken String() ile sarmalandı.
        throw new Error(`Archetype prompt could not be loaded for key: ${String(step.archetype.name)}`);
    }
    
    const missionLogText = `
        **MISSION CONTEXT & STATUS LOG:**
        * **Main Goal:** ${statusLog.userPrompt}
        * **Total Steps in Plan:** ${statusLog.plan.length}
        * **Current Step Number:** ${step.step}
        * **Current Step Description:** ${step.description}
    `;

    return `${baseArchetypeDefinition}\n${missionLogText}\n\n**YOUR CURRENT TASK:**\n${step.archetype.task}`.trim();
}