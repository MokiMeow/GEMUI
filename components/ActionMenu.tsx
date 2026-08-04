import {
    GridIcon,
    SparklesIcon,
    StarIcon,
    DownloadIcon,
    CodeIcon,
    InspectIcon,
    EditIcon,
} from './Icons';
import { Tooltip } from './Tooltip';
import type { ReactNode } from 'react';

const MoreIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>
    </svg>
);

const MemoryIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M7 5.5A2.5 2.5 0 0 1 9.5 3H18v15h-8.5A2.5 2.5 0 0 0 7 20.5z" />
        <path d="M7 5.5v15M10.5 7H15M10.5 11H15" />
    </svg>
);

interface ActionMenuProps {
    viewportControl?: ReactNode;
    isVisualMode: boolean;
    showStyleChips: boolean;
    isFavorite: boolean;
    moreDropdownOpen: boolean;
    onGridView: () => void;
    onToggleVisualMode: () => void;
    onToggleStyleChips: () => void;
    onToggleFavorite: () => void;
    onOpenExport: () => void;
    onOpenMemory: () => void;
    onToggleMoreDropdown: () => void;
    onGenerateVariations: () => void;
    onShowCode: () => void;
    onShowInspect: () => void;
    onExportFigma: () => void;
    canExportFigma: boolean;
    isExportingFigma: boolean;
}

export const ActionMenu = ({
    viewportControl,
    isVisualMode,
    showStyleChips,
    isFavorite,
    moreDropdownOpen,
    onGridView,
    onToggleVisualMode,
    onToggleStyleChips,
    onToggleFavorite,
    onOpenExport,
    onOpenMemory,
    onToggleMoreDropdown,
    onGenerateVariations,
    onShowCode,
    onShowInspect,
    onExportFigma,
    canExportFigma,
    isExportingFigma,
}: ActionMenuProps) => (
    <nav className="action-menu" aria-label="Design actions">
        <Tooltip text="Grid view" position="bottom" delay={200}><button className="action-btn" onClick={onGridView} aria-label="Grid view"><GridIcon /></button></Tooltip>
        {viewportControl}
        <Tooltip text={isVisualMode ? 'Exit visual editing' : 'Visual edit'} position="bottom" delay={200}><button className={`action-btn ${isVisualMode ? 'active' : ''}`} onClick={onToggleVisualMode} aria-label="Visual edit" aria-pressed={isVisualMode}><EditIcon /></button></Tooltip>
        <div className="action-dropdown">
            <Tooltip text="More actions" position="bottom" delay={200}><button className="action-btn" onClick={onToggleMoreDropdown} aria-label="More actions" aria-expanded={moreDropdownOpen} aria-haspopup="menu" aria-controls="design-more-menu"><MoreIcon /></button></Tooltip>
            <div id="design-more-menu" className={`dropdown-menu ${moreDropdownOpen ? 'open' : ''}`} role="menu" hidden={!moreDropdownOpen}>
                <button role="menuitem" className="dropdown-item" onClick={() => { onToggleStyleChips(); onToggleMoreDropdown(); }}><SparklesIcon /> {showStyleChips ? 'Hide style modifiers' : 'Style modifiers'}</button>
                <button role="menuitem" className="dropdown-item" onClick={() => { onToggleFavorite(); onToggleMoreDropdown(); }}><StarIcon filled={isFavorite} /> {isFavorite ? 'Remove favorite' : 'Add favorite'}</button>
                <button role="menuitem" className="dropdown-item" onClick={() => { onOpenExport(); onToggleMoreDropdown(); }}><DownloadIcon /> Export</button>
                <button role="menuitem" className="dropdown-item" onClick={() => { onOpenMemory(); onToggleMoreDropdown(); }}><MemoryIcon /> Project memory</button>
                <div className="dropdown-separator" role="separator" />
                <button role="menuitem" className="dropdown-item" onClick={onGenerateVariations}><SparklesIcon /> Variations</button>
                <button role="menuitem" className="dropdown-item" onClick={onShowCode}><CodeIcon /> Source</button>
                <button role="menuitem" className="dropdown-item" onClick={onShowInspect}><InspectIcon /> Inspect</button>
                <button role="menuitem" className="dropdown-item" onClick={onExportFigma} disabled={!canExportFigma || isExportingFigma} aria-busy={isExportingFigma}>
                    <DownloadIcon /> {isExportingFigma ? 'Preparing Figma JSON…' : 'Figma JSON'}
                </button>
            </div>
        </div>
    </nav>
);

export default ActionMenu;
