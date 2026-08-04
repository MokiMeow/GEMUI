import type { OpenAIImageQuality, OpenAIImageSize } from './models';
import { createRequestDeadline } from '../requests/deadline';

type Fetcher = typeof fetch;

interface GenerateOpenAIImageInput {
    prompt: string;
    size: OpenAIImageSize;
    quality: OpenAIImageQuality;
}

export interface OpenAIImageResult {
    base64: string;
    mimeType: 'image/png';
}

const readError = async (response: Response): Promise<{ code: string; message: string }> => {
    try {
        const body = await response.json() as { error?: { code?: unknown; message?: unknown } };
        return {
            code: typeof body.error?.code === 'string' ? body.error.code : '',
            message: typeof body.error?.message === 'string' ? body.error.message : '',
        };
    } catch {
        return { code: '', message: '' };
    }
};

const errorMessage = (status: number, code: string, detail: string): string => {
    if (code === 'moderation_blocked') return 'OpenAI could not generate this request because it was blocked by its safety system. Adjust the prompt and try again.';
    if (status === 401 || status === 403) return 'GPT Image 2 could not be accessed. Check your OpenAI API key, organization verification, and model access.';
    if (status === 429) return 'GPT Image 2 is rate limited. Wait a moment, then try again.';
    if (status === 402) return 'Your OpenAI account needs available API credit before it can generate images.';
    if (status >= 500) return 'GPT Image 2 is temporarily unavailable. Try again in a moment.';
    return detail || 'GPT Image 2 could not generate this image. Review the prompt and try again.';
};

export const generateOpenAIImage = async (
    apiKey: string,
    input: GenerateOpenAIImageInput,
    signal: AbortSignal,
    fetcher: Fetcher = fetch,
    totalRequestTimeoutMs = 180_000,
): Promise<OpenAIImageResult[]> => {
    const deadline = createRequestDeadline(signal, totalRequestTimeoutMs, () => new Error(
        'GPT Image 2 did not finish within the allowed time. Try again or choose another image model.',
    ));
    try {
    const response = await deadline.race(fetcher('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        signal: deadline.signal,
        headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            model: 'gpt-image-2',
            prompt: input.prompt,
            size: input.size,
            quality: input.quality,
            output_format: 'png',
        }),
    }));

    if (!response.ok) {
        const error = await deadline.race(readError(response));
        throw new Error(errorMessage(response.status, error.code, error.message));
    }

    const body = await deadline.race(response.json()) as { data?: Array<{ b64_json?: unknown }> };
    return (body.data || [])
        .filter((item): item is { b64_json: string } => typeof item.b64_json === 'string' && item.b64_json.length > 0)
        .map((item) => ({ base64: item.b64_json, mimeType: 'image/png' as const }));
    } finally {
        deadline.cleanup();
    }
};
