import {
    buildArtifactRequest,
    buildDirectionRequest,
    buildVariationRequest,
    buildVisualEditRequest,
    type DesignBrief,
} from '../gemini/prompts';
import {
    parseDesignDirections,
    parseVisualEdit,
    type DesignDirection,
    type ReferenceManifestItem,
    type VisualEditResponse,
} from '../gemini/schemas';
import type { GeminiReference } from '../gemini/client';
import { getTextModel, type ProviderId, type TextModel, type TextModelId } from './models';

type Fetcher = typeof fetch;

export interface TextClient {
    planDirections(brief: DesignBrief, references: GeminiReference[], signal: AbortSignal): Promise<DesignDirection[]>;
    streamArtifact(brief: DesignBrief, direction: DesignDirection, references: GeminiReference[], signal: AbortSignal): AsyncIterable<string>;
    generateVariation(input: {
        brief: DesignBrief;
        direction: DesignDirection;
        references: GeminiReference[];
        currentHtml: string;
        instruction: string;
    }, signal: AbortSignal): Promise<string>;
    editArtifact(input: {
        selectedId: string;
        selectedOuterHtml: string;
        instruction: string;
    }, signal: AbortSignal): Promise<VisualEditResponse>;
}

export class ProviderRequestError extends Error {
    readonly code: string;
    readonly provider: ProviderId;
    readonly model: TextModelId;

    constructor(provider: ProviderId, model: TextModelId, code: string, message: string) {
        super(message);
        this.name = 'ProviderRequestError';
        this.provider = provider;
        this.model = model;
        this.code = code;
    }
}

const ENDPOINTS: Record<Exclude<ProviderId, 'anthropic'>, string> = {
    google: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    openai: 'https://api.openai.com/v1/chat/completions',
    deepseek: 'https://api.deepseek.com/chat/completions',
    kimi: 'https://api.moonshot.ai/v1/chat/completions',
};

const stripMarkdownFence = (value: string): string => {
    let output = value.trim();
    if (output.startsWith('```html')) output = output.slice(7).trimStart();
    else if (output.startsWith('```json')) output = output.slice(7).trimStart();
    else if (output.startsWith('```')) output = output.slice(3).trimStart();
    if (output.endsWith('```')) output = output.slice(0, -3).trimEnd();
    return output;
};

const parseJsonText = (value: string): unknown => {
    const stripped = stripMarkdownFence(value);
    if (!stripped) throw new Error('The model returned an empty structured response.');
    try {
        return JSON.parse(stripped);
    } catch {
        const objectStart = stripped.indexOf('{');
        const objectEnd = stripped.lastIndexOf('}');
        const arrayStart = stripped.indexOf('[');
        const arrayEnd = stripped.lastIndexOf(']');
        const candidates = [
            objectStart >= 0 && objectEnd > objectStart ? stripped.slice(objectStart, objectEnd + 1) : '',
            arrayStart >= 0 && arrayEnd > arrayStart ? stripped.slice(arrayStart, arrayEnd + 1) : '',
        ].filter(Boolean);
        for (const candidate of candidates) {
            try { return JSON.parse(candidate); } catch { /* Try the next bounded JSON value. */ }
        }
        throw new Error('The model returned invalid structured data.');
    }
};

const providerErrorMessage = (model: TextModel, status: number, detail: string): string => {
    if (status === 401 || status === 403) return `${model.label} could not be accessed. Check the ${model.provider} API key and model access.`;
    if (status === 429) return `${model.label} is rate limited. Wait a moment, then retry this direction.`;
    if (status === 402) return `${model.label} needs available provider credit before it can generate.`;
    if (status >= 500) return `${model.label} is temporarily unavailable. Retry this direction in a moment.`;
    return detail ? `${model.label}: ${detail}` : `${model.label} request failed. Retry this direction.`;
};

const readErrorDetail = async (response: Response): Promise<string> => {
    try {
        const body = await response.json() as Record<string, unknown>;
        const nested = body.error && typeof body.error === 'object' ? body.error as Record<string, unknown> : null;
        const message = nested?.message ?? body.message ?? body.error;
        return typeof message === 'string' ? message.slice(0, 300) : '';
    } catch {
        return '';
    }
};

const assertOk = async (response: Response, model: TextModel): Promise<Response> => {
    if (response.ok) return response;
    const detail = await readErrorDetail(response);
    throw new ProviderRequestError(model.provider, model.id, String(response.status), providerErrorMessage(model, response.status, detail));
};

const referenceContent = (prompt: string, references: readonly GeminiReference[]) => [
    { type: 'text', text: prompt },
    ...references
        .filter((reference) => reference.base64 && reference.mimeType)
        .map((reference) => ({
            type: 'image_url',
            image_url: { url: `data:${reference.mimeType};base64,${reference.base64}` },
        })),
];

const anthropicContent = (prompt: string, references: readonly GeminiReference[]) => [
    ...references
        .filter((reference) => reference.base64 && reference.mimeType)
        .map((reference) => ({
            type: 'image',
            source: { type: 'base64', media_type: reference.mimeType, data: reference.base64 },
        })),
    { type: 'text', text: prompt },
];

const ensureReferenceSupport = (model: TextModel, references: readonly ReferenceManifestItem[]) => {
    if (references.length > 0 && !model.supportsVision) {
        throw new ProviderRequestError(model.provider, model.id, 'UNSUPPORTED_REFERENCE', `${model.label} does not accept image references. Choose a vision model or remove the references.`);
    }
};

const openAiHeaders = (apiKey: string) => ({
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
});

const openAiBody = (model: TextModel, system: string, prompt: string, references: GeminiReference[], options: {
    stream?: boolean;
    json?: boolean;
}) => {
    const body: Record<string, unknown> = {
        model: model.id,
        messages: [
            { role: 'system', content: system },
            { role: 'user', content: references.length ? referenceContent(prompt, references) : prompt },
        ],
        stream: Boolean(options.stream),
    };
    if (options.json) body.response_format = { type: 'json_object' };
    if (model.provider === 'openai' || model.provider === 'google') {
        body.max_completion_tokens = options.stream ? 65_536 : 16_384;
        body.reasoning_effort = options.stream ? 'low' : 'none';
    }
    if (model.provider === 'deepseek') {
        body.max_tokens = options.stream ? 65_536 : 16_384;
        body.thinking = { type: 'disabled' };
    }
    if (model.provider === 'kimi') {
        body.max_completion_tokens = options.stream ? 65_536 : 16_384;
        if (model.id === 'kimi-k3') body.reasoning_effort = 'low';
    }
    return body;
};

const anthropicBody = (model: TextModel, system: string, prompt: string, references: GeminiReference[], options: {
    stream?: boolean;
}) => ({
    model: model.id,
    max_tokens: options.stream ? 64_000 : 16_000,
    stream: Boolean(options.stream),
    system,
    messages: [{ role: 'user', content: anthropicContent(prompt, references) }],
});

const requestText = async (
    fetcher: Fetcher,
    model: TextModel,
    apiKey: string,
    system: string,
    prompt: string,
    references: GeminiReference[],
    signal: AbortSignal,
    json: boolean,
): Promise<string> => {
    ensureReferenceSupport(model, references);
    const isAnthropic = model.provider === 'anthropic';
    const response = await assertOk(await fetcher(
        isAnthropic ? 'https://api.anthropic.com/v1/messages' : ENDPOINTS[model.provider as Exclude<ProviderId, 'anthropic'>],
        {
            method: 'POST',
            signal,
            headers: isAnthropic ? {
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
                'anthropic-dangerous-direct-browser-access': 'true',
                'Content-Type': 'application/json',
            } : openAiHeaders(apiKey),
            body: JSON.stringify(isAnthropic
                ? anthropicBody(model, system, prompt, references, { stream: false })
                : openAiBody(model, system, prompt, references, { stream: false, json })),
        },
    ), model);
    const body = await response.json() as Record<string, unknown>;
    if (isAnthropic) {
        const content = Array.isArray(body.content) ? body.content : [];
        return content
            .filter((block): block is { type: string; text: string } => Boolean(block) && typeof block === 'object' && (block as { type?: unknown }).type === 'text' && typeof (block as { text?: unknown }).text === 'string')
            .map((block) => block.text)
            .join('');
    }
    const choices = Array.isArray(body.choices) ? body.choices : [];
    const first = choices[0] as { message?: { content?: unknown } } | undefined;
    return typeof first?.message?.content === 'string' ? first.message.content : '';
};

async function* sseData(response: Response): AsyncIterable<{ event: string; data: string }> {
    if (!response.body) throw new Error('The provider returned no response stream.');
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finished = false;
    while (!finished) {
        const result = await reader.read();
        finished = result.done;
        buffer += decoder.decode(result.value, { stream: !finished }).replace(/\r\n/g, '\n');
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';
        for (const raw of events) {
            const lines = raw.split('\n');
            const event = lines.find((line) => line.startsWith('event:'))?.slice(6).trim() || 'message';
            const data = lines.filter((line) => line.startsWith('data:')).map((line) => line.slice(5).trimStart()).join('\n');
            if (data) yield { event, data };
        }
    }
    if (buffer.trim()) {
        const lines = buffer.split('\n');
        const event = lines.find((line) => line.startsWith('event:'))?.slice(6).trim() || 'message';
        const data = lines.filter((line) => line.startsWith('data:')).map((line) => line.slice(5).trimStart()).join('\n');
        if (data) yield { event, data };
    }
}

const streamText = async function* (
    fetcher: Fetcher,
    model: TextModel,
    apiKey: string,
    system: string,
    prompt: string,
    references: GeminiReference[],
    signal: AbortSignal,
): AsyncIterable<string> {
    ensureReferenceSupport(model, references);
    const isAnthropic = model.provider === 'anthropic';
    const response = await assertOk(await fetcher(
        isAnthropic ? 'https://api.anthropic.com/v1/messages' : ENDPOINTS[model.provider as Exclude<ProviderId, 'anthropic'>],
        {
            method: 'POST',
            signal,
            headers: isAnthropic ? {
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
                'anthropic-dangerous-direct-browser-access': 'true',
                'Content-Type': 'application/json',
            } : openAiHeaders(apiKey),
            body: JSON.stringify(isAnthropic
                ? anthropicBody(model, system, prompt, references, { stream: true })
                : openAiBody(model, system, prompt, references, { stream: true, json: false })),
        },
    ), model);

    for await (const item of sseData(response)) {
        if (item.data === '[DONE]') return;
        let parsed: Record<string, unknown>;
        try { parsed = JSON.parse(item.data) as Record<string, unknown>; } catch { continue; }
        if (isAnthropic) {
            if (item.event !== 'content_block_delta') continue;
            const delta = parsed.delta as { type?: unknown; text?: unknown } | undefined;
            if (delta?.type === 'text_delta' && typeof delta.text === 'string') yield delta.text;
            continue;
        }
        const choices = Array.isArray(parsed.choices) ? parsed.choices : [];
        const first = choices[0] as { delta?: { content?: unknown } } | undefined;
        if (typeof first?.delta?.content === 'string') yield first.delta.content;
    }
};

export const createTextClient = ({
    modelId,
    apiKey,
    fetcher = fetch,
}: {
    modelId: TextModelId;
    apiKey: string;
    fetcher?: Fetcher;
}): TextClient => {
    const model = getTextModel(modelId);
    return {
        async planDirections(brief, references, signal) {
            const request = buildDirectionRequest({ brief, references });
            const text = await requestText(
                fetcher,
                model,
                apiKey,
                `${request.systemInstruction}\nReturn valid JSON only.`,
                `${request.prompt}\nReturn a JSON object with one property named directions containing the three directions.`,
                references,
                signal,
                true,
            );
            const parsed = parseJsonText(text);
            const value = parsed && typeof parsed === 'object' && !Array.isArray(parsed) && 'directions' in parsed
                ? (parsed as { directions: unknown }).directions
                : parsed;
            return parseDesignDirections(value);
        },

        async *streamArtifact(brief, direction, references, signal) {
            const request = buildArtifactRequest({ brief, direction, references });
            yield* streamText(fetcher, model, apiKey, request.systemInstruction, request.prompt, references, signal);
        },

        async generateVariation(input, signal) {
            const request = buildVariationRequest(input);
            const text = await requestText(fetcher, model, apiKey, request.systemInstruction, request.prompt, input.references, signal, false);
            return stripMarkdownFence(text);
        },

        async editArtifact(input, signal) {
            const request = buildVisualEditRequest(input);
            const text = await requestText(
                fetcher,
                model,
                apiKey,
                `${request.systemInstruction}\nReturn valid JSON only.`,
                request.prompt,
                [],
                signal,
                true,
            );
            return parseVisualEdit(parseJsonText(text));
        },
    };
};
