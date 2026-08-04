/**
 * Header Controls Component
 */

import React from 'react';
import { HistoryIcon, ImageIcon } from './Icons';
import { Tooltip } from './Tooltip';

const PlusIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <line x1="12" y1="5" x2="12" y2="19" />
        <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
);

const KeyIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
    </svg>
);

interface HeaderProps {
    hasStarted: boolean;
    hasApiKey: boolean;
    showApiKeyButton: boolean;
    onNewDesign: () => void;
    onShowHistory: () => void;
    onShowImages: () => void;
    onOpenApiKeyModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
    hasStarted,
    hasApiKey,
    showApiKeyButton,
    onNewDesign,
    onShowHistory,
    onShowImages,
    onOpenApiKeyModal,
}) => {
    return (
        <div className="header-controls" data-started={hasStarted ? 'true' : 'false'}>
            <div className="header-left">
                <Tooltip text="New design" position="bottom">
                    <button className="header-btn" onClick={onNewDesign} aria-label="New design">
                        <PlusIcon />
                    </button>
                </Tooltip>
                <Tooltip text="History" position="bottom">
                    <button className="header-btn" onClick={onShowHistory} aria-label="History">
                        <HistoryIcon />
                    </button>
                </Tooltip>
                <Tooltip text="Generate images" position="bottom">
                    <button className="header-btn" onClick={onShowImages} aria-label="Generate images">
                        <ImageIcon />
                    </button>
                </Tooltip>
            </div>
            {showApiKeyButton && (
                <div className="header-right">
                    <Tooltip text={hasApiKey ? 'Manage provider keys' : 'Add provider key'} position="bottom">
                        <button
                            className={`header-btn ${hasApiKey ? 'has-key' : 'needs-key'}`}
                            onClick={onOpenApiKeyModal}
                            aria-label={hasApiKey ? 'API Key configured' : 'Add API Key'}
                        >
                            <KeyIcon />
                        </button>
                    </Tooltip>
                </div>
            )}
        </div>
    );
};

export default Header;
