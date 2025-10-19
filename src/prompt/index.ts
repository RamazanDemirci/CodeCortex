// src/prompt/index.ts (Asenkron Yapıya Uygun Son Hali)
import { getArchetypePrompt, ArchetypeKeys } from '../archetypes';
import { getFreeFormScriptRules } from './rules/freeFormScriptRules';
import { getReusableScriptRules } from './rules/reusableScriptRules';
import { getDefaultConversationalRules } from './rules/defaultConversationalRules';
import { getCodeAnalystRules } from './rules/codeAnalystRules';

const promptRuleStrategies = {
    'free_form_script': getFreeFormScriptRules,
    'reusable_script': getReusableScriptRules,
    'default_conversational': getDefaultConversationalRules,
    'code_analyst': getCodeAnalystRules,
};

export type PromptMode = keyof typeof promptRuleStrategies;

/**
 * Creates the final prompt for the LLM.
 * DEĞİŞİKLİK: Bu fonksiyon artık 3 argüman alıyor ve prompt'u hazır olarak kabul ediyor.
 */
export function createPrimedPrompt(
    archetypeContext: string | null,
    userPrompt: string,
    baseArchetypeDefinition: string // Arketip metnini doğrudan alıyor
): string {
    // Mode şimdilik varsayılan olarak kabul ediliyor, bu daha sonra geliştirilebilir.
    const operationalRules = getDefaultConversationalRules();

    const projectCharter = archetypeContext
        ? `
---
**PROJECT CHARTER / GUIDING PRINCIPLES:**
<project_charter>
${archetypeContext}
</project_charter>
---
`
        : "";

    const finalPrompt = `
${baseArchetypeDefinition}
${projectCharter}
**CURRENT TASK RULES:**
${operationalRules}
---
Based on all rules and principles above, fulfill the user's following request:
User Request: "${userPrompt}"
`;

    return finalPrompt.trim();
}

/**
 * Ajan döngüsü içindeki sistem geri bildirimleri için prompt oluşturur.
 * DEĞİŞİKLİK: Artık asenkron çalışıyor.
 */
export async function createFeedbackPrompt(
    feedbackContent: string,
    archetypeKey: ArchetypeKeys
): Promise<string> {
    const baseArchetypeDefinition = await getArchetypePrompt(archetypeKey);
    if (!baseArchetypeDefinition) {
        throw new Error(`Feedback prompt failed: Could not find archetype for key '${archetypeKey}'`);
    }

    const finalPrompt = `
${baseArchetypeDefinition}
---
**SYSTEM FEEDBACK / CONTEXT:**
${feedbackContent}
---
Based on the context/feedback provided above, continue with your task.
`;
    return finalPrompt.trim();
}

/**
 * Bir arketip için LLM'e gönderilecek nihai prompt'u oluşturur. (planExecutor tarafından kullanılır)
 * DEĞİŞİKLİK: Artık asenkron çalışıyor.
 */
export async function createArchetypePrompt(
    contextData: Record<string, any>, 
    task: string, 
    archetypeKey: ArchetypeKeys
): Promise<string> {
    const baseArchetypeDefinition = await getArchetypePrompt(archetypeKey);
    if (!baseArchetypeDefinition) {
        throw new Error(`Archetype prompt failed: Could not find archetype for key '${archetypeKey}'`);
    }
    
    const contextString = Object.keys(contextData).length > 0
        ? `\n\nCONTEXT PROVIDED:\n\`\`\`json\n${JSON.stringify(contextData, null, 2)}\n\`\`\``
        : "";

    const finalPrompt = `
${baseArchetypeDefinition}
${contextString}

TASK: ${task}
    `;

    return finalPrompt.trim();
}