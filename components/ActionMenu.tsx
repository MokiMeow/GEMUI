/**
 * Action Menu Component - Top right when artifact is focused
 */

import React from 'react';
import {
    GridIcon,
    SparklesIcon,
    StarIcon,
    DownloadIcon,
    CodeIcon,
    InspectIcon,
    EditIcon,
} from './Icons';

const MoreIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>
    </svg>
);

const CopyIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
    </svg>
);

const ExternalLinkIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
    </svg>
);

interface ActionMenuProps {
    isVisualMode: boolean;
    showStyleChips: boolean;
    isFavorite: boolean;
    exportDropdownOpen: boolean;
    moreDropdownOpen: boolean;
    onGridView: () => void;
    onToggleVisualMode: () => void;
    onToggleStyleChips: () => void;
    onToggleFavorite: () => void;
    onToggleExportDropdown: () => void;
    onToggleMoreDropdown: () => void;
    onCopyHtml: () => void;
    onCopyReact: () => void;
    onCopyVue: () => void;
    onDownloadHtml: () => void;
    onOpenCodeSandbox: () => void;
    onGenerateVariations: () => void;
    onShowCode: () => void;
    onShowInspect: () => void;
}

export const ActionMenu: React.FC<ActionMenuProps> = ({
    isVisualMode,
    showStyleChips,
    isFavorite,
    exportDropdownOpen,
    moreDropdownOpen,
    onGridView,
    onToggleVisualMode,
    onToggleStyleChips,
    onToggleFavorite,
    onToggleExportDropdown,
    onToggleMoreDropdown,
    onCopyHtml,
    onCopyReact,
    onCopyVue,
    onDownloadHtml,
    onOpenCodeSandbox,
    onGenerateVariations,
    onShowCode,
    onShowInspect,
}) => {
    return (
        <div className="action-menu">
            <button className="action-btn" onClick={onGridView} title="Grid View">
                <GridIcon />
            </button>
            <button
                className={`action-btn ${isVisualMode ? 'active' : ''}`}
                onClick={onToggleVisualMode}
                title="Visual Edit"
            >
                <EditIcon />
            </button>
            <button
                className={`action-btn ${showStyleChips ? 'active' : ''}`}
                onClick={onToggleStyleChips}
                title="Style modifiers"
            >
                <SparklesIcon />
            </button>
            <button className="action-btn" onClick={onToggleFavorite} title="Favorite">
                <StarIcon filled={isFavorite} />
            </button>

            {/* Export Dropdown */}
            <div className="export-dropdown">
                <button className="action-btn" onClick={onToggleExportDropdown} title="Export">
                    <DownloadIcon />
                </button>
                <div className={`dropdown-menu export-menu ${exportDropdownOpen ? 'open' : ''}`}>
                    <div className="dropdown-section">Export as</div>
                    <button className="dropdown-item" onClick={onCopyHtml}>
                        <CopyIcon /> Copy HTML
                    </button>
                    <button className="dropdown-item" onClick={onCopyReact}>
                        <CodeIcon /> Copy as React
                    </button>
                    <button className="dropdown-item" onClick={onCopyVue}>
                        <CodeIcon /> Copy as Vue
                    </button>
                    <div className="dropdown-divider" />
                    <button className="dropdown-item" onClick={onDownloadHtml}>
                        <DownloadIcon /> Download HTML
                    </button>
                    <button className="dropdown-item" onClick={onOpenCodeSandbox}>
                        <ExternalLinkIcon /> Open in CodeSandbox
                    </button>
                </div>
            </div>

            {/* More Dropdown */}
            <div className="action-dropdown">
                <button className="action-btn" onClick={onToggleMoreDropdown} title="More">
                    <MoreIcon />
                </button>
                <div className={`dropdown-menu ${moreDropdownOpen ? 'open' : ''}`}>
                    <button className="dropdown-item" onClick={onGenerateVariations}>
                        <SparklesIcon /> Variations
                    </button>
                    <button className="dropdown-item" onClick={onShowCode}>
                        <CodeIcon /> Source
                    </button>
                    <button className="dropdown-item" onClick={onShowInspect}>
                        <InspectIcon /> Inspect
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ActionMenu;
