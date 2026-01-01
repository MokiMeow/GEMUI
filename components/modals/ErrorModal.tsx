/**
 * Error Modal Component
 */

import React from 'react';
import { ErrorModalState } from '../../hooks/useErrorModal';

interface ErrorModalProps {
    state: ErrorModalState;
    onClose: () => void;
    onChangeApiKey: () => void;
}

export const ErrorModal: React.FC<ErrorModalProps> = ({
    state,
    onClose,
    onChangeApiKey,
}) => {
    if (!state.show) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content error-modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header error">
                    <div className="error-icon">⚠️</div>
                    <h2>{state.title}</h2>
                    <button className="modal-close" onClick={onClose}>×</button>
                </div>
                <div className="modal-body">
                    <p className="error-message">{state.message}</p>
                    {state.retryIn && (
                        <div className="retry-timer">
                            <span>⏱️</span> You can try again in ~{state.retryIn} seconds
                        </div>
                    )}
                    <div className="error-suggestion">
                        <strong>What to do:</strong>
                        <p>{state.suggestion}</p>
                    </div>
                    <div className="modal-actions">
                        <button className="modal-btn secondary" onClick={onChangeApiKey}>
                            Change API Key
                        </button>
                        <button className="modal-btn primary" onClick={onClose}>
                            Got it
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ErrorModal;
