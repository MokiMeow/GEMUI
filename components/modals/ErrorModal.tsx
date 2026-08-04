/**
 * Error Modal Component
 */

import React, { useState, useEffect } from 'react';
import { ErrorModalState } from '../../hooks/useErrorModal';
import { Dialog } from './Dialog';

interface ErrorModalProps {
    state: ErrorModalState;
    onClose: () => void;
    onChangeApiKey: () => void;
    onRetry?: () => void;
}

export const ErrorModal: React.FC<ErrorModalProps> = ({
    state,
    onClose,
    onChangeApiKey,
    onRetry,
}) => {
    const [countdown, setCountdown] = useState<number | null>(null);

    useEffect(() => {
        const retryIn = state.retryIn;
        if (retryIn && state.show) {
            const startTimer = window.setTimeout(() => setCountdown(retryIn), 0);
            const interval = setInterval(() => {
                setCountdown(prev => {
                    if (prev === null || prev <= 1) {
                        clearInterval(interval);
                        return null;
                    }
                    return prev - 1;
                });
            }, 1000);
            return () => {
                window.clearTimeout(startTimer);
                clearInterval(interval);
            };
        }
        const resetTimer = window.setTimeout(() => setCountdown(null), 0);
        return () => window.clearTimeout(resetTimer);
    }, [state.retryIn, state.show]);

    const canRetry = !state.retryIn || countdown === null;

    return (
        <Dialog
            isOpen={state.show}
            title={state.title}
            onClose={onClose}
            contentClassName="modal-content error-modal"
            headerClassName="modal-header error"
            headerPrefix={<div className="error-icon" aria-hidden="true">!</div>}
        >
                <div className="modal-body">
                    <p className="error-message" role="alert">{state.message}</p>
                    {countdown !== null && (
                        <div className="retry-timer">
                            <span>⏱️</span> You can retry in {countdown} seconds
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
                        {onRetry && (
                            <button
                                className="modal-btn primary"
                                onClick={() => { onClose(); onRetry(); }}
                                disabled={!canRetry}
                            >
                                {canRetry ? 'Try Again' : `Wait ${countdown}s`}
                            </button>
                        )}
                        {!onRetry && (
                            <button className="modal-btn primary" onClick={onClose}>
                                Got it
                            </button>
                        )}
                    </div>
                </div>
        </Dialog>
    );
};

export default ErrorModal;
