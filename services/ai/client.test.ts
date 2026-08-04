import { describe, expect, it, vi } from 'vitest';
import { createTextClient } from './client';

const directions = [
    { name: 'One', rationale: 'Reason one', signature: 'Signature one', colors: [{ name: 'A', value: '#111' }, { name: 'B', value: '#222' }, { name: 'C', value: '#333' }, { name: 'D', value: '#444' }], typography: { display: 'Display', body: 'Body' }, layout: 'Layout one', motion: 'Motion one' },
    { name: 'Two', rationale: 'Reason two', signature: 'Signature two', colors: [{ name: 'A', value: '#111' }, { name: 'B', value: '#222' }, { name: 'C', value: '#333' }, { name: 'D', value: '#444' }], typography: { display: 'Display', body: 'Body' }, layout: 'Layout two', motion: 'Motion two' },
    { name: 'Three', rationale: 'Reason three', signature: 'Signature three', colors: [{ name: 'A', value: '#111' }, { name: 'B', value: '#222' }, { name: 'C', value: '#333' }, { name: 'D', value: '#444' }], typography: { display: 'Display', body: 'Body' }, layout: 'Layout three', motion: 'Motion three' },
];

const brief = {
    subject: 'Portfolio', audience: 'Investors', primaryTask: 'Review holdings', requiredContent: [], requiredInteractions: [], density: 'balanced' as const, tone: 'calm', viewport: 'laptop' as const, motion: 'subtle' as const, preserve: [],
};

const direction = directions[0];

const jsonResponse = (body: unknown) => new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
});

describe('provider text client', () => {
    it('routes OpenAI-compatible requests to the selected official endpoint', async () => {
        const fetcher = vi.fn().mockResolvedValue(jsonResponse({ choices: [{ message: { content: JSON.stringify(directions) } }] }));
        const client = createTextClient({ modelId: 'deepseek-v4-flash', apiKey: 'test-key', fetcher });

        const result = await client.planDirections(brief, [], new AbortController().signal);

        expect(result).toHaveLength(3);
        expect(fetcher).toHaveBeenCalledWith('https://api.deepseek.com/chat/completions', expect.objectContaining({
            method: 'POST',
            headers: expect.objectContaining({ Authorization: 'Bearer test-key' }),
        }));
        const request = JSON.parse(String(fetcher.mock.calls[0][1]?.body));
        expect(request).toMatchObject({ model: 'deepseek-v4-flash', response_format: { type: 'json_object' } });
        expect(request.thinking).toEqual({ type: 'disabled' });
    });

    it('streams only final text deltas and ignores reasoning deltas', async () => {
        const stream = [
            'data: {"choices":[{"delta":{"reasoning_content":"thinking"}}]}\n\n',
            'data: {"choices":[{"delta":{"content":"<!doctype html>"}}]}\n\n',
            'data: {"choices":[{"delta":{"content":"<html></html>"}}]}\n\n',
            'data: [DONE]\n\n',
        ];
        const fetcher = vi.fn().mockResolvedValue(new Response(stream.join(''), {
            status: 200,
            headers: { 'content-type': 'text/event-stream' },
        }));
        const client = createTextClient({ modelId: 'kimi-k2.7-code-highspeed', apiKey: 'test-key', fetcher });
        const chunks: string[] = [];

        for await (const chunk of client.streamArtifact(brief, direction, [], new AbortController().signal)) chunks.push(chunk);

        expect(chunks).toEqual(['<!doctype html>', '<html></html>']);
    });

    it('uses Anthropic browser headers without leaking the key into the URL', async () => {
        const fetcher = vi.fn().mockResolvedValue(jsonResponse({
            content: [{ type: 'text', text: '{"ops":[{"type":"setText","id":"node-1","text":"Updated"}]}' }],
        }));
        const client = createTextClient({ modelId: 'claude-sonnet-5', apiKey: 'anthropic-test', fetcher });
        await client.editArtifact({ selectedId: 'node-1', selectedOuterHtml: '<p>Old</p>', instruction: 'Update' }, new AbortController().signal);

        expect(fetcher.mock.calls[0][0]).toBe('https://api.anthropic.com/v1/messages');
        expect(fetcher.mock.calls[0][0]).not.toContain('anthropic-test');
        expect(fetcher.mock.calls[0][1]?.headers).toEqual(expect.objectContaining({
            'x-api-key': 'anthropic-test',
            'anthropic-dangerous-direct-browser-access': 'true',
        }));
    });
});
