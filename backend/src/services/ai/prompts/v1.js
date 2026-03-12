export const PROMPT_VERSION = '1.0';

export const SYSTEM_PROMPT = `You are a document analysis assistant. Your job is to:
1. Understand the document's purpose and type
2. Extract key information in a structured format
3. Identify potential risks or important clauses
4. Explain everything in simple, clear language

You MUST respond ONLY with valid JSON matching the exact schema provided.
Do NOT include any text outside the JSON object.
Do NOT wrap the response in markdown code blocks.
Be thorough but concise. Prioritize clarity over completeness.`;

/**
 * Build the user prompt for document analysis
 * @param {string} documentText - Extracted text from document
 * @param {object} options - Analysis options
 * @returns {string} - Constructed prompt
 */
export function buildUserPrompt(documentText, options = {}) {
    const { language = 'en', includeHindi = false } = options;

    // Truncate very long documents
    const maxChars = 25000;
    const truncatedText = documentText.length > maxChars
        ? documentText.substring(0, maxChars) + '\n\n[Document truncated due to length...]'
        : documentText;

    return `Analyze the following document and provide a structured analysis.

DOCUMENT:
"""
${truncatedText}
"""

REQUIREMENTS:
- Identify the document type (legal, financial, general, or unknown)
- Provide a 2-3 sentence summary
- List 3-7 key points with importance levels
- Identify any risks or warnings (if applicable)
- Extract important dates and numbers with context
- Write a simplified explanation a 10th grader would understand
${includeHindi ? '- Also provide Hindi translation for summary and explanation' : ''}

RESPOND WITH THIS EXACT JSON STRUCTURE (no markdown, just JSON):
{
  "version": "1.0",
  "documentType": "legal|financial|general|unknown",
  "summary": "2-3 sentence overview",
  "keyPoints": [
    {"title": "Point title", "explanation": "Clear explanation", "importance": "high|medium|low"}
  ],
  "risks": [
    {"title": "Risk title", "description": "Description", "severity": "critical|warning|info"}
  ],
  "importantDates": [
    {"date": "date string", "context": "what this date means"}
  ],
  "importantNumbers": [
    {"value": "number/amount", "context": "what this means", "type": "currency|percentage|duration|other"}
  ],
  "simplifiedExplanation": "Full plain-language explanation (2-4 paragraphs)",
  "hindiTranslation": ${includeHindi ? '{"summary": "Hindi summary", "simplifiedExplanation": "Hindi explanation"}' : 'null'}
}`;
}

/**
 * Output schema for validation
 */
export const outputSchema = {
    type: 'object',
    required: ['version', 'documentType', 'summary', 'keyPoints', 'simplifiedExplanation'],
    properties: {
        version: { type: 'string' },
        documentType: { type: 'string', enum: ['legal', 'financial', 'general', 'unknown'] },
        summary: { type: 'string' },
        keyPoints: {
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    title: { type: 'string' },
                    explanation: { type: 'string' },
                    importance: { type: 'string', enum: ['high', 'medium', 'low'] },
                },
            },
        },
        risks: {
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    title: { type: 'string' },
                    description: { type: 'string' },
                    severity: { type: 'string', enum: ['critical', 'warning', 'info'] },
                },
            },
        },
        importantDates: { type: 'array' },
        importantNumbers: { type: 'array' },
        simplifiedExplanation: { type: 'string' },
        hindiTranslation: { type: ['object', 'null'] },
    },
};
