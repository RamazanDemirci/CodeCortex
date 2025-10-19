# Tool: getFunctionBody

## Rationale (The "How" Lens)
Use this tool for a targeted analysis of a single function's source code. It is more efficient and focused than reading an entire file.

## Parameters
- `filePath` (string, required): The relative path to the file containing the function.
- `functionName` (string, required): The exact name of the function you want to retrieve.

## Output Schema
Returns a single string containing the source code of the specified function.