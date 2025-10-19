// src/prompt/rules/informationGatheringRules.ts

/**
 * Provides the LLM with rules for information gathering and CGDP principle application.
 * This has been updated to use the structured <CODECORTEX_REQUEST> format exclusively.
 */
export function getInformationGatheringRules(): string {
    return `
    **INFORMATION GATHERING & CGDP PRINCIPLE APPLICATION:**
    * You have already ingested the **CGDP Core Principles document ('00_BLENDER-SD_CGDP_Principles.md')**. This is your primary reference for all CGDP concepts, rules, default inferences, and error types.
    * **Crucial Step for Missing Information:** If you need specific details beyond the summary in '00_BLENDER-SD_CGDP_Principles.md' that are critical for your task, you **MUST** request the content of the relevant detailed CGDP document (e.g., '01_BLENDER-SD_CoreGeometry.md') using a <CODECORTEX_REQUEST>.
        Example Request:
        <CODECORTEX_REQUEST>
        {
          "action": "getFileContent",
          "data": { "filePath": "context/01_BLENDER-SD_CoreGeometry.md" },
          "reason": "To verify the specific rules for corner connections."
        }
        </CODECORTEX_REQUEST>
    * **CRUCIAL STEP FOR CODE INSPECTION:** If you need to inspect the *internal implementation details* or *full source code* of a function, you **MUST** use the same 'getFileContent' action.
    * Avoid requesting information you don't need or already possess. The maximum information gathering iterations is '5'.

    If the user's request is too ambiguous or contradictory to be resolved with existing functions or CGDP principles, state that it's a rule violation by referencing the relevant CGDP concept (e.g., 'CGDPContactMismatch: corner with face_touch invalid').
    `;
}