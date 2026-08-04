import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';

const SHARE_VERSION = 3;
const MAX_ENCODED_SHARE_LENGTH = 30_000;
const MAX_DECOMPRESSED_SHARE_LENGTH = 2_000_000;
const MAX_HTML_LENGTH = 1_500_000;
const MAX_PROMPT_LENGTH = 20_000;
const MAX_STYLE_NAME_LENGTH = 200;

export type ShareMode = 'clean' | 'editable';
export interface ShareData { prompt: string; html: string; styleName: string; version: number; mode?: ShareMode; includePrompt?: boolean; }
export interface SharedDesign extends ShareData { timestamp: number; }

const assertShareable = ({ html, prompt, styleName, includePrompt = true }: Omit<ShareData, 'version'>): void => {
    if (!html || (includePrompt && !prompt)) throw new Error('A generated design is required to create a share link.');
    if (html.length > MAX_HTML_LENGTH || prompt.length > MAX_PROMPT_LENGTH || styleName.length > MAX_STYLE_NAME_LENGTH) {
        throw new Error('This design is too large for a share link. Download the HTML or ZIP instead.');
    }
};

export const encodeShareData = (data: Omit<ShareData, 'version'>): string => {
    return compressToEncodedURIComponent(JSON.stringify({
        p: data.includePrompt === false ? '' : data.prompt,
        h: data.html,
        s: data.styleName,
        m: data.mode || 'clean',
        i: data.includePrompt !== false,
        v: SHARE_VERSION,
    }));
};

export const decodeShareData = (encoded: string, expectedVersion: 1 | 2 | 3 = 3): ShareData | null => {
    try {
        if (!encoded || encoded.length > MAX_ENCODED_SHARE_LENGTH) return null;
        const json = decompressFromEncodedURIComponent(encoded);
        if (!json || json.length > MAX_DECOMPRESSED_SHARE_LENGTH) return null;
        const raw = JSON.parse(json);
        const html = raw?.html ?? raw?.h;
        const prompt = raw?.prompt ?? raw?.p;
        const styleName = raw?.styleName ?? raw?.s ?? '';
        const version = raw?.version ?? raw?.v ?? expectedVersion;
        const mode = raw?.mode ?? raw?.m;
        const includePrompt = raw?.includePrompt ?? raw?.i;
        if (typeof html !== 'string' || typeof prompt !== 'string' || typeof styleName !== 'string' || version !== expectedVersion
            || !html || (version < 3 && !prompt) || (version === 3 && includePrompt !== false && !prompt)
            || html.length > MAX_HTML_LENGTH || prompt.length > MAX_PROMPT_LENGTH || styleName.length > MAX_STYLE_NAME_LENGTH) return null;
        if (version === 3 && mode !== 'clean' && mode !== 'editable') return null;
        return version === 3
            ? { html, prompt, styleName, version, mode, includePrompt: includePrompt !== false }
            : { html, prompt, styleName, version };
    } catch { return null; }
};

export const generateShareUrl = (html: string, styleName: string, prompt: string, options: { mode?: ShareMode; includePrompt?: boolean } = {}): string => {
    const mode = options.mode || 'clean';
    const includePrompt = options.includePrompt ?? false;
    assertShareable({ html, styleName, prompt, mode, includePrompt });
    const encoded = encodeShareData({ html, styleName, prompt, mode, includePrompt });
    if (encoded.length > MAX_ENCODED_SHARE_LENGTH) throw new Error('This design is too large for a share link. Download the HTML or ZIP instead.');
    const url = new URL(window.location.href);
    url.searchParams.delete('share');
    url.hash = `share=v3.${encoded}`;
    return url.toString();
};

export const parseSharedDesignFromUrl = (): SharedDesign | null => {
    const hashMatch = window.location.hash.match(/^#share=v(2|3)\.(.+)$/);
    const query = new URLSearchParams(window.location.search).get('share');
    const data = hashMatch ? decodeShareData(hashMatch[2], Number(hashMatch[1]) as 2 | 3) : query ? decodeShareData(query, 1) : null;
    return data ? { ...data, timestamp: Date.now() } : null;
};

export const clearShareFromUrl = (): void => {
    const url = new URL(window.location.href);
    url.searchParams.delete('share');
    if (/^#share=/.test(url.hash)) url.hash = '';
    window.history.replaceState({}, '', url.toString());
};

export const hasShareInUrl = () => /^#share=/.test(window.location.hash) || new URLSearchParams(window.location.search).has('share');
