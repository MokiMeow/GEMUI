/**
 * First-visit privacy modal explaining data handling
 */

import React from 'react';
import { Dialog } from './Dialog';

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
    return (
        <Dialog
            isOpen={isOpen}
            title="Welcome to Flash UI"
            onClose={onAccept}
            dismissible={false}
            contentClassName="modal-content privacy-modal"
            headerPrefix={<span className="privacy-icon" aria-hidden="true"><ShieldIcon /></span>}
        >
                <div className="modal-body privacy-body">
                    <div className="privacy-scroll">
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
                            <span>Your prompts go directly to the AI provider you choose: Google, OpenAI, Anthropic, DeepSeek, or Kimi. Flash UI has no proxy server.</span>
                        </li>
                        <li>
                            <strong>No Flash UI tracking</strong>
                            <span>Flash UI does not use analytics or tracking cookies. Your chosen provider processes only the requests you send.</span>
                        </li>
                        <li>
                            <strong>Clear anytime</strong>
                            <span>Delete all stored data via API Key settings whenever you want.</span>
                        </li>
                    </ul>
                    <p className="privacy-terms">
                        Each provider's current terms apply. Flash UI links them from the provider-key settings before you connect.
                    </p>
                    </div>
                    <div className="modal-actions privacy-actions">
                        <button className="modal-btn primary privacy-accept-btn" onClick={onAccept}>
                            Got it, let's go
                        </button>
                    </div>
                </div>
        </Dialog>
    );
};

export default PrivacyModal;
