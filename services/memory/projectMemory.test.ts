import { describe, expect, it } from 'vitest';
import {
    MAX_PROJECT_MEMORY_ENTRIES,
    MAX_PROJECT_MEMORY_TEXT,
    rememberProjectInstruction,
    sanitizeProjectMemory,
} from './projectMemory';

describe('project memory', () => {
    it('normalizes user instructions and keeps only the newest eight entries', () => {
        const entries = Array.from({ length: MAX_PROJECT_MEMORY_ENTRIES + 2 }, (_, index) => ({
            id: `memory-${index}`,
            text: `  Keep   decision ${index}  `,
            timestamp: index,
        }));

        const result = sanitizeProjectMemory(entries);

        expect(result).toHaveLength(MAX_PROJECT_MEMORY_ENTRIES);
        expect(result[0]).toEqual({ id: 'memory-2', text: 'Keep decision 2', timestamp: 2 });
        expect(result.at(-1)?.id).toBe('memory-9');
    });

    it('caps remembered text and ignores empty instructions', () => {
        const original = [{ id: 'first', text: 'Keep the sidebar', timestamp: 1 }];
        expect(rememberProjectInstruction(original, '   ', 2, 'empty')).toEqual(original);

        const result = rememberProjectInstruction(original, `  ${'x'.repeat(300)}  `, 2, 'second');
        expect(result.at(-1)).toEqual({
            id: 'second',
            text: 'x'.repeat(MAX_PROJECT_MEMORY_TEXT),
            timestamp: 2,
        });
    });
});
