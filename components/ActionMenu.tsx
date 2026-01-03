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

const ShareIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
    </svg>
);

const TokensIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
    </svg>
);

const ZipIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><line x1="12" y1="11" x2="12" y2="17"/><polyline points="9 14 12 11 15 14"/>
    </svg>
);

const TailwindIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 6C9.33 6 7.67 7.33 7 10c1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35.98 1 2.09 2.15 4.59 2.15 2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.3-.74-1.91-1.35C15.61 7.15 14.5 6 12 6zM7 12c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.3.74 1.91 1.35C8.39 16.85 9.5 18 12 18c2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.3-.74-1.91-1.35C10.61 13.15 9.5 12 7 12z"/>
    </svg>
);

const ComponentIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/><path d="M3 9h6"/>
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
    onCopyTailwind: () => void;
    onCopyShadcn: () => void;
    onCopyMUI: () => void;
    onCopyChakra: () => void;
    onDownloadHtml: () => void;
    onOpenCodeSandbox: () => void;
    onOpenStackBlitz: () => void;
    onShareLink: () => void;
    onDownloadTokensCss: () => void;
    onDownloadTokensJson: () => void;
    onCopyTokensCss: () => void;
    onCopyTokensJson: () => void;
    onDownloadAllAsZip: () => void;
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
    onCopyTailwind,
    onCopyShadcn,
    onCopyMUI,
    onCopyChakra,
    onDownloadHtml,
    onOpenCodeSandbox,
    onOpenStackBlitz,
    onShareLink,
    onDownloadTokensCss,
    onDownloadTokensJson,
    onCopyTokensCss,
    onCopyTokensJson,
    onDownloadAllAsZip,
    onGenerateVariations,
    onShowCode,
    onShowInspect,
}) => {
    const [libSubmenuOpen, setLibSubmenuOpen] = React.useState(false);
    const [tokensSubmenuOpen, setTokensSubmenuOpen] = React.useState(false);
    return (
        <div className="action-menu">
            <button className="action-btn" onClick={onGridView} aria-label="Grid View">
                <GridIcon />
            </button>
            <button
                className={`action-btn ${isVisualMode ? 'active' : ''}`}
                onClick={onToggleVisualMode}
                aria-label="Visual Edit"
            >
                <EditIcon />
            </button>
            <button
                className={`action-btn ${showStyleChips ? 'active' : ''}`}
                onClick={onToggleStyleChips}
                aria-label="Style modifiers"
            >
                <SparklesIcon />
            </button>
            <button className="action-btn" onClick={onToggleFavorite} aria-label="Favorite">
                <StarIcon filled={isFavorite} />
            </button>

            {/* Export Dropdown */}
            <div className="export-dropdown">
                <button className="action-btn" onClick={onToggleExportDropdown} aria-label="Export">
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
                    <button className="dropdown-item" onClick={onCopyTailwind}>
                        <TailwindIcon /> Copy as Tailwind
                    </button>

                    {/* Component Libraries Submenu */}
                    <div className="dropdown-submenu">
                        <button
                            className="dropdown-item dropdown-submenu-trigger"
                            onClick={() => setLibSubmenuOpen(!libSubmenuOpen)}
                        >
                            <ComponentIcon /> Component Libraries
                            <span className="submenu-arrow">›</span>
                        </button>
                        <div className={`dropdown-submenu-content ${libSubmenuOpen ? 'open' : ''}`}>
                            <button className="dropdown-item" onClick={onCopyShadcn}>
                                shadcn/ui
                            </button>
                            <button className="dropdown-item" onClick={onCopyMUI}>
                                Material UI
                            </button>
                            <button className="dropdown-item" onClick={onCopyChakra}>
                                Chakra UI
                            </button>
                        </div>
                    </div>

                    <div className="dropdown-divider" />
                    <button className="dropdown-item" onClick={onDownloadHtml}>
                        <DownloadIcon /> Download HTML
                    </button>
                    <button className="dropdown-item" onClick={onDownloadAllAsZip}>
                        <ZipIcon /> Download All as ZIP
                    </button>
                    <button className="dropdown-item" onClick={onOpenCodeSandbox}>
                        <ExternalLinkIcon /> Open in CodeSandbox
                    </button>
                    <button className="dropdown-item" onClick={onOpenStackBlitz}>
                        <ExternalLinkIcon /> Open in StackBlitz
                    </button>

                    <div className="dropdown-divider" />
                    <button className="dropdown-item" onClick={onShareLink}>
                        <ShareIcon /> Share Link
                    </button>

                    {/* Design Tokens Submenu */}
                    <div className="dropdown-submenu">
                        <button
                            className="dropdown-item dropdown-submenu-trigger"
                            onClick={() => setTokensSubmenuOpen(!tokensSubmenuOpen)}
                        >
                            <TokensIcon /> Design Tokens
                            <span className="submenu-arrow">›</span>
                        </button>
                        <div className={`dropdown-submenu-content ${tokensSubmenuOpen ? 'open' : ''}`}>
                            <button className="dropdown-item" onClick={onDownloadTokensCss}>
                                Download CSS
                            </button>
                            <button className="dropdown-item" onClick={onDownloadTokensJson}>
                                Download JSON
                            </button>
                            <button className="dropdown-item" onClick={onCopyTokensCss}>
                                Copy CSS
                            </button>
                            <button className="dropdown-item" onClick={onCopyTokensJson}>
                                Copy JSON
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* More Dropdown */}
            <div className="action-dropdown">
                <button className="action-btn" onClick={onToggleMoreDropdown} aria-label="More">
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
