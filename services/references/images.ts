import type { ReferenceImage } from '../../types';
import type { GeminiReference } from '../gemini/client';

const SUPPORTED_MIME_TYPES = new Set(['image/png', 'image/webp', 'image/jpeg']);

interface LoadedImage {
    width: number;
    height: number;
    source: CanvasImageSource;
}

interface CanvasSurface {
    getContext(type: '2d'): {
        drawImage: (image: CanvasImageSource, dx: number, dy: number, width: number, height: number) => void;
    } | null;
    toDataURL(type?: string, quality?: number): string;
}

export interface NormalizeReferenceOptions {
    maxDimension?: number;
    quality?: number;
    createObjectURL?: (file: File) => string;
    revokeObjectURL?: (url: string) => void;
    loadImage?: (url: string) => Promise<LoadedImage>;
    readDataUrl?: (file: File) => Promise<string>;
    createCanvas?: (width: number, height: number) => CanvasSurface;
}

const defaultLoadImage = (url: string): Promise<LoadedImage> => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth || image.width, height: image.naturalHeight || image.height, source: image });
    image.onerror = () => reject(new Error('The image could not be decoded.'));
    image.src = url;
});

const defaultReadDataUrl = (file: File): Promise<string> => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('The image could not be read.'));
    reader.onerror = () => reject(new Error('The image could not be read.'));
    reader.readAsDataURL(file);
});

const defaultCreateCanvas = (width: number, height: number): CanvasSurface => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
};

export const normalizeReferenceImage = async (
    file: File,
    options: NormalizeReferenceOptions = {},
): Promise<Omit<ReferenceImage, 'id' | 'role'>> => {
    if (!SUPPORTED_MIME_TYPES.has(file.type)) {
        throw new Error('Use a PNG, WebP, or JPEG image.');
    }
    if (file.size > 20_000_000) throw new Error('Image is larger than 20 MB.');

    const maxDimension = options.maxDimension ?? 2048;
    const quality = options.quality ?? 0.85;
    const createObjectURL = options.createObjectURL ?? URL.createObjectURL.bind(URL);
    const revokeObjectURL = options.revokeObjectURL ?? URL.revokeObjectURL.bind(URL);
    const loadImage = options.loadImage ?? defaultLoadImage;
    const readDataUrl = options.readDataUrl ?? defaultReadDataUrl;
    const createCanvas = options.createCanvas ?? defaultCreateCanvas;
    const objectUrl = createObjectURL(file);

    try {
        const loaded = await loadImage(objectUrl);
        if (!loaded.width || !loaded.height) throw new Error('The image has invalid dimensions.');

        let width = loaded.width;
        let height = loaded.height;
        let dataUrl: string;
        if (Math.max(width, height) <= maxDimension) {
            dataUrl = await readDataUrl(file);
        } else {
            const scale = maxDimension / Math.max(width, height);
            width = Math.max(1, Math.round(width * scale));
            height = Math.max(1, Math.round(height * scale));
            const canvas = createCanvas(width, height);
            const context = canvas.getContext('2d');
            if (!context) throw new Error('Image resizing is unavailable in this browser.');
            context.drawImage(loaded.source, 0, 0, width, height);
            dataUrl = canvas.toDataURL(file.type, quality);
        }

        const base64 = dataUrl.split(',', 2)[1] || '';
        if (!base64) throw new Error('The image could not be encoded.');
        return {
            name: file.name || 'reference',
            dataUrl,
            base64,
            mimeType: file.type,
            width,
            height,
        };
    } finally {
        revokeObjectURL(objectUrl);
    }
};

export const selectReferencesForModel = <T>(references: readonly T[], maximum: number) => ({
    accepted: references.slice(0, Math.max(0, maximum)),
    rejected: references.slice(Math.max(0, maximum)),
});

export const toGeminiReferenceManifest = (references: readonly ReferenceImage[]): GeminiReference[] => (
    references.map((reference, index) => ({
        name: reference.name,
        role: reference.role,
        ...((reference.role === 'include' || reference.role === 'both')
            ? { placeholder: `__GEMUI_REFERENCE_${index + 1}__` }
            : {}),
        base64: reference.base64,
        mimeType: reference.mimeType,
    }))
);

const encodedBytes = (base64: string) => Math.ceil((base64.length * 3) / 4);

export const appendImagesWithinBudget = <T extends { base64: string }>(
    current: readonly T[],
    incoming: readonly T[],
    limits: { maxCount: number; maxEncodedBytes: number },
): { items: T[]; evicted: T[]; encodedBytes: number } => {
    const items = [...current, ...incoming];
    const evicted: T[] = [];
    let bytes = items.reduce((sum, item) => sum + encodedBytes(item.base64), 0);

    while (items.length > limits.maxCount || bytes > limits.maxEncodedBytes) {
        const removed = items.shift();
        if (!removed) break;
        evicted.push(removed);
        bytes -= encodedBytes(removed.base64);
    }
    return { items, evicted, encodedBytes: Math.max(0, bytes) };
};
