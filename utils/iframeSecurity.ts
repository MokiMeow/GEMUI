/**
 * iframe Security Utilities
 * Message validation for postMessage communication
 */

// Allowed message types for outgoing messages (parent -> iframe)
export const ALLOWED_OUTGOING_TYPES = [
    'flashui:set-xray',
    'flashui:clear-selection',
    'flashui:select-parent',
    'flashui:select-by-id',
    'flashui:export-tree',
] as const;

// Allowed message types for incoming messages (iframe -> parent)
export const ALLOWED_INCOMING_TYPES = [
    'flashui:ready',
    'flashui:select',
    'flashui:export-tree-result',
] as const;

export type OutgoingMessageType = typeof ALLOWED_OUTGOING_TYPES[number];
export type IncomingMessageType = typeof ALLOWED_INCOMING_TYPES[number];

// Maximum payload sizes to prevent memory attacks
const MAX_OUTER_HTML_LENGTH = 50000;
const MAX_TEXT_CONTENT_LENGTH = 10000;
const MAX_NODES_COUNT = 1000;
const MAX_ID_LENGTH = 200;
const MAX_STYLE_VALUE_LENGTH = 200;
const MAX_BOX_VALUE = 1_000_000;
const ALLOWED_COMPUTED_FIELDS = new Set([
    'color',
    'backgroundColor',
    'fontSize',
    'fontWeight',
    'padding',
    'margin',
    'borderRadius',
    'border',
    'opacity',
]);

/**
 * Validate outgoing message structure before sending to iframe
 */
export const validateOutgoingMessage = (message: any): boolean => {
    if (!message || typeof message !== 'object') return false;
    if (!ALLOWED_OUTGOING_TYPES.includes(message.type)) return false;
    if (typeof message.artifactId !== 'string' || message.artifactId.length === 0) return false;
    return true;
};

/**
 * Validate incoming message structure from iframe
 */
export const validateIncomingMessage = (message: any): boolean => {
    if (!message || typeof message !== 'object') return false;
    if (!ALLOWED_INCOMING_TYPES.includes(message.type)) return false;
    // artifactId is required for all message types
    if (typeof message.artifactId !== 'string' || message.artifactId.length === 0) return false;
    return true;
};

/**
 * Validate message origin - srcdoc iframes report 'null' as origin
 */
export const isValidIframeOrigin = (origin: string): boolean => {
    // srcdoc iframes have origin 'null' (as a string)
    return origin === 'null';
};

interface ArtifactFrame {
    title: string;
    contentWindow: MessageEventSource | null;
}

/**
 * Bind an incoming message to the exact artifact iframe that owns its ID.
 * Opaque srcdoc frames all share the `null` origin, so origin alone is not
 * enough to distinguish one generated preview from another.
 */
export const isValidIframeMessageSource = (
    source: MessageEventSource | null,
    artifactId: string,
    frames: Iterable<ArtifactFrame>,
): boolean => {
    if (!source || !artifactId) return false;

    try {
        return Array.from(frames).some(
            (frame) => frame.title === artifactId && frame.contentWindow === source,
        );
    } catch {
        return false;
    }
};

/**
 * Sanitize selection payload from iframe
 * Limits sizes to prevent memory issues
 */
export const sanitizeSelectionPayload = (data: any): any => {
    if (!data || typeof data !== 'object') return null;

    return {
        artifactId: String(data.artifactId || ''),
        flashId: String(data.flashId || ''),
        tagName: String(data.tagName || '').slice(0, 50),
        outerHTML: String(data.outerHTML || '').slice(0, MAX_OUTER_HTML_LENGTH),
        textContent: String(data.textContent || '').slice(0, MAX_TEXT_CONTENT_LENGTH),
        hasElementChildren: Boolean(data.hasElementChildren),
        computed: data.computed && typeof data.computed === 'object' ? data.computed : {},
        box: data.box && typeof data.box === 'object' ? {
            x: Number(data.box.x) || 0,
            y: Number(data.box.y) || 0,
            width: Number(data.box.width) || 0,
            height: Number(data.box.height) || 0,
        } : undefined,
    };
};

/**
 * Sanitize export tree result from iframe
 * Limits node count to prevent memory issues
 */
export const sanitizeExportTreePayload = (data: any): any[] => {
    if (!data || !Array.isArray(data.nodes)) return [];
    const inputNodes = data.nodes as unknown[];
    const boundedNumber = (value: unknown) => {
        const number = Number(value);
        if (!Number.isFinite(number)) return 0;
        return Math.max(-MAX_BOX_VALUE, Math.min(MAX_BOX_VALUE, number));
    };
    return inputNodes
        .filter((node: unknown): node is Record<string, unknown> => Boolean(node) && typeof node === 'object' && !Array.isArray(node))
        .slice(0, MAX_NODES_COUNT)
        .map((node) => {
            const computed: Record<string, string> = {};
            if (node.computed && typeof node.computed === 'object' && !Array.isArray(node.computed)) {
                for (const [key, value] of Object.entries(node.computed)) {
                    if (!ALLOWED_COMPUTED_FIELDS.has(key) || typeof value !== 'string') continue;
                    if (/javascript\s*:/i.test(value)) continue;
                    computed[key] = value.slice(0, MAX_STYLE_VALUE_LENGTH);
                }
            }
            const box = node.box && typeof node.box === 'object' && !Array.isArray(node.box)
                ? node.box as Record<string, unknown>
                : {};
            return {
                id: String(node.id || '').slice(0, MAX_ID_LENGTH),
                parentId: typeof node.parentId === 'string' ? node.parentId.slice(0, MAX_ID_LENGTH) : null,
                tagName: String(node.tagName || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 50),
                text: String(node.text || '').slice(0, MAX_TEXT_CONTENT_LENGTH),
                box: {
                    x: boundedNumber(box.x),
                    y: boundedNumber(box.y),
                    width: boundedNumber(box.width),
                    height: boundedNumber(box.height),
                },
                computed,
                children: Array.isArray(node.children)
                    ? (node.children as unknown[])
                        .filter((id): id is string => typeof id === 'string')
                        .slice(0, 500)
                        .map((id) => id.slice(0, MAX_ID_LENGTH))
                    : [],
            };
        })
        .filter((node) => Boolean(node.id && node.tagName));
};
