import type { ProjectMemoryEntry } from '../../types';

export const MAX_PROJECT_MEMORY_ENTRIES = 8;
export const MAX_PROJECT_MEMORY_TEXT = 240;

const normalizeText = (value: unknown): string => (
    typeof value === 'string'
        ? value.replace(/\s+/g, ' ').trim().slice(0, MAX_PROJECT_MEMORY_TEXT)
        : ''
);

export const sanitizeProjectMemory = (entries: unknown): ProjectMemoryEntry[] => {
    if (!Array.isArray(entries)) return [];
    return entries.flatMap((entry) => {
        if (!entry || typeof entry !== 'object') return [];
        const candidate = entry as Partial<ProjectMemoryEntry>;
        const text = normalizeText(candidate.text);
        if (!text || typeof candidate.id !== 'string' || !Number.isFinite(candidate.timestamp)) return [];
        return [{ id: candidate.id, text, timestamp: Number(candidate.timestamp) }];
    }).sort((a, b) => a.timestamp - b.timestamp).slice(-MAX_PROJECT_MEMORY_ENTRIES);
};

export const rememberProjectInstruction = (
    entries: readonly ProjectMemoryEntry[],
    instruction: string,
    timestamp = Date.now(),
    id: string = crypto.randomUUID(),
): ProjectMemoryEntry[] => {
    const text = normalizeText(instruction);
    if (!text) return [...entries];
    return sanitizeProjectMemory([...entries, { id, text, timestamp }]);
};
