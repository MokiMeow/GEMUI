import { describe, expect, it } from 'vitest';
import { mapWithConcurrency } from './asyncPool';

describe('mapWithConcurrency', () => {
    it('preserves result order while limiting active workers', async () => {
        let active = 0;
        let maximumActive = 0;

        const results = await mapWithConcurrency([40, 5, 20, 1], 2, async (delay, index) => {
            active += 1;
            maximumActive = Math.max(maximumActive, active);
            await new Promise((resolve) => setTimeout(resolve, delay));
            active -= 1;
            return `${index}:${delay}`;
        });

        expect(maximumActive).toBe(2);
        expect(results).toEqual(['0:40', '1:5', '2:20', '3:1']);
    });

    it('rejects invalid concurrency limits', async () => {
        await expect(mapWithConcurrency([1], 0, async (value) => value)).rejects.toThrow(
            'Concurrency limit must be at least 1',
        );
    });
});
