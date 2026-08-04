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

const MoreIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>
    </svg>
);

interface ActionMenuProps {
    isVisualMode: boolean;
    showStyleChips: boolean;
    isFavorite: boolean;
    moreDropdownOpen: boolean;
    onGridView: () => void;
    onToggleVisualMode: () => void;
    onToggleStyleChips: () => void;
    onToggleFavorite: () => void;
    onOpenExport: () => void;
    onToggleMoreDropdown: () => void;
    onGenerateVariations: () => void;
    onShowCode: () => void;
    onShowInspect: () => void;
    onExportFigma: () => void;
    canExportFigma: boolean;
    isExportingFigma: boolean;
}

export const ActionMenu = ({
    isVisualMode,
    showStyleChips,
    isFavorite,
    moreDropdownOpen,
    onGridView,
    onToggleVisualMode,
    onToggleStyleChips,
    onToggleFavorite,
    onOpenExport,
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
        <Tooltip text={isVisualMode ? 'Exit visual editing' : 'Visual edit'} position="bottom" delay={200}><button className={`action-btn ${isVisualMode ? 'active' : ''}`} onClick={onToggleVisualMode} aria-label="Visual edit" aria-pressed={isVisualMode}><EditIcon /></button></Tooltip>
        <Tooltip text="Style modifiers" position="bottom" delay={200}><button className={`action-btn ${showStyleChips ? 'active' : ''}`} onClick={onToggleStyleChips} aria-label="Style modifiers" aria-pressed={showStyleChips}><SparklesIcon /></button></Tooltip>
        <Tooltip text={isFavorite ? 'Remove favorite' : 'Add favorite'} position="bottom" delay={200}><button className="action-btn" onClick={onToggleFavorite} aria-label={isFavorite ? 'Remove favorite' : 'Add favorite'} aria-pressed={isFavorite}><StarIcon filled={isFavorite} /></button></Tooltip>
        <Tooltip text="Export" position="bottom" delay={200}><button className="action-btn" onClick={onOpenExport} aria-label="Open export options"><DownloadIcon /></button></Tooltip>
        <div className="action-dropdown">
            <Tooltip text="More actions" position="bottom" delay={200}><button className="action-btn" onClick={onToggleMoreDropdown} aria-label="More actions" aria-expanded={moreDropdownOpen} aria-haspopup="menu" aria-controls="design-more-menu"><MoreIcon /></button></Tooltip>
            <div id="design-more-menu" className={`dropdown-menu ${moreDropdownOpen ? 'open' : ''}`} role="menu" hidden={!moreDropdownOpen}>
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
