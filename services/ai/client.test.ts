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
    it('times out before response headers when a provider request hangs', async () => {
        const fetcher = vi.fn(() => new Promise<Response>(() => {}));
        const client = createTextClient({
            modelId: 'gemini-3.6-flash',
            apiKey: 'test-key',
            fetcher,
            requestTimeoutMs: 20,
        });

        const outcome = await Promise.race([
            client.planDirections(brief, [], new AbortController().signal).then(
                () => 'completed',
                (error: Error) => error.message,
            ),
            new Promise<string>((resolve) => setTimeout(() => resolve('still-pending'), 80)),
        ]);

        expect(outcome).toMatch(/did not start responding/i);
    });

    it('times out when response headers arrive but the JSON body never finishes', async () => {
        const body = new ReadableStream<Uint8Array>({ start() { /* Provider stalls after headers. */ } });
        const fetcher = vi.fn().mockResolvedValue(new Response(body, {
            status: 200,
            headers: { 'content-type': 'application/json' },
        }));
        const client = createTextClient({
            modelId: 'gemini-3.6-flash',
            apiKey: 'test-key',
            fetcher,
            totalRequestTimeoutMs: 25,
        });

        const outcome = await Promise.race([
            client.planDirections(brief, [], new AbortController().signal).then(
                () => 'completed',
                (error: Error) => error.message,
            ),
            new Promise<string>((resolve) => setTimeout(() => resolve('still-pending'), 100)),
        ]);

        expect(outcome).toMatch(/did not finish within the allowed time/i);
    });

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

    it('identifies Flash UI to Google on compatibility requests', async () => {
        const fetcher = vi.fn().mockResolvedValue(jsonResponse({ choices: [{ message: { content: JSON.stringify({ directions }) } }] }));
        const client = createTextClient({ modelId: 'gemini-3.6-flash', apiKey: 'test-key', fetcher });

        await client.planDirections(brief, [], new AbortController().signal);

        expect(fetcher.mock.calls[0][1]?.headers).toEqual(expect.objectContaining({
            'x-goog-api-client': 'flash-ui/1.0.0',
        }));
        expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toMatchObject({
            model: 'gemini-3.6-flash',
            reasoning_effort: 'low',
        });
    });

    it('accepts a provider operations envelope and sends the exact visual edit JSON contract', async () => {
        const operation = { type: 'setStyle', id: 'node-1', style: { 'font-size': '40px' } };
        const fetcher = vi.fn().mockResolvedValue(jsonResponse({
            choices: [{ message: { content: JSON.stringify({ operations: [operation] }) } }],
        }));
        const client = createTextClient({ modelId: 'deepseek-v4-flash', apiKey: 'test-key', fetcher });

        const result = await client.editArtifact({
            selectedId: 'node-1',
            selectedOuterHtml: '<h1 data-flashui-id="node-1">Heading</h1>',
            selectedComputedStyles: { fontSize: '54px' },
            currentHtml: '<!doctype html><html><body><h1 data-flashui-id="node-1">Heading</h1></body></html>',
            projectPrompt: 'Create a calm dashboard',
            direction,
            memory: [],
            instruction: 'Make the heading quieter',
        }, new AbortController().signal);

        expect(result).toEqual({ ops: [operation] });
        const request = JSON.parse(String(fetcher.mock.calls[0][1]?.body));
        const providerPrompt = request.messages[1].content as string;
        expect(providerPrompt).toContain('{"ops":[');
        expect(providerPrompt).toContain('{"type":"setText"');
        expect(providerPrompt).toContain('{"type":"replaceOuterHTML"');
        expect(providerPrompt).toContain('{"type":"delete"');
        expect(providerPrompt).toContain('background-color');
    });

    it('explains that Gemini Pro has no free API quota instead of calling every 429 temporary', async () => {
        const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({
            error: {
                code: 429,
                status: 'RESOURCE_EXHAUSTED',
                message: 'You exceeded your current quota. Please check your plan and billing details.',
                details: [{
                    '@type': 'type.googleapis.com/google.rpc.QuotaFailure',
                    violations: [{
                        quotaMetric: 'generativelanguage.googleapis.com/generate_content_free_tier_requests',
                        quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier',
                        quotaValue: '0',
                    }],
                }],
            },
        }), { status: 429, headers: { 'content-type': 'application/json' } }));
        const client = createTextClient({ modelId: 'gemini-3.1-pro-preview', apiKey: 'test-key', fetcher });

        await expect(client.planDirections(brief, [], new AbortController().signal)).rejects.toThrow(
            /no free API tier.*enable billing.*Gemini 3\.6 Flash/i,
        );
    });

    it('reports a Google quota category instead of claiming an unknown 429 is momentary', async () => {
        const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({
            error: {
                code: 429,
                status: 'RESOURCE_EXHAUSTED',
                message: 'Quota exceeded for GenerateContentInputTokensPerModelPerMinute-FreeTier.',
            },
        }), { status: 429, headers: { 'content-type': 'application/json' } }));
        const client = createTextClient({ modelId: 'gemini-3.6-flash', apiKey: 'test-key', fetcher });

        await expect(client.planDirections(brief, [], new AbortController().signal)).rejects.toThrow(
            /Google quota limit.*RPM, token, daily, or spend.*AI Studio/i,
        );
    });

    it('preserves a provider supplied retry delay instead of inventing a countdown', async () => {
        const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({
            error: { code: 429, message: 'Rate limit reached.' },
        }), {
            status: 429,
            headers: { 'content-type': 'application/json', 'retry-after': '17' },
        }));
        const client = createTextClient({ modelId: 'claude-sonnet-5', apiKey: 'test-key', fetcher });

        await expect(client.planDirections(brief, [], new AbortController().signal)).rejects.toThrow(/retry in 17 seconds/i);
    });

    it('fails a stream that stops producing data so one direction cannot hang forever', async () => {
        const body = new ReadableStream<Uint8Array>({
            start(controller) {
                controller.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"<!doctype html>"}}]}\n\n'));
            },
        });
        const fetcher = vi.fn().mockResolvedValue(new Response(body, {
            status: 200,
            headers: { 'content-type': 'text/event-stream' },
        }));
        const client = createTextClient({
            modelId: 'gemini-3.6-flash',
            apiKey: 'test-key',
            fetcher,
            streamInactivityMs: 20,
        });

        const consume = (async () => {
            for await (const chunk of client.streamArtifact(brief, direction, [], new AbortController().signal)) {
                // Consume until the provider finishes or the client detects inactivity.
                void chunk;
            }
            return 'completed';
        })().then(
            () => 'completed',
            (error: Error) => error.message,
        );
        const outcome = await Promise.race([
            consume,
            new Promise<string>((resolve) => setTimeout(() => resolve('still-pending'), 80)),
        ]);

        expect(outcome).toMatch(/stopped responding/i);
    });

    it('enforces a total stream deadline even when a provider keeps sending heartbeats', async () => {
        let interval: ReturnType<typeof setInterval> | undefined;
        const body = new ReadableStream<Uint8Array>({
            start(controller) {
                interval = setInterval(() => controller.enqueue(new TextEncoder().encode(': keep-alive\n\n')), 5);
            },
            cancel() {
                if (interval) clearInterval(interval);
            },
        });
        const fetcher = vi.fn().mockResolvedValue(new Response(body, {
            status: 200,
            headers: { 'content-type': 'text/event-stream' },
        }));
        const client = createTextClient({
            modelId: 'gemini-3.6-flash',
            apiKey: 'test-key',
            fetcher,
            streamInactivityMs: 100,
            totalRequestTimeoutMs: 30,
        });

        const consume = (async () => {
            for await (const chunk of client.streamArtifact(brief, direction, [], new AbortController().signal)) void chunk;
            return 'completed';
        })().then(
            () => 'completed',
            (error: Error) => error.message,
        );
        const outcome = await Promise.race([
            consume,
            new Promise<string>((resolve) => setTimeout(() => resolve('still-pending'), 120)),
        ]);

        expect(outcome).toMatch(/did not finish within the allowed time.*partial draft was kept/i);
    });

    it('turns a streamed provider quota event into a useful failure', async () => {
        const fetcher = vi.fn().mockResolvedValue(new Response([
            'event: error\n',
            'data: {"event_type":"error","error":{"code":429,"status":"RESOURCE_EXHAUSTED","message":"daily quota exhausted"}}\n\n',
        ].join(''), {
            status: 200,
            headers: { 'content-type': 'text/event-stream' },
        }));
        const client = createTextClient({ modelId: 'gemini-3.6-flash', apiKey: 'test-key', fetcher });

        const consume = async () => {
            for await (const chunk of client.streamArtifact(brief, direction, [], new AbortController().signal)) void chunk;
        };

        await expect(consume()).rejects.toThrow(/Google quota limit.*AI Studio/i);
    });

    it('rejects output cut off by a provider token limit', async () => {
        const stream = [
            'data: {"choices":[{"delta":{"content":"<!doctype html><html><body>Partial"}}]}\n\n',
            'data: {"choices":[{"delta":{},"finish_reason":"length"}]}\n\n',
            'data: [DONE]\n\n',
        ];
        const fetcher = vi.fn().mockResolvedValue(new Response(stream.join(''), {
            status: 200,
            headers: { 'content-type': 'text/event-stream' },
        }));
        const client = createTextClient({ modelId: 'deepseek-v4-flash', apiKey: 'test-key', fetcher });

        const consume = async () => {
            for await (const chunk of client.streamArtifact(brief, direction, [], new AbortController().signal)) {
                // The final provider event determines whether the draft is complete.
                void chunk;
            }
        };

        await expect(consume()).rejects.toThrow(/token limit/i);
    });

    it('uses Anthropic browser headers without leaking the key into the URL', async () => {
        const fetcher = vi.fn().mockResolvedValue(jsonResponse({
            content: [{ type: 'text', text: '{"ops":[{"type":"setText","id":"node-1","text":"Updated"}]}' }],
        }));
        const client = createTextClient({ modelId: 'claude-sonnet-5', apiKey: 'anthropic-test', fetcher });
        await client.editArtifact({
            selectedId: 'node-1',
            selectedOuterHtml: '<p data-flashui-id="node-1">Old</p>',
            selectedComputedStyles: { fontSize: '16px' },
            currentHtml: '<!doctype html><html><body><p data-flashui-id="node-1">Old</p></body></html>',
            projectPrompt: 'Create a useful page',
            direction,
            memory: [],
            instruction: 'Update',
        }, new AbortController().signal);

        expect(fetcher.mock.calls[0][0]).toBe('https://api.anthropic.com/v1/messages');
        expect(fetcher.mock.calls[0][0]).not.toContain('anthropic-test');
        expect(fetcher.mock.calls[0][1]?.headers).toEqual(expect.objectContaining({
            'x-api-key': 'anthropic-test',
            'anthropic-dangerous-direct-browser-access': 'true',
        }));
    });
});
