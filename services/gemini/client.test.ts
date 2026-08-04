import { describe, expect, it, vi } from 'vitest';
import { createGeminiClient } from './client';
import { createDesignBriefFromPrompt } from './prompts';

const directions = [
    {
        name: 'Editorial path',
        rationale: 'Makes the story easy to scan before committing to the primary task.',
        signature: 'A chapter rail that tracks the active story section.',
        colors: [
            { name: 'Paper', value: '#f7f3ea' },
            { name: 'Ink', value: '#171717' },
            { name: 'Signal', value: '#d9482b' },
            { name: 'Rule', value: '#b8b0a2' },
        ],
        typography: { display: 'Humanist sans', body: 'Readable sans' },
        layout: 'Narrative sections around one primary action.',
        motion: 'Section progress updates without decorative motion.',
    },
    {
        name: 'Task workspace',
        rationale: 'Keeps actions and current state visible for repeat use.',
        signature: 'A compact command strip paired with a live work surface.',
        colors: [
            { name: 'Canvas', value: '#f4f6f8' },
            { name: 'Text', value: '#18212b' },
            { name: 'Action', value: '#1769aa' },
            { name: 'Border', value: '#cad2dc' },
        ],
        typography: { display: 'UI sans', body: 'UI sans' },
        layout: 'Persistent controls beside an adaptive workspace.',
        motion: 'Only state transitions and progress feedback.',
    },
    {
        name: 'Visual showcase',
        rationale: 'Lets high-value visual content lead while retaining clear navigation.',
        signature: 'A responsive focal stage with contextual controls.',
        colors: [
            { name: 'Night', value: '#111827' },
            { name: 'Cloud', value: '#f9fafb' },
            { name: 'Accent', value: '#7c3aed' },
            { name: 'Muted', value: '#9ca3af' },
        ],
        typography: { display: 'Display sans', body: 'Neutral sans' },
        layout: 'Large focal content followed by proof and action.',
        motion: 'Subtle focal transitions with a reduced-motion fallback.',
    },
];

describe('Gemini client', () => {
    it('uses the stable text model, structured schema, and caller abort signal', async () => {
        const generateContent = vi.fn().mockResolvedValue({ text: JSON.stringify(directions) });
        const factory = vi.fn().mockResolvedValue({ models: { generateContent } });
        const controller = new AbortController();
        const client = createGeminiClient('test-key', factory);

        await client.planDirections(createDesignBriefFromPrompt('A calm reading app'), [], controller.signal);

        expect(generateContent).toHaveBeenCalledWith(expect.objectContaining({
            model: 'gemini-3.6-flash',
            config: expect.objectContaining({
                abortSignal: controller.signal,
                responseMimeType: 'application/json',
                responseSchema: expect.any(Object),
            }),
        }));
    });

    it('passes cancellation into streamed artifact generation', async () => {
        const stream = (async function* () {
            yield { text: '<!doctype html>' };
            yield { text: '<html></html>' };
        })();
        const generateContentStream = vi.fn().mockResolvedValue(stream);
        const factory = vi.fn().mockResolvedValue({ models: { generateContentStream } });
        const controller = new AbortController();
        const client = createGeminiClient('test-key', factory);

        const chunks: string[] = [];
        for await (const chunk of client.streamArtifact(
            createDesignBriefFromPrompt('A calm reading app'),
            directions[0],
            [],
            controller.signal,
        )) chunks.push(chunk);

        expect(chunks).toEqual(['<!doctype html>', '<html></html>']);
        expect(generateContentStream).toHaveBeenCalledWith(expect.objectContaining({
            model: 'gemini-3.6-flash',
            config: expect.objectContaining({ abortSignal: controller.signal }),
        }));
    });

    it('returns a public error without leaking SDK request details', async () => {
        const generateContent = vi.fn().mockRejectedValue({
            code: 429,
            message: 'quota failed for key test-key and secret request body',
            request: { apiKey: 'test-key' },
        });
        const factory = vi.fn().mockResolvedValue({ models: { generateContent } });
        const client = createGeminiClient('test-key', factory);

        await expect(client.planDirections(createDesignBriefFromPrompt('Reader'), [], new AbortController().signal))
            .rejects.toMatchObject({
                name: 'GeminiRequestError',
                code: '429',
                model: 'gemini-3.6-flash',
                message: expect.not.stringContaining('test-key'),
            });
    });

    it('explains that a 429 may be a Gemini tier, daily, token, request, or spend quota', async () => {
        const generateContent = vi.fn().mockRejectedValue({ code: 429, message: 'RESOURCE_EXHAUSTED' });
        const factory = vi.fn().mockResolvedValue({ models: { generateContent } });
        const client = createGeminiClient('test-key', factory);

        await expect(client.generateImage({
            model: 'gemini-3.1-flash-image',
            prompt: 'A calm landscape',
            aspectRatio: '1:1',
            imageSize: '1K',
        }, new AbortController().signal)).rejects.toThrow(/quota.*tier.*daily.*token.*request.*spend.*AI Studio/i);
    });

    it('stops SDK image generation when Gemini never finishes', async () => {
        const generateContent = vi.fn(() => new Promise<never>(() => {}));
        const factory = vi.fn().mockResolvedValue({ models: { generateContent } });
        const client = createGeminiClient('test-key', factory, 25);

        const outcome = await Promise.race([
            client.generateImage({
                model: 'gemini-3.1-flash-image',
                prompt: 'A calm landscape',
                aspectRatio: '1:1',
                imageSize: '1K',
            }, new AbortController().signal).then(
                () => 'completed',
                (error: Error) => error.message,
            ),
            new Promise<string>((resolve) => setTimeout(() => resolve('still-pending'), 100)),
        ]);

        expect(outcome).toMatch(/did not finish within the allowed time/i);
    });
});
