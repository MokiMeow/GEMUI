export interface RequestDeadline {
    signal: AbortSignal;
    race<T>(operation: Promise<T>): Promise<T>;
    expired(): boolean;
    cleanup(): void;
}

export const createRequestDeadline = (
    parentSignal: AbortSignal,
    timeoutMs: number,
    timeoutError: () => Error,
): RequestDeadline => {
    const controller = new AbortController();
    let didExpire = false;
    let rejectTermination: ((reason: unknown) => void) | undefined;

    const termination = new Promise<never>((_, reject) => {
        rejectTermination = reject;
    });
    const abortFromParent = () => {
        const reason = parentSignal.reason instanceof Error
            ? parentSignal.reason
            : new DOMException('The request was cancelled.', 'AbortError');
        controller.abort(reason);
        rejectTermination?.(reason);
    };

    if (parentSignal.aborted) abortFromParent();
    else parentSignal.addEventListener('abort', abortFromParent, { once: true });

    const timer = setTimeout(() => {
        didExpire = true;
        const error = timeoutError();
        controller.abort(error);
        rejectTermination?.(error);
    }, timeoutMs);

    return {
        signal: controller.signal,
        race: <T>(operation: Promise<T>) => Promise.race([operation, termination]),
        expired: () => didExpire,
        cleanup: () => {
            clearTimeout(timer);
            parentSignal.removeEventListener('abort', abortFromParent);
            rejectTermination = undefined;
        },
    };
};
