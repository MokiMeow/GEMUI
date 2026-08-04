/**
 * Viewport-aware tooltip for icon controls.
 */

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface TooltipProps {
    text: string;
    children: React.ReactNode;
    position?: 'top' | 'bottom' | 'left' | 'right';
    delay?: number;
    shortcut?: string;
}

interface TooltipCoordinates {
    left: number;
    top: number;
}

const VIEWPORT_GUTTER = 8;
const CONTROL_GAP = 8;

export const Tooltip: React.FC<TooltipProps> = ({
    text,
    children,
    position = 'bottom',
    delay = 400,
    shortcut,
}) => {
    const [visible, setVisible] = useState(false);
    const [coordinates, setCoordinates] = useState<TooltipCoordinates | null>(null);
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const tooltipRef = useRef<HTMLDivElement>(null);

    const hideTooltip = useCallback(() => {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
        setVisible(false);
        setCoordinates(null);
    }, []);

    const showTooltip = () => {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => setVisible(true), delay);
    };

    const placeTooltip = useCallback(() => {
        const wrapper = wrapperRef.current;
        const tooltip = tooltipRef.current;
        if (!wrapper || !tooltip) return;

        const anchor = wrapper.getBoundingClientRect();
        const bubble = tooltip.getBoundingClientRect();
        let left = anchor.left + (anchor.width - bubble.width) / 2;
        let top = anchor.bottom + CONTROL_GAP;

        if (position === 'top') top = anchor.top - bubble.height - CONTROL_GAP;
        if (position === 'left') {
            left = anchor.left - bubble.width - CONTROL_GAP;
            top = anchor.top + (anchor.height - bubble.height) / 2;
        }
        if (position === 'right') {
            left = anchor.right + CONTROL_GAP;
            top = anchor.top + (anchor.height - bubble.height) / 2;
        }

        setCoordinates({
            left: Math.max(VIEWPORT_GUTTER, Math.min(left, window.innerWidth - bubble.width - VIEWPORT_GUTTER)),
            top: Math.max(VIEWPORT_GUTTER, Math.min(top, window.innerHeight - bubble.height - VIEWPORT_GUTTER)),
        });
    }, [position]);

    useLayoutEffect(() => {
        if (visible) placeTooltip();
    }, [placeTooltip, shortcut, text, visible]);

    useEffect(() => {
        if (!visible) return;
        const reposition = () => placeTooltip();
        window.addEventListener('resize', reposition);
        window.addEventListener('scroll', reposition, true);
        return () => {
            window.removeEventListener('resize', reposition);
            window.removeEventListener('scroll', reposition, true);
        };
    }, [placeTooltip, visible]);

    useEffect(() => () => {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
    }, []);

    const bubble = visible && typeof document !== 'undefined' ? createPortal(
        <div
            ref={tooltipRef}
            className="tooltip"
            role="tooltip"
            data-ready={coordinates ? 'true' : 'false'}
            style={coordinates ? { left: coordinates.left, top: coordinates.top } : undefined}
        >
            <span className="tooltip-text">{text}</span>
            {shortcut && <span className="tooltip-shortcut">{shortcut}</span>}
        </div>,
        document.body,
    ) : null;

    return (
        <div
            ref={wrapperRef}
            className="tooltip-wrapper"
            onMouseEnter={showTooltip}
            onMouseLeave={hideTooltip}
            onMouseDown={hideTooltip}
            onFocus={showTooltip}
            onBlur={hideTooltip}
        >
            {children}
            {bubble}
        </div>
    );
};

export default Tooltip;
