import { describe, expect, it, vi } from 'vitest';
import { generateOpenAIImage } from './client';

describe('OpenAI image client', () => {
    it('uses the official GPT Image 2 generation endpoint without placing the key in the URL', async () => {
        const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({
            data: [{ b64_json: 'generated-base64' }],
        }), { status: 200, headers: { 'content-type': 'application/json' } }));

        const result = await generateOpenAIImage('openai-test-key', {
            prompt: 'A calm editorial dashboard',
            size: '1536x1024',
            quality: 'medium',
        }, new AbortController().signal, fetcher);

        expect(result).toEqual([{ base64: 'generated-base64', mimeType: 'image/png' }]);
        expect(fetcher.mock.calls[0][0]).toBe('https://api.openai.com/v1/images/generations');
        expect(fetcher.mock.calls[0][0]).not.toContain('openai-test-key');
        expect(fetcher.mock.calls[0][1]?.headers).toEqual(expect.objectContaining({ Authorization: 'Bearer openai-test-key' }));
        expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toEqual({
            model: 'gpt-image-2',
            prompt: 'A calm editorial dashboard',
            size: '1536x1024',
            quality: 'medium',
            output_format: 'png',
        });
    });

    it('turns OpenAI safety responses into an actionable message', async () => {
        const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({
            error: { code: 'moderation_blocked', message: 'blocked' },
        }), { status: 400, headers: { 'content-type': 'application/json' } }));

        await expect(generateOpenAIImage('key', {
            prompt: 'blocked prompt',
            size: '1024x1024',
            quality: 'low',
        }, new AbortController().signal, fetcher)).rejects.toThrow(/safety system/i);
    });

    it('stops image generation when the provider never finishes', async () => {
        const fetcher = vi.fn(() => new Promise<Response>(() => {}));

        const outcome = await Promise.race([
            generateOpenAIImage('key', {
                prompt: 'A calm editorial dashboard',
                size: '1024x1024',
                quality: 'low',
            }, new AbortController().signal, fetcher, 25).then(
                () => 'completed',
                (error: Error) => error.message,
            ),
            new Promise<string>((resolve) => setTimeout(() => resolve('still-pending'), 100)),
        ]);

        expect(outcome).toMatch(/did not finish within the allowed time/i);
    });
});
