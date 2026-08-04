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
import { createRequestDeadline, type RequestDeadline } from '../requests/deadline';
import { getTextModel, type ProviderId, type TextModel, type TextModelId } from './models';

type Fetcher = typeof fetch;

const DEFAULT_REQUEST_TIMEOUT_MS = 30_000;
const DEFAULT_STREAM_INACTIVITY_MS = 45_000;
const DEFAULT_TOTAL_REQUEST_TIMEOUT_MS = 180_000;

export interface TextClient {
    planDirections(brief: DesignBrief, references: GeminiReference[], signal: AbortSignal): Promise<DesignDirection[]>;
    streamArtifact(brief: DesignBrief, direction: DesignDirection, references: GeminiReference[], signal: AbortSignal): AsyncIterable<string>;
    generateVariation(input: {
        brief: DesignBrief;
        direction: DesignDirection;
        references: GeminiReference[];
        currentHtml: string;
        instruction: string;
        memory?: string[];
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
    if (status === 429 && model.provider === 'google' && model.id === 'gemini-3.1-pro-preview') {
        return 'Gemini 3.1 Pro has no free API tier. Enable billing for this Google project or switch to Gemini 3.6 Flash.';
    }
    if (status === 429 && model.provider === 'google') {
        return `${model.label} hit a Google quota limit (RPM, token, daily, or spend). Check this project in Google AI Studio, then retry.`;
    }
    if (status === 400 && model.provider === 'google' && /free tier|billing|failed_precondition/i.test(detail)) {
        return `${model.label} is not available on this project's current Gemini tier or region. Check billing and model access in Google AI Studio.`;
    }
    if (status === 429) return `${model.label} reached the provider quota or rate limit. Check the provider console, then retry.`;
    if (status === 402) return `${model.label} needs available provider credit before it can generate.`;
    if (status >= 500) return `${model.label} is temporarily unavailable. Retry this direction in a moment.`;
    return detail ? `${model.label}: ${detail}` : `${model.label} request failed. Retry this direction.`;
};

const readErrorDetail = async (response: Response): Promise<string> => {
    try {
        const body = await response.json() as Record<string, unknown>;
        const nested = body.error && typeof body.error === 'object' ? body.error as Record<string, unknown> : null;
        const message = nested?.message ?? body.message ?? body.error;
        if (typeof message === 'string') return message.slice(0, 300);
        return JSON.stringify(nested ?? body).slice(0, 300);
    } catch {
        return '';
    }
};

const retryAfterSeconds = (response: Response): number | null => {
    const value = response.headers.get('retry-after')?.trim();
    if (!value) return null;
    const seconds = Number(value);
    if (Number.isFinite(seconds) && seconds >= 0) return Math.ceil(seconds);
    const date = Date.parse(value);
    return Number.isFinite(date) ? Math.max(0, Math.ceil((date - Date.now()) / 1000)) : null;
};

const assertOk = async (response: Response, model: TextModel): Promise<Response> => {
    if (response.ok) return response;
    const detail = await readErrorDetail(response);
    const retryIn = retryAfterSeconds(response);
    const retryHint = retryIn === null ? '' : ` Retry in ${retryIn} second${retryIn === 1 ? '' : 's'}.`;
    throw new ProviderRequestError(model.provider, model.id, String(response.status), `${providerErrorMessage(model, response.status, detail)}${retryHint}`);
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

const openAiHeaders = (apiKey: string, provider: ProviderId) => ({
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    ...(provider === 'google' ? { 'x-goog-api-client': 'flash-ui/1.0.0' } : {}),
});

const fetchWithTimeout = async (
    fetcher: Fetcher,
    input: RequestInfo | URL,
    init: RequestInit,
    model: TextModel,
    signal: AbortSignal,
    timeoutMs: number,
): Promise<Response> => {
    const controller = new AbortController();
    const forwardAbort = () => controller.abort(signal.reason);
    if (signal.aborted) forwardAbort();
    else signal.addEventListener('abort', forwardAbort, { once: true });

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
            controller.abort();
            reject(new ProviderRequestError(
                model.provider,
                model.id,
                'REQUEST_TIMEOUT',
                `${model.label} did not start responding. Retry this direction.`,
            ));
        }, timeoutMs);
    });

    try {
        return await Promise.race([
            fetcher(input, { ...init, signal: controller.signal }),
            timeout,
        ]);
    } finally {
        if (timeoutId !== undefined) clearTimeout(timeoutId);
        signal.removeEventListener('abort', forwardAbort);
    }
};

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
    if (model.provider === 'google') {
        body.max_completion_tokens = options.stream ? 65_536 : 16_384;
        body.reasoning_effort = 'low';
    }
    if (model.provider === 'openai') {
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
    requestTimeoutMs: number,
    totalRequestTimeoutMs: number,
): Promise<string> => {
    ensureReferenceSupport(model, references);
    const isAnthropic = model.provider === 'anthropic';
    const deadline = createRequestDeadline(signal, totalRequestTimeoutMs, () => new ProviderRequestError(
        model.provider,
        model.id,
        'TOTAL_TIMEOUT',
        `${model.label} did not finish within the allowed time. Retry this direction or choose another model.`,
    ));
    try {
        const response = await deadline.race(fetchWithTimeout(fetcher,
            isAnthropic ? 'https://api.anthropic.com/v1/messages' : ENDPOINTS[model.provider as Exclude<ProviderId, 'anthropic'>],
            {
                method: 'POST',
                headers: isAnthropic ? {
                    'x-api-key': apiKey,
                    'anthropic-version': '2023-06-01',
                    'anthropic-dangerous-direct-browser-access': 'true',
                    'Content-Type': 'application/json',
                } : openAiHeaders(apiKey, model.provider),
                body: JSON.stringify(isAnthropic
                    ? anthropicBody(model, system, prompt, references, { stream: false })
                    : openAiBody(model, system, prompt, references, { stream: false, json })),
            },
            model,
            deadline.signal,
            requestTimeoutMs,
        ).then((result) => assertOk(result, model)));
        const body = await deadline.race(response.json()) as Record<string, unknown>;
        if (isAnthropic) {
            if (body.stop_reason === 'max_tokens') {
                throw new ProviderRequestError(model.provider, model.id, 'TOKEN_LIMIT', `${model.label} reached its output token limit. Retry this direction.`);
            }
            const content = Array.isArray(body.content) ? body.content : [];
            return content
                .filter((block): block is { type: string; text: string } => Boolean(block) && typeof block === 'object' && (block as { type?: unknown }).type === 'text' && typeof (block as { text?: unknown }).text === 'string')
                .map((block) => block.text)
                .join('');
        }
        const choices = Array.isArray(body.choices) ? body.choices : [];
        const first = choices[0] as { finish_reason?: unknown; message?: { content?: unknown } } | undefined;
        if (first?.finish_reason === 'length') {
            throw new ProviderRequestError(model.provider, model.id, 'TOKEN_LIMIT', `${model.label} reached its output token limit. Retry this direction.`);
        }
        return typeof first?.message?.content === 'string' ? first.message.content : '';
    } finally {
        deadline.cleanup();
    }
};

const readStreamChunk = <T>(
    reader: ReadableStreamDefaultReader<T>,
    model: TextModel,
    inactivityMs: number,
    deadline: RequestDeadline,
): Promise<ReadableStreamReadResult<T>> => {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const inactivity = new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new ProviderRequestError(
            model.provider,
            model.id,
            'STREAM_TIMEOUT',
            `${model.label} stopped responding. The partial draft was kept so you can retry this direction.`,
        )), inactivityMs);
    });
    return deadline.race(Promise.race([reader.read(), inactivity])).finally(() => {
        if (timeout !== undefined) clearTimeout(timeout);
    });
};

async function* sseData(response: Response, model: TextModel, inactivityMs: number, deadline: RequestDeadline): AsyncIterable<{ event: string; data: string }> {
    if (!response.body) throw new Error('The provider returned no response stream.');
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finished = false;
    try {
        while (!finished) {
            const result = await readStreamChunk(reader, model, inactivityMs, deadline);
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
    } finally {
        try { await reader.cancel(); } catch { /* The provider may already have closed the stream. */ }
        reader.releaseLock();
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
    requestTimeoutMs: number,
    streamInactivityMs: number,
    totalRequestTimeoutMs: number,
): AsyncIterable<string> {
    ensureReferenceSupport(model, references);
    const isAnthropic = model.provider === 'anthropic';
    const deadline = createRequestDeadline(signal, totalRequestTimeoutMs, () => new ProviderRequestError(
        model.provider,
        model.id,
        'TOTAL_TIMEOUT',
        `${model.label} did not finish within the allowed time. The partial draft was kept so you can retry this direction or choose another model.`,
    ));
    try {
    const response = await deadline.race(fetchWithTimeout(fetcher,
        isAnthropic ? 'https://api.anthropic.com/v1/messages' : ENDPOINTS[model.provider as Exclude<ProviderId, 'anthropic'>],
        {
            method: 'POST',
            headers: isAnthropic ? {
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
                'anthropic-dangerous-direct-browser-access': 'true',
                'Content-Type': 'application/json',
            } : openAiHeaders(apiKey, model.provider),
            body: JSON.stringify(isAnthropic
                ? anthropicBody(model, system, prompt, references, { stream: true })
                : openAiBody(model, system, prompt, references, { stream: true, json: false })),
        },
        model,
        deadline.signal,
        requestTimeoutMs,
    ).then((result) => assertOk(result, model)));

    for await (const item of sseData(response, model, streamInactivityMs, deadline)) {
        if (item.data === '[DONE]') return;
        let parsed: Record<string, unknown>;
        try { parsed = JSON.parse(item.data) as Record<string, unknown>; } catch { continue; }
        const streamError = parsed.error && typeof parsed.error === 'object'
            ? parsed.error as Record<string, unknown>
            : null;
        if (item.event === 'error' || parsed.event_type === 'error' || streamError) {
            const code = String(streamError?.code ?? parsed.code ?? 'STREAM_ERROR');
            const detail = String(streamError?.message ?? parsed.message ?? 'The provider ended the stream with an error.');
            const status = Number(code) || (/quota|rate|resource_exhausted/i.test(`${code} ${detail}`) ? 429 : 500);
            throw new ProviderRequestError(model.provider, model.id, code, providerErrorMessage(model, status, detail));
        }
        if (isAnthropic) {
            if (item.event === 'message_delta') {
                const delta = parsed.delta as { stop_reason?: unknown } | undefined;
                if (delta?.stop_reason === 'max_tokens') {
                    throw new ProviderRequestError(model.provider, model.id, 'TOKEN_LIMIT', `${model.label} reached its output token limit. Retry this direction.`);
                }
                continue;
            }
            if (item.event !== 'content_block_delta') continue;
            const delta = parsed.delta as { type?: unknown; text?: unknown } | undefined;
            if (delta?.type === 'text_delta' && typeof delta.text === 'string') yield delta.text;
            continue;
        }
        const choices = Array.isArray(parsed.choices) ? parsed.choices : [];
        const first = choices[0] as { delta?: { content?: unknown }; finish_reason?: unknown } | undefined;
        if (first?.finish_reason === 'length') {
            throw new ProviderRequestError(model.provider, model.id, 'TOKEN_LIMIT', `${model.label} reached its output token limit. Retry this direction.`);
        }
        if (typeof first?.delta?.content === 'string') yield first.delta.content;
    }
    } finally {
        deadline.cleanup();
    }
};

export const createTextClient = ({
    modelId,
    apiKey,
    fetcher = fetch,
    requestTimeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
    streamInactivityMs = DEFAULT_STREAM_INACTIVITY_MS,
    totalRequestTimeoutMs = DEFAULT_TOTAL_REQUEST_TIMEOUT_MS,
}: {
    modelId: TextModelId;
    apiKey: string;
    fetcher?: Fetcher;
    requestTimeoutMs?: number;
    streamInactivityMs?: number;
    totalRequestTimeoutMs?: number;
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
                requestTimeoutMs,
                totalRequestTimeoutMs,
            );
            const parsed = parseJsonText(text);
            const value = parsed && typeof parsed === 'object' && !Array.isArray(parsed) && 'directions' in parsed
                ? (parsed as { directions: unknown }).directions
                : parsed;
            return parseDesignDirections(value);
        },

        async *streamArtifact(brief, direction, references, signal) {
            const request = buildArtifactRequest({ brief, direction, references });
            yield* streamText(fetcher, model, apiKey, request.systemInstruction, request.prompt, references, signal, requestTimeoutMs, streamInactivityMs, totalRequestTimeoutMs);
        },

        async generateVariation(input, signal) {
            const request = buildVariationRequest(input);
            const text = await requestText(fetcher, model, apiKey, request.systemInstruction, request.prompt, input.references, signal, false, requestTimeoutMs, totalRequestTimeoutMs);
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
                requestTimeoutMs,
                totalRequestTimeoutMs,
            );
            return parseVisualEdit(parseJsonText(text));
        },
    };
};
