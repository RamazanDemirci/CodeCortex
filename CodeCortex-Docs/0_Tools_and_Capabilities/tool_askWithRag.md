# Tool: askWithRag

## Rationale (The "Knowledge" Lens)
Use this tool as your primary way to ask questions and discover information. It is essential for finding other tools, understanding project principles, or getting context about the code.

## Parameters
- `question` (string, required): A clear, semantic question about what you need to know.
- `db_collections` (array of strings, required): A list of R.A.G. collection names to search within. To find other tools, you MUST use `["rag_collection_tools"]`.

## Output Schema
Returns a single string containing the most relevant text snippets from the specified collections that answer your question.