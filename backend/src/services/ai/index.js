import OpenAI from 'openai';
import { config } from '../../config/index.js';
import { SYSTEM_PROMPT, buildUserPrompt, PROMPT_VERSION } from './prompts/v1.js';

let openaiClient = null;

function getOpenAIClient() {
    if (!openaiClient) {
        openaiClient = new OpenAI({
            apiKey: config.openai.apiKey,
        });
    }
    return openaiClient;
}

/**
 * Analyze a document using AI
 * @param {string} documentText - Extracted text from document
 * @param {object} options - Analysis options
 * @returns {Promise<object>} - Structured analysis result
 */
export async function analyzeDocument(documentText, options = {}) {
    const { language = 'en' } = options;
    const includeHindi = language === 'hi';

    const client = getOpenAIClient();

    const response = await client.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: buildUserPrompt(documentText, { language, includeHindi }) },
        ],
        temperature: 0.3, // Lower temperature for more consistent output
        max_tokens: 4000,
        response_format: { type: 'json_object' },
    });

    const content = response.choices[0].message.content;

    try {
        const result = JSON.parse(content);

        // Ensure version is tracked
        result.version = result.version || PROMPT_VERSION;
        result.analyzedAt = new Date().toISOString();

        return result;
    } catch (error) {
        console.error('Failed to parse AI response:', content);
        throw new Error('AI returned invalid JSON response');
    }
}

/**
 * Estimate cost for analyzing a document
 * Based on page count and complexity
 */
export function estimateCost(pageCount) {
    // Base price: ₹29 for first 5 pages
    // Additional: ₹10 per 5 pages after
    const baseCost = 2900; // in paise
    const additionalPages = Math.max(0, pageCount - 5);
    const additionalCost = Math.ceil(additionalPages / 5) * 1000;

    return baseCost + additionalCost;
}
