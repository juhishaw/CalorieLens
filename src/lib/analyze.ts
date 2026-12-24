import Anthropic from '@anthropic-ai/sdk';

export interface DetectedFood {
  name: string;
  portion: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence: 'low' | 'medium' | 'high';
}

export interface Analysis {
  items: DetectedFood[];
  notes: string;
}

const MODEL = 'claude-opus-5-5';

const SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Short dish or food name' },
          portion: { type: 'string', description: 'Estimated visible portion, e.g. "2 rotis" or "1 cup (160g)"' },
          calories: { type: 'integer', description: 'Estimated kcal for the visible portion' },
          protein: { type: 'number', description: 'grams' },
          carbs: { type: 'number', description: 'grams' },
          fat: { type: 'number', description: 'grams' },
          confidence: { type: 'string', enum: ['low', 'medium', 'high'] },
        },
        required: ['name', 'portion', 'calories', 'protein', 'carbs', 'fat', 'confidence'],
        additionalProperties: false,
      },
    },
    notes: {
      type: 'string',
      description: 'One short sentence on assumptions (oil, portion size) or why nothing was found',
    },
  },
  required: ['items', 'notes'],
  additionalProperties: false,
} as const;

const SYSTEM = `You are a nutrition estimator inside a calorie-tracking app.
Given a photo of food, identify each distinct food or drink item that is visible and estimate the portion actually shown and its calories and macros (protein, carbs, fat in grams).
Use plate, cutlery, and hand size as scale references. Recognise regional dishes (including Indian home cooking) by their specific names.
Account for visible oil, ghee, butter, cheese, and sauces. If something is ambiguous, pick the most likely interpretation and lower the confidence.
If the user adds a note, treat it as authoritative about what the food is or how much there is.
If the image contains no food, return an empty items list and explain in notes.`;

export class AnalyzeError extends Error {}

export async function analyzeFoodPhoto(opts: {
  apiKey: string;
  base64Jpeg: string;
  hint?: string;
}): Promise<Analysis> {
  // The key lives on this device only (SecureStore) and is sent straight to Anthropic.
  const client = new Anthropic({ apiKey: opts.apiKey, dangerouslyAllowBrowser: true });

  const userText = opts.hint?.trim()
    ? `Estimate the calories in this meal. Note from me: ${opts.hint.trim()}`
    : 'Estimate the calories in this meal.';

  let response;
  try {
    response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: {
        effort: 'medium',
        format: { type: 'json_schema', schema: SCHEMA },
      },
      system: SYSTEM,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: opts.base64Jpeg } },
            { type: 'text', text: userText },
          ],
        },
      ],
    });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      throw new AnalyzeError('Your Anthropic API key was rejected. Check it in Settings.');
    }
    if (err instanceof Anthropic.RateLimitError) {
      throw new AnalyzeError('Rate limited by the API. Wait a moment and try again.');
    }
    if (err instanceof Anthropic.APIConnectionError) {
      throw new AnalyzeError('Could not reach the API. Check your internet connection.');
    }
    if (err instanceof Anthropic.APIError) {
      throw new AnalyzeError(`API error (${err.status ?? 'unknown'}): ${err.message}`);
    }
    throw err;
  }

  if (response.stop_reason === 'refusal') {
    throw new AnalyzeError('The model declined to analyze this image. Try another photo or add the food manually.');
  }
  if (response.stop_reason === 'max_tokens') {
    throw new AnalyzeError('The analysis was cut off. Please try again.');
  }

  const text = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
  try {
    const parsed = JSON.parse(text) as Analysis;
    return {
      notes: parsed.notes ?? '',
      items: (parsed.items ?? []).map((i) => ({ ...i, calories: Math.round(i.calories) })),
    };
  } catch {
    throw new AnalyzeError('Could not read the analysis result. Please try again.');
  }
}
