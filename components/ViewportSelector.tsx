import { useEffect, useId, useRef, useState } from 'react';
import { VIEWPORTS, type PreviewViewportId } from '../services/artifacts/viewports';
import { Tooltip } from './Tooltip';

const ViewportIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <rect x="3" y="4" width="18" height="13" rx="2" />
        <path d="M8 21h8M12 17v4" />
    </svg>
);

export const ViewportSelector = ({ value, onChange, disabled = false }: {
    value: PreviewViewportId;
    onChange: (viewport: PreviewViewportId) => void;
    disabled?: boolean;
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const menuId = useId();
    const selected = VIEWPORTS.find((viewport) => viewport.id === value) || VIEWPORTS[0];

    useEffect(() => {
        if (!isOpen) return;
        const onPointerDown = (event: PointerEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                setIsOpen(false);
            }
        };
        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [isOpen]);

    return (
        <div className="viewport-selector" ref={rootRef}>
            <Tooltip text={`Preview size: ${selected.label}`} position="bottom" delay={200}>
                <button
                    type="button"
                    className={`action-btn ${isOpen ? 'active' : ''}`}
                    onClick={() => setIsOpen((current) => !current)}
                    disabled={disabled}
                    aria-label={`Preview size: ${selected.label} ${selected.width} by ${selected.height}`}
                    aria-expanded={isOpen}
                    aria-haspopup="menu"
                    aria-controls={menuId}
                >
                    <ViewportIcon />
                </button>
            </Tooltip>
            {isOpen && (
                <div id={menuId} className="viewport-menu" role="menu" aria-label="Preview sizes">
                    {VIEWPORTS.map((viewport) => (
                        <button
                            key={viewport.id}
                            type="button"
                            className="viewport-menu-item"
                            role="menuitemradio"
                            aria-checked={viewport.id === value}
                            aria-label={`${viewport.label} ${viewport.width} by ${viewport.height}`}
                            onClick={() => {
                                onChange(viewport.id);
                                setIsOpen(false);
                            }}
                        >
                            <span>{viewport.label}</span>
                            <small>{viewport.width}×{viewport.height}</small>
                            <span className="viewport-check" aria-hidden="true">{viewport.id === value ? '✓' : ''}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};
