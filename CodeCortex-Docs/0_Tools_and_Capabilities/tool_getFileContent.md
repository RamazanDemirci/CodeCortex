# Tool: getFileContent

## Rationale (The "Blunt Instrument")
Use this tool as a last resort when the full, unmodified content of a specific file is essential for your task and more specific tools like `getFunctionBody` are insufficient.

## Parameters
- `filePath` (string, required): The relative path to the file from the project root.

## Output Schema
Returns the entire raw text content of the specified file as a single string.