/**
 * Multi-provider API key management.
 * Keys remain session-only unless a user explicitly opts into persistence.
 */

import { useCallback, useState } from 'react';
import {
    API_KEY_REMEMBER_KEY,
    API_KEY_STORAGE_KEY,
    PROVIDER_KEY_REMEMBER_PREFIX,
    PROVIDER_KEY_STORAGE_PREFIX,
} from '../constants/index';
import { PROVIDERS, getProvider, type ProviderId } from '../services/ai/models';

type ProviderKeys = Record<ProviderId, string>;
type ProviderRemember = Record<ProviderId, boolean>;

const emptyKeys = (): ProviderKeys => ({ google: '', openai: '', anthropic: '', deepseek: '', kimi: '' });
const emptyRemember = (): ProviderRemember => ({ google: false, openai: false, anthropic: false, deepseek: false, kimi: false });
const keyName = (provider: ProviderId) => `${PROVIDER_KEY_STORAGE_PREFIX}${provider}`;
const rememberName = (provider: ProviderId) => `${PROVIDER_KEY_REMEMBER_PREFIX}${provider}`;

const readStoredKeys = (): { keys: ProviderKeys; remembered: ProviderRemember } => {
    const keys = emptyKeys();
    const remembered = emptyRemember();
    for (const provider of PROVIDERS) {
        remembered[provider.id] = localStorage.getItem(rememberName(provider.id)) === 'true';
        keys[provider.id] = sessionStorage.getItem(keyName(provider.id))
            || (remembered[provider.id] ? localStorage.getItem(keyName(provider.id)) : null)
            || '';
    }

    const legacyRemembered = localStorage.getItem(API_KEY_REMEMBER_KEY) === 'true';
    const legacyGoogle = sessionStorage.getItem(API_KEY_STORAGE_KEY)
        || (legacyRemembered ? localStorage.getItem(API_KEY_STORAGE_KEY) : null)
        || '';
    if (!keys.google && legacyGoogle) {
        keys.google = legacyGoogle;
        remembered.google = legacyRemembered;
    }
    return { keys, remembered };
};

const validationRequest = (provider: ProviderId, key: string): { url: string; init: RequestInit } => {
    const config = getProvider(provider);
    if (provider === 'google') return {
        url: config.validationUrl,
        init: { method: 'GET', headers: { 'x-goog-api-key': key } },
    };
    if (provider === 'anthropic') return {
        url: config.validationUrl,
        init: {
            method: 'GET',
            headers: {
                'x-api-key': key,
                'anthropic-version': '2023-06-01',
                'anthropic-dangerous-direct-browser-access': 'true',
            },
        },
    };
    return {
        url: config.validationUrl,
        init: { method: 'GET', headers: { Authorization: `Bearer ${key}` } },
    };
};

export const useApiKey = (activeProvider: ProviderId = 'google') => {
    const [stored] = useState(readStoredKeys);
    const [keys, setKeys] = useState<ProviderKeys>(stored.keys);
    const [remembered, setRemembered] = useState<ProviderRemember>(stored.remembered);
    const [inputProvider, setInputProviderState] = useState<ProviderId>(activeProvider);
    const [isValidating, setIsValidating] = useState(false);
    const [validationError, setValidationError] = useState<string | null>(null);
    const [showModal, setShowModal] = useState(false);
    const [inputValue, setInputValue] = useState('');
    const [inputRememberMe, setInputRememberMe] = useState(false);

    const setInputProvider = useCallback((provider: ProviderId) => {
        setInputProviderState(provider);
        setInputValue(keys[provider]);
        setInputRememberMe(remembered[provider]);
        setValidationError(null);
    }, [keys, remembered]);

    const validateApiKey = useCallback(async (key: string, provider: ProviderId): Promise<boolean> => {
        if (!key.trim()) return false;
        setIsValidating(true);
        setValidationError(null);
        try {
            const request = validationRequest(provider, key.trim());
            const response = await fetch(request.url, request.init);
            if (response.status === 400 || response.status === 401 || response.status === 403) {
                setValidationError(`Invalid ${getProvider(provider).keyLabel.toLowerCase()}`);
                return false;
            }
            if (!response.ok) {
                setValidationError(`Could not validate ${getProvider(provider).label}`);
                return false;
            }
            return true;
        } catch {
            setValidationError('Network error. Check your connection and try again.');
            return false;
        } finally {
            setIsValidating(false);
        }
    }, []);

    const saveKey = useCallback(async (
        key: string,
        remember = false,
        provider: ProviderId = inputProvider,
    ): Promise<boolean> => {
        const trimmedKey = key.trim();
        if (!trimmedKey || !await validateApiKey(trimmedKey, provider)) return false;

        sessionStorage.setItem(keyName(provider), trimmedKey);
        if (remember) {
            localStorage.setItem(keyName(provider), trimmedKey);
            localStorage.setItem(rememberName(provider), 'true');
        } else {
            localStorage.removeItem(keyName(provider));
            localStorage.removeItem(rememberName(provider));
        }
        if (provider === 'google') {
            sessionStorage.removeItem(API_KEY_STORAGE_KEY);
            localStorage.removeItem(API_KEY_STORAGE_KEY);
            localStorage.removeItem(API_KEY_REMEMBER_KEY);
        }

        setKeys((current) => ({ ...current, [provider]: trimmedKey }));
        setRemembered((current) => ({ ...current, [provider]: remember }));
        setShowModal(false);
        return true;
    }, [inputProvider, validateApiKey]);

    const clearKey = useCallback((provider: ProviderId = inputProvider) => {
        setKeys((current) => ({ ...current, [provider]: '' }));
        setRemembered((current) => ({ ...current, [provider]: false }));
        if (provider === inputProvider) setInputValue('');
        setValidationError(null);
        sessionStorage.removeItem(keyName(provider));
        localStorage.removeItem(keyName(provider));
        localStorage.removeItem(rememberName(provider));
        if (provider === 'google') {
            sessionStorage.removeItem(API_KEY_STORAGE_KEY);
            localStorage.removeItem(API_KEY_STORAGE_KEY);
            localStorage.removeItem(API_KEY_REMEMBER_KEY);
        }
    }, [inputProvider]);

    const wipeAllData = useCallback(() => {
        for (const provider of PROVIDERS) {
            sessionStorage.removeItem(keyName(provider.id));
            localStorage.removeItem(keyName(provider.id));
            localStorage.removeItem(rememberName(provider.id));
        }
        sessionStorage.removeItem(API_KEY_STORAGE_KEY);
        localStorage.removeItem(API_KEY_STORAGE_KEY);
        localStorage.removeItem(API_KEY_REMEMBER_KEY);
        setKeys(emptyKeys());
        setRemembered(emptyRemember());
        setInputValue('');
        setValidationError(null);

        const sessionKeysToRemove: string[] = [];
        for (let i = 0; i < sessionStorage.length; i++) {
            const key = sessionStorage.key(i);
            if (key?.startsWith('flash-ui:')) sessionKeysToRemove.push(key);
        }
        sessionKeysToRemove.forEach((key) => sessionStorage.removeItem(key));
        const localKeysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key?.startsWith('flash-ui:')) localKeysToRemove.push(key);
        }
        localKeysToRemove.forEach((key) => localStorage.removeItem(key));
    }, []);

    const openModal = useCallback((provider: ProviderId = activeProvider) => {
        setInputProviderState(provider);
        setInputValue(keys[provider]);
        setInputRememberMe(remembered[provider]);
        setValidationError(null);
        setShowModal(true);
    }, [activeProvider, keys, remembered]);

    const closeModal = useCallback(() => {
        setShowModal(false);
        setValidationError(null);
    }, []);

    const connectedProviders = new Set(
        PROVIDERS.filter((provider) => Boolean(keys[provider.id])).map((provider) => provider.id),
    );

    return {
        apiKey: keys[activeProvider] || '',
        hasKey: Boolean(keys[activeProvider]),
        hasAnyKey: connectedProviders.size > 0,
        connectedProviders,
        getKey: (provider: ProviderId) => keys[provider] || '',
        rememberMe: remembered[activeProvider],
        inputProvider,
        setInputProvider,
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
