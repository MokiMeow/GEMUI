/**
 * Error modal hook for handling API errors
 */

import { useState, useCallback } from 'react';

export interface ErrorModalState {
    show: boolean;
    title: string;
    message: string;
    suggestion: string;
    retryIn?: number;
}

const initialState: ErrorModalState = {
    show: false,
    title: '',
    message: '',
    suggestion: '',
};

export const useErrorModal = () => {
    const [errorModal, setErrorModal] = useState<ErrorModalState>(initialState);

    const showError = useCallback((state: Omit<ErrorModalState, 'show'>) => {
        setErrorModal({ ...state, show: true });
    }, []);

    const hideError = useCallback(() => {
        setErrorModal(prev => ({ ...prev, show: false }));
    }, []);

    /**
     * Parse API errors and show user-friendly messages
     */
    const handleApiError = useCallback((error: any) => {
        const errorStr = error?.message || error?.toString() || 'Unknown error';

        // Rate limit error (429)
        if (errorStr.includes('429') || errorStr.includes('quota') || errorStr.includes('RESOURCE_EXHAUSTED')) {
            const retryMatch = errorStr.match(/retry in (\d+)/i) || errorStr.match(/retryDelay.*?(\d+)/i);
            const retrySeconds = retryMatch ? parseInt(retryMatch[1]) : 60;

            showError({
                title: 'Rate Limit Reached',
                message: 'You\'ve exceeded the free tier limit for Gemini API requests. The free tier allows 15-20 requests per minute.',
                suggestion: 'Wait a minute and try again, or upgrade to a paid plan in Google AI Studio for higher limits.',
                retryIn: retrySeconds,
            });
            return;
        }

        // Invalid API key
        if (errorStr.includes('401') || errorStr.includes('UNAUTHENTICATED') || (errorStr.includes('invalid') && errorStr.includes('key'))) {
            showError({
                title: 'Invalid API Key',
                message: 'Your Gemini API key appears to be invalid or has been revoked.',
                suggestion: 'Please check your API key or generate a new one from Google AI Studio.',
            });
            return;
        }

        // Permission denied
        if (errorStr.includes('403') || errorStr.includes('PERMISSION_DENIED')) {
            showError({
                title: 'Access Denied',
                message: 'Your API key doesn\'t have permission to use this model.',
                suggestion: 'Make sure the Gemini API is enabled in your Google Cloud project.',
            });
            return;
        }

        // Network error
        if (errorStr.includes('network') || errorStr.includes('fetch') || errorStr.includes('ENOTFOUND')) {
            showError({
                title: 'Connection Error',
                message: 'Unable to connect to the Gemini API. Please check your internet connection.',
                suggestion: 'Try again when you have a stable internet connection.',
            });
            return;
        }

        // Generic error
        showError({
            title: 'Something Went Wrong',
            message: 'An error occurred while generating your design.',
            suggestion: 'Please try again. If the problem persists, check your API key or try a different prompt.',
        });
    }, [showError]);

    return {
        errorModal,
        showError,
        hideError,
        handleApiError,
    };
};
