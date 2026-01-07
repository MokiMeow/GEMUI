/**
 * Hook to manage first-visit privacy consent
 */

import { useState, useEffect, useCallback } from 'react';

const PRIVACY_CONSENT_KEY = 'flash-ui:privacy-consent';

export const usePrivacyConsent = () => {
    const [hasConsented, setHasConsented] = useState<boolean>(true); // Default true to avoid flash
    const [showModal, setShowModal] = useState<boolean>(false);

    useEffect(() => {
        const consent = localStorage.getItem(PRIVACY_CONSENT_KEY);
        if (consent === 'true') {
            setHasConsented(true);
            setShowModal(false);
        } else {
            setHasConsented(false);
            setShowModal(true);
        }
    }, []);

    const acceptConsent = useCallback(() => {
        localStorage.setItem(PRIVACY_CONSENT_KEY, 'true');
        setHasConsented(true);
        setShowModal(false);
    }, []);

    return {
        hasConsented,
        showModal,
        acceptConsent,
    };
};
