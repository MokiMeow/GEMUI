import { createGenAI } from '../../utils/genai';
import { createRequestDeadline } from '../requests/deadline';
import { getImageModel, TEXT_MODEL, type ImageModelId, type ImageSize } from './models';
import {
    buildArtifactRequest,
    buildDirectionRequest,
    buildVariationRequest,
    buildVisualEditRequest,
    type DesignBrief,
} from './prompts';
import {
    parseDesignDirections,
    parseVisualEdit,
    type DesignDirection,
    type ReferenceManifestItem,
    type VisualEditResponse,
} from './schemas';

interface GeminiResponse {
    text?: string;
    candidates?: unknown;
}

interface GeminiChunk {
    text?: string;
}

interface GeminiModelsApi {
    generateContent?: (request: Record<string, unknown>) => Promise<GeminiResponse>;
    generateContentStream?: (request: Record<string, unknown>) => Promise<AsyncIterable<GeminiChunk>>;
}

interface GeminiSdk {
    models: GeminiModelsApi;
}

export type GeminiSdkFactory = (apiKey: string) => Promise<GeminiSdk>;

export interface GeminiReference extends ReferenceManifestItem {
    base64?: string;
    mimeType?: string;
}

export interface GenerateImageInput {
    model: ImageModelId;
    prompt: string;
    aspectRatio: string;
    imageSize: ImageSize;
    references?: GeminiReference[];
}

export class GeminiRequestError extends Error {
    readonly code: string;
    readonly model: string;

    constructor(code: string, model: string, message: string) {
        super(message);
        this.name = 'GeminiRequestError';
        this.code = code;
        this.model = model;
    }
}

const publicError = (error: unknown, model: string): GeminiRequestError => {
    const rawCode = error && typeof error === 'object' && 'code' in error
        ? String((error as { code?: unknown }).code || 'REQUEST_FAILED')
        : 'REQUEST_FAILED';
    const message = rawCode === '429'
        ? `${model} hit a Gemini quota. This can be the project tier, daily, token, request, or spend limit. Check Google AI Studio, then retry.`
        : rawCode === '401' || rawCode === '403'
            ? `${model} could not be accessed. Check your Gemini API key and model access.`
            : `${model} request failed. Please try again.`;
    return new GeminiRequestError(rawCode, model, message);
};

const content = (prompt: string, references: readonly GeminiReference[]) => [{
    role: 'user',
    parts: [
        { text: prompt },
        ...references
            .filter((reference) => reference.base64 && reference.mimeType)
            .map((reference) => ({
                inlineData: { data: reference.base64 as string, mimeType: reference.mimeType as string },
            })),
    ],
}];

const parseJson = (text: string | undefined): unknown => {
    if (!text?.trim()) throw new Error('Gemini returned an empty structured response');
    return JSON.parse(text);
};

const stripMarkdownFence = (value: string): string => {
    let html = value.trim();
    if (html.startsWith('```html')) html = html.slice(7).trimStart();
    else if (html.startsWith('```')) html = html.slice(3).trimStart();
    if (html.endsWith('```')) html = html.slice(0, -3).trimEnd();
    return html;
};

export interface GeminiClient {
    planDirections(
        brief: DesignBrief,
        references: GeminiReference[],
        signal: AbortSignal,
    ): Promise<DesignDirection[]>;
    streamArtifact(
        brief: DesignBrief,
        direction: DesignDirection,
        references: GeminiReference[],
        signal: AbortSignal,
    ): AsyncIterable<string>;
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
    generateImage(input: GenerateImageInput, signal: AbortSignal): Promise<GeminiResponse>;
}

export const createGeminiClient = (
    apiKey: string,
    sdkFactory?: GeminiSdkFactory,
    totalRequestTimeoutMs = 180_000,
): GeminiClient => {
    const factory = sdkFactory || (async (key: string) => (
        await createGenAI(key) as unknown as GeminiSdk
    ));
    const sdk = () => factory(apiKey);

    return {
        async planDirections(brief, references, signal) {
            const request = buildDirectionRequest({ brief, references });
            try {
                const ai = await sdk();
                if (!ai.models.generateContent) throw new Error('Gemini generateContent is unavailable');
                const response = await ai.models.generateContent({
                    model: TEXT_MODEL.id,
                    contents: content(request.prompt, references),
                    config: {
                        abortSignal: signal,
                        systemInstruction: request.systemInstruction,
                        responseMimeType: 'application/json',
                        responseSchema: request.responseSchema,
                    },
                });
                return parseDesignDirections(parseJson(response.text));
            } catch (error) {
                if (signal.aborted) throw error;
                if (error instanceof GeminiRequestError) throw error;
                throw publicError(error, TEXT_MODEL.id);
            }
        },

        async *streamArtifact(brief, direction, references, signal) {
            const request = buildArtifactRequest({ brief, direction, references });
            try {
                const ai = await sdk();
                if (!ai.models.generateContentStream) throw new Error('Gemini streaming is unavailable');
                const stream = await ai.models.generateContentStream({
                    model: TEXT_MODEL.id,
                    contents: content(request.prompt, references),
                    config: {
                        abortSignal: signal,
                        systemInstruction: request.systemInstruction,
                    },
                });
                for await (const chunk of stream) {
                    if (signal.aborted) return;
                    if (typeof chunk.text === 'string') yield chunk.text;
                }
            } catch (error) {
                if (signal.aborted) throw error;
                throw publicError(error, TEXT_MODEL.id);
            }
        },

        async generateVariation(input, signal) {
            const request = buildVariationRequest(input);
            try {
                const ai = await sdk();
                if (!ai.models.generateContent) throw new Error('Gemini generateContent is unavailable');
                const response = await ai.models.generateContent({
                    model: TEXT_MODEL.id,
                    contents: content(request.prompt, input.references),
                    config: { abortSignal: signal, systemInstruction: request.systemInstruction },
                });
                return stripMarkdownFence(response.text || '');
            } catch (error) {
                if (signal.aborted) throw error;
                throw publicError(error, TEXT_MODEL.id);
            }
        },

        async editArtifact(input, signal) {
            const request = buildVisualEditRequest(input);
            try {
                const ai = await sdk();
                if (!ai.models.generateContent) throw new Error('Gemini generateContent is unavailable');
                const response = await ai.models.generateContent({
                    model: TEXT_MODEL.id,
                    contents: content(request.prompt, []),
                    config: {
                        abortSignal: signal,
                        systemInstruction: request.systemInstruction,
                        responseMimeType: 'application/json',
                        responseSchema: request.responseSchema,
                    },
                });
                return parseVisualEdit(parseJson(response.text));
            } catch (error) {
                if (signal.aborted) throw error;
                throw publicError(error, TEXT_MODEL.id);
            }
        },

        async generateImage(input, signal) {
            const model = getImageModel(input.model);
            const deadline = createRequestDeadline(signal, totalRequestTimeoutMs, () => new GeminiRequestError(
                'TOTAL_TIMEOUT',
                model.id,
                `${model.label} did not finish within the allowed time. Try again or choose another image model.`,
            ));
            try {
                const ai = await deadline.race(sdk());
                if (!ai.models.generateContent) throw new Error('Gemini generateContent is unavailable');
                return await deadline.race(ai.models.generateContent({
                    model: model.id,
                    contents: content(input.prompt, input.references || []),
                    config: {
                        abortSignal: deadline.signal,
                        responseModalities: ['TEXT', 'IMAGE'],
                        imageConfig: { aspectRatio: input.aspectRatio, imageSize: input.imageSize },
                    },
                }));
            } catch (error) {
                if (signal.aborted) throw error;
                if (error instanceof GeminiRequestError) throw error;
                throw publicError(error, model.id);
            } finally {
                deadline.cleanup();
            }
        },
    };
};
