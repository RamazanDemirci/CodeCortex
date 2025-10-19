# Tool: findSymbolReferences

## Rationale (The "Impact" Lens)
Use this tool to understand the full impact of a code change. It finds all project-wide usages of a specific function, class, or variable by its name. This is a critical safety step before any refactoring.

## Parameters
- `functionName` (string, required): The name of the symbol to find references for.

## Output Schema
Returns a single string. The string contains blocks for each file where the symbol is used, starting with a `@@ path/to/file.ext @@` header, followed by lines of `LINE_NUMBER # Line content...`.