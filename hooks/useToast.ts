/**
 * Toast notification hook
 */

import { useState, useCallback, useRef } from 'react';

export const useToast = () => {
    const [message, setMessage] = useState<string | null>(null);
    const timeoutRef = useRef<number | null>(null);

    const showToast = useCallback((text: string, duration = 2200) => {
        setMessage(text);
        if (timeoutRef.current !== null) {
            window.clearTimeout(timeoutRef.current);
        }
        timeoutRef.current = window.setTimeout(() => {
            setMessage(null);
        }, duration);
    }, []);

    const hideToast = useCallback(() => {
        if (timeoutRef.current !== null) {
            window.clearTimeout(timeoutRef.current);
        }
        setMessage(null);
    }, []);

    return { message, showToast, hideToast };
};
