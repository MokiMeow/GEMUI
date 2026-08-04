import { type KeyboardEvent, type MouseEvent, type ReactNode, type RefObject, useEffect, useId, useRef } from 'react';

const FOCUSABLE = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(',');

interface DialogProps {
    isOpen: boolean;
    title: string;
    onClose: () => void;
    children: ReactNode;
    dismissible?: boolean;
    initialFocusRef?: RefObject<HTMLElement | null>;
    overlayClassName?: string;
    contentClassName?: string;
    headerClassName?: string;
    closeButtonClassName?: string;
    headerPrefix?: ReactNode;
    descriptionId?: string;
}

export const Dialog = ({
    isOpen,
    title,
    onClose,
    children,
    dismissible = true,
    initialFocusRef,
    overlayClassName = 'modal-overlay',
    contentClassName = 'modal-content',
    headerClassName = 'modal-header',
    closeButtonClassName = 'modal-close',
    headerPrefix,
    descriptionId,
}: DialogProps) => {
    const generatedTitleId = useId();
    const titleId = `dialog-title-${generatedTitleId.replace(/:/g, '')}`;
    const dialogRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isOpen) return;
        const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const timer = window.setTimeout(() => {
            const fallback = dialogRef.current?.querySelector<HTMLElement>(FOCUSABLE);
            const preferred = initialFocusRef?.current;
            (preferred?.matches(FOCUSABLE) ? preferred : fallback || dialogRef.current)?.focus();
        }, 0);
        return () => {
            window.clearTimeout(timer);
            previouslyFocused?.focus();
        };
    }, [initialFocusRef, isOpen]);

    if (!isOpen) return null;

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'Escape' && dismissible) {
            event.preventDefault();
            onClose();
            return;
        }
        if (event.key !== 'Tab') return;
        const focusable = [...(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) || [])]
            .filter((element) => element.getAttribute('aria-hidden') !== 'true');
        if (!focusable.length) {
            event.preventDefault();
            dialogRef.current?.focus();
            return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    };

    const handleOverlayClick = (event: MouseEvent<HTMLDivElement>) => {
        if (dismissible && event.target === event.currentTarget) onClose();
    };

    return (
        <div className={overlayClassName} onClick={handleOverlayClick} data-testid="dialog-overlay">
            <div
                ref={dialogRef}
                className={contentClassName}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={descriptionId}
                tabIndex={-1}
                onKeyDown={handleKeyDown}
            >
                <div className={headerClassName}>
                    {headerPrefix}
                    <h2 id={titleId}>{title}</h2>
                    {dismissible && (
                        <button type="button" className={closeButtonClassName} onClick={onClose} aria-label={`Close ${title}`}>
                            &times;
                        </button>
                    )}
                </div>
                {children}
            </div>
        </div>
    );
};

export default Dialog;
