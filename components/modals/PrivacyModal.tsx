/**
 * First-visit privacy modal explaining data handling
 */

import React from 'react';

interface PrivacyModalProps {
    isOpen: boolean;
    onAccept: () => void;
}

const ShieldIcon = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    </svg>
);

export const PrivacyModal: React.FC<PrivacyModalProps> = ({ isOpen, onAccept }) => {
    if (!isOpen) return null;

    return (
        <div className="modal-overlay">
            <div className="modal-content privacy-modal">
                <div className="modal-header">
                    <div className="privacy-header-content">
                        <span className="privacy-icon"><ShieldIcon /></span>
                        <h2>Welcome to Flash UI</h2>
                    </div>
                </div>
                <div className="modal-body">
                    <p className="modal-description">
                        Before you start, here's how your data is handled:
                    </p>
                    <ul className="privacy-list">
                        <li>
                            <strong>Your API key stays local</strong>
                            <span>Stored only in your browser (session by default). We never see or collect it.</span>
                        </li>
                        <li>
                            <strong>Designs stay on your device</strong>
                            <span>All prompts and generated designs are saved locally in your browser.</span>
                        </li>
                        <li>
                            <strong>Direct API calls only</strong>
                            <span>Your prompts go directly to Google's Gemini API - no middleman servers.</span>
                        </li>
                        <li>
                            <strong>No GEMUI tracking</strong>
                            <span>GEMUI does not use analytics or tracking cookies. Requests you generate are sent directly to Google Gemini.</span>
                        </li>
                        <li>
                            <strong>Clear anytime</strong>
                            <span>Delete all stored data via API Key settings whenever you want.</span>
                        </li>
                    </ul>
                    <p className="privacy-terms">
                        By using Flash UI, you agree to{' '}
                        <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">
                            Google's Gemini API Terms
                        </a>
                    </p>
                    <div className="modal-actions privacy-actions">
                        <button className="modal-btn primary privacy-accept-btn" onClick={onAccept}>
                            Got it, let's go
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PrivacyModal;
