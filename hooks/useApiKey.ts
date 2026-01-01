/**
 * API Key management hook
 */

import { useState, useEffect, useCallback } from 'react';
import { API_KEY_STORAGE_KEY } from '../constants/index';

export const useApiKey = () => {
    const [apiKey, setApiKey] = useState<string>('');
    const [showModal, setShowModal] = useState<boolean>(false);
    const [inputValue, setInputValue] = useState<string>('');

    // Load API key from localStorage on mount
    useEffect(() => {
        const savedKey = localStorage.getItem(API_KEY_STORAGE_KEY);
        if (savedKey) {
            setApiKey(savedKey);
        }
    }, []);

    const saveKey = useCallback((key: string): boolean => {
        const trimmedKey = key.trim();
        if (trimmedKey) {
            setApiKey(trimmedKey);
            localStorage.setItem(API_KEY_STORAGE_KEY, trimmedKey);
            setShowModal(false);
            return true;
        }
        return false;
    }, []);

    const clearKey = useCallback(() => {
        setApiKey('');
        setInputValue('');
        localStorage.removeItem(API_KEY_STORAGE_KEY);
    }, []);

    const openModal = useCallback((prefill = '') => {
        setInputValue(prefill || apiKey);
        setShowModal(true);
    }, [apiKey]);

    const closeModal = useCallback(() => {
        setShowModal(false);
    }, []);

    return {
        apiKey,
        hasKey: Boolean(apiKey),
        showModal,
        inputValue,
        setInputValue,
        saveKey,
        clearKey,
        openModal,
        closeModal,
    };
};
