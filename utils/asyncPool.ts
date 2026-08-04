export const mapWithConcurrency = async <T, R>(
    items: readonly T[],
    limit: number,
    worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> => {
    if (!Number.isInteger(limit) || limit < 1) {
        throw new Error('Concurrency limit must be at least 1');
    }

    const results = new Array<R>(items.length);
    let nextIndex = 0;

    const run = async () => {
        while (nextIndex < items.length) {
            const index = nextIndex;
            nextIndex += 1;
            results[index] = await worker(items[index], index);
        }
    };

    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
    return results;
};
