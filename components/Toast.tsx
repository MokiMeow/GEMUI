/**
 * Toast Notification Component
 */

import React from 'react';

interface ToastProps {
    message: string | null;
}

export const Toast: React.FC<ToastProps> = ({ message }) => {
    if (!message) return null;

    return <div className="toast" role="status" aria-live="polite" aria-atomic="true">{message}</div>;
};

export default Toast;
