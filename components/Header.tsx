/**
 * Header Controls Component
 */

import React from 'react';
import { HistoryIcon } from './Icons';

// Icons specific to header
const PlusIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
);

const KeyIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>
    </svg>
);

interface HeaderProps {
    hasStarted: boolean;
    hasApiKey: boolean;
    showApiKeyButton: boolean;
    onNewDesign: () => void;
    onShowHistory: () => void;
    onOpenApiKeyModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
    hasStarted,
    hasApiKey,
    showApiKeyButton,
    onNewDesign,
    onShowHistory,
    onOpenApiKeyModal,
}) => {
    return (
        <>
            <div className={`header-controls ${hasStarted ? 'hide-on-mobile' : ''}`}>
                <div className="header-left">
                    <button className="header-btn" onClick={onNewDesign} title="New design">
                        <PlusIcon /> <span>New</span>
                    </button>
                    <button className="header-btn" onClick={onShowHistory}>
                        <HistoryIcon /> <span>History</span>
                    </button>
                </div>
                {showApiKeyButton && (
                    <div className="header-right">
                        <button
                            className={`header-btn ${hasApiKey ? 'has-key' : 'needs-key'}`}
                            onClick={onOpenApiKeyModal}
                            title={hasApiKey ? 'API Key configured' : 'Add API Key'}
                        >
                            <KeyIcon /> <span>{hasApiKey ? 'API Key ✓' : 'Add API Key'}</span>
                        </button>
                    </div>
                )}
            </div>
        </>
    );
};

export default Header;
