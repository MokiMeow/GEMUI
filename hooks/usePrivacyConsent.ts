/**
 * Hook to manage first-visit privacy consent
 */

import { useState, useCallback } from 'react';

const PRIVACY_CONSENT_KEY = 'flash-ui:privacy-consent';

export const usePrivacyConsent = () => {
    const [initialConsent] = useState(() => localStorage.getItem(PRIVACY_CONSENT_KEY) === 'true');
    const [hasConsented, setHasConsented] = useState<boolean>(initialConsent);
    const [showModal, setShowModal] = useState<boolean>(!initialConsent);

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
