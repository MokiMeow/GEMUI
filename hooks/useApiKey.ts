/**
 * API Key management hook
 * Default: Session-only storage (sessionStorage)
 * Optional: Persistent storage with "Remember me" (localStorage)
 */

import { useState, useCallback } from 'react';
import { API_KEY_STORAGE_KEY, API_KEY_REMEMBER_KEY } from '../constants/index';

const readStoredKey = () => {
    const remembered = localStorage.getItem(API_KEY_REMEMBER_KEY) === 'true';
    const key = sessionStorage.getItem(API_KEY_STORAGE_KEY)
        || (remembered ? localStorage.getItem(API_KEY_STORAGE_KEY) : null)
        || '';
    return { key, remembered };
};

export const useApiKey = () => {
    const [storedKey] = useState(readStoredKey);
    const [apiKey, setApiKey] = useState<string>(storedKey.key);
    const [rememberMe, setRememberMe] = useState<boolean>(storedKey.remembered);
    const [isValidating, setIsValidating] = useState<boolean>(false);
    const [validationError, setValidationError] = useState<string | null>(null);
    const [showModal, setShowModal] = useState<boolean>(false);
    const [inputValue, setInputValue] = useState<string>('');
    const [inputRememberMe, setInputRememberMe] = useState<boolean>(false);

    // Validate API key by making a minimal request
    const validateApiKey = useCallback(async (key: string): Promise<boolean> => {
        if (!key.trim()) return false;

        setIsValidating(true);
        setValidationError(null);

        try {
            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key.trim())}`,
                { method: 'GET' }
            );

            if (response.status === 400 || response.status === 401 || response.status === 403) {
                setIsValidating(false);
                setValidationError('Invalid API key');
                return false;
            }

            if (!response.ok) {
                setIsValidating(false);
                setValidationError('Could not validate key');
                return false;
            }

            setIsValidating(false);
            setValidationError(null);
            return true;
        } catch {
            setIsValidating(false);
            setValidationError('Network error - check your connection');
            return false;
        }
    }, []);

    const saveKey = useCallback(async (key: string, remember: boolean = false): Promise<boolean> => {
        const trimmedKey = key.trim();
        if (!trimmedKey) return false;

        // Validate first
        const isValid = await validateApiKey(trimmedKey);
        if (!isValid) return false;

        // Always store in sessionStorage (current session)
        sessionStorage.setItem(API_KEY_STORAGE_KEY, trimmedKey);

        // Store in localStorage only if "Remember me" is checked
        if (remember) {
            localStorage.setItem(API_KEY_STORAGE_KEY, trimmedKey);
            localStorage.setItem(API_KEY_REMEMBER_KEY, 'true');
        } else {
            // Clear localStorage if not remembering
            localStorage.removeItem(API_KEY_STORAGE_KEY);
            localStorage.removeItem(API_KEY_REMEMBER_KEY);
        }

        setApiKey(trimmedKey);
        setRememberMe(remember);
        setShowModal(false);
        return true;
    }, [validateApiKey]);

    const clearKey = useCallback(() => {
        setApiKey('');
        setInputValue('');
        setRememberMe(false);
        setValidationError(null);
        sessionStorage.removeItem(API_KEY_STORAGE_KEY);
        localStorage.removeItem(API_KEY_STORAGE_KEY);
        localStorage.removeItem(API_KEY_REMEMBER_KEY);
    }, []);

    // Wipe all data (API key + sessions + consent)
    const wipeAllData = useCallback(() => {
        clearKey();
        // Remove only GEMUI-owned session data, never unrelated site storage.
        const sessionKeysToRemove: string[] = [];
        for (let i = 0; i < sessionStorage.length; i++) {
            const key = sessionStorage.key(i);
            if (key?.startsWith('flash-ui:')) sessionKeysToRemove.push(key);
        }
        sessionKeysToRemove.forEach(key => sessionStorage.removeItem(key));
        // Clear all flash-ui localStorage keys
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith('flash-ui:')) {
                keysToRemove.push(key);
            }
        }
        keysToRemove.forEach(key => localStorage.removeItem(key));
    }, [clearKey]);

    const openModal = useCallback((prefill = '') => {
        setInputValue(prefill || apiKey);
        setInputRememberMe(rememberMe);
        setValidationError(null);
        setShowModal(true);
    }, [apiKey, rememberMe]);

    const closeModal = useCallback(() => {
        setShowModal(false);
        setValidationError(null);
    }, []);

    return {
        apiKey,
        hasKey: Boolean(apiKey),
        rememberMe,
        isValidating,
        validationError,
        showModal,
        inputValue,
        inputRememberMe,
        setInputValue,
        setInputRememberMe,
        saveKey,
        clearKey,
        wipeAllData,
        openModal,
        closeModal,
    };
};
