/**
 * Error modal hook for handling API errors
 * Provides user-friendly error messages with actionable suggestions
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
        const errorCode = String(error?.code || '');

        // Rate limit error (429)
        if (errorCode === '429' || errorStr.includes('429') || errorStr.includes('quota') || errorStr.includes('RESOURCE_EXHAUSTED')) {
            const retryMatch = errorStr.match(/retry in (\d+)/i) || errorStr.match(/retryDelay.*?(\d+)/i);

            showError({
                title: 'Provider Limit Reached',
                message: errorStr.slice(0, 300),
                suggestion: retryMatch
                    ? 'Retry after the provider-supplied wait time, or choose another connected model.'
                    : 'Check the provider console for request, token, daily, tier, or spend limits. Then retry or choose another connected model.',
                ...(retryMatch ? { retryIn: parseInt(retryMatch[1]) } : {}),
            });
            return;
        }

        // Invalid API key (401)
        if (errorStr.includes('401') || errorStr.includes('UNAUTHENTICATED') || (errorStr.includes('invalid') && errorStr.includes('key'))) {
            showError({
                title: 'Invalid API Key',
                message: 'The provided Gemini API key is invalid, expired, or has been revoked.',
                suggestion: 'Verify your API key is correct. You can generate a new key at aistudio.google.com/apikey.',
            });
            return;
        }

        // Permission denied (403)
        if (errorStr.includes('403') || errorStr.includes('PERMISSION_DENIED')) {
            showError({
                title: 'Access Denied',
                message: 'Your API key does not have permission to access the Gemini API or the requested model.',
                suggestion: 'Ensure the Generative Language API is enabled in your Google Cloud project and your API key has the necessary permissions.',
            });
            return;
        }

        // Network error
        if (errorStr.includes('network') || errorStr.includes('fetch') || errorStr.includes('ENOTFOUND') || errorStr.includes('Failed to fetch')) {
            showError({
                title: 'Connection Failed',
                message: 'Unable to reach the Gemini API. This could be a network issue or the API may be temporarily unavailable.',
                suggestion: 'Check your internet connection and try again. If the problem persists, check status.cloud.google.com for service status.',
            });
            return;
        }

        // Timeout
        if (errorCode === 'TOTAL_TIMEOUT' || errorCode === 'REQUEST_TIMEOUT' || errorCode === 'STREAM_TIMEOUT' || errorStr.includes('timeout') || errorStr.includes('Timeout') || errorStr.includes('DEADLINE_EXCEEDED') || errorStr.includes('did not finish within')) {
            showError({
                title: 'Generation Stopped',
                message: errorStr.slice(0, 300),
                suggestion: 'The unfinished request was stopped. Retry the direction, simplify the prompt, or choose another connected model.',
            });
            return;
        }

        // Service unavailable / overloaded (503)
        if (errorStr.includes('503') || errorStr.includes('overloaded') || errorStr.includes('UNAVAILABLE')) {
            showError({
                title: 'Service Busy',
                message: 'The Gemini API is experiencing high demand and is temporarily unavailable.',
                suggestion: 'Wait a moment and try again. This is usually temporary.',
            });
            return;
        }

        // Model not found or unsupported
        if (errorStr.includes('404') || errorStr.includes('NOT_FOUND') || errorStr.includes('model')) {
            showError({
                title: 'Model Unavailable',
                message: 'The requested AI model is not available or not found.',
                suggestion: 'The model may have been deprecated or renamed. Try refreshing the page.',
            });
            return;
        }

        // Content safety / blocked
        if (errorStr.includes('SAFETY') || errorStr.includes('blocked') || errorStr.includes('harmful')) {
            showError({
                title: 'Content Blocked',
                message: 'The request was blocked by the content safety filter.',
                suggestion: 'Try rephrasing your prompt to avoid potentially sensitive content.',
            });
            return;
        }

        // Generic error with more context
        showError({
            title: 'Generation Failed',
            message: `An error occurred: ${errorStr.slice(0, 150)}${errorStr.length > 150 ? '...' : ''}`,
            suggestion: 'Try again. If the problem persists, try a different prompt or check your API key.',
        });
    }, [showError]);

    return {
        errorModal,
        showError,
        hideError,
        handleApiError,
    };
};
