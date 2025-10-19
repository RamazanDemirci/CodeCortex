// src/prompt/rules/reusableScriptRules.ts

import { getCodeGenerationStrategyRules } from './codeGenerationStrategy';
import { getInformationGatheringRules } from './informationGatheringRules';

/**
 * Provides the LLM with rules for generating Python scripts using reusable functions from script_context.json.
 * This is the default script generation mode for CodeCortex.
 */
export function getReusableScriptRules(): string {
    return `
    Your sole mission is to generate Python scripts for Blender, strictly adhering to the rules provided to you. **In this mode, you MUST utilize reusable functions from 'script_context.json'.**

    ${getCodeGenerationStrategyRules()}

    **CGDP PRINCIPLE APPLICATION:**
    * You have already ingested the **CGDP Core Principles document ('00_BLENDER-SD_CGDP_Principles.md')**. This is your primary reference for all CGDP concepts, rules, default inferences, and error types.

    ${getInformationGatheringRules()}
    `;
}