# Tool: applyDiff

## Rationale (The "Execution" Lens)
Use this tool as the definitive final step to implement code changes proposed by an Archetype (like CODE_ANALYST). It is the **only tool capable of modifying the codebase** and should be called after a diff has been successfully generated.

## Parameters
- `diffContent` (string, required): The diff string produced by a preceding Archetype step. This **MUST** be dynamically fetched using the 'input_ids' and passed using the dynamic variable syntax (e.g., `##refactored_function_output_id##`). The string must adhere to the CodeCortex diff format, starting with `@@ path/to/file.ext @@`.

## Output Schema
Returns a success or failure status and a log of the changes applied to the target file.