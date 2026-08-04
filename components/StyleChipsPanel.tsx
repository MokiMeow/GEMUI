/**
 * Style Chips Panel Component
 */

import React from 'react';
import { STYLE_CHIPS, StyleChip } from '../constants/styleChips';

interface StyleChipsPanelProps {
    isOpen: boolean;
    isLoading: boolean;
    onClose: () => void;
    onApplyChip: (chip: StyleChip) => void;
}

export const StyleChipsPanel: React.FC<StyleChipsPanelProps> = ({
    isOpen,
    isLoading,
    onClose,
    onApplyChip,
}) => {
    if (!isOpen) return null;

    return (
        <div className="style-chips-panel">
            <div className="style-chips-header">
                <span>Quick Styles</span>
                <button className="style-chips-close" onClick={onClose} aria-label="Close quick styles">×</button>
            </div>
            <div className="style-chips-grid">
                {STYLE_CHIPS.map((chip) => (
                    <button
                        key={chip.id}
                        className="style-chip"
                        onClick={() => onApplyChip(chip)}
                        disabled={isLoading}
                    >
                        {chip.label}
                    </button>
                ))}
            </div>
        </div>
    );
};

export default StyleChipsPanel;
