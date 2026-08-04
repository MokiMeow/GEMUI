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
}: ActionMenuProps) => (
    <div className="action-menu">
        <button className="action-btn" onClick={onGridView} aria-label="Grid view"><GridIcon /></button>
        <button className={`action-btn ${isVisualMode ? 'active' : ''}`} onClick={onToggleVisualMode} aria-label="Visual edit"><EditIcon /></button>
        <button className={`action-btn ${showStyleChips ? 'active' : ''}`} onClick={onToggleStyleChips} aria-label="Style modifiers"><SparklesIcon /></button>
        <button className="action-btn" onClick={onToggleFavorite} aria-label={isFavorite ? 'Remove favorite' : 'Add favorite'}><StarIcon filled={isFavorite} /></button>
        <button className="action-btn" onClick={onOpenExport} aria-label="Open export options"><DownloadIcon /></button>
        <div className="action-dropdown">
            <button className="action-btn" onClick={onToggleMoreDropdown} aria-label="More actions" aria-expanded={moreDropdownOpen}><MoreIcon /></button>
            <div className={`dropdown-menu ${moreDropdownOpen ? 'open' : ''}`}>
                <button className="dropdown-item" onClick={onGenerateVariations}><SparklesIcon /> Variations</button>
                <button className="dropdown-item" onClick={onShowCode}><CodeIcon /> Source</button>
                <button className="dropdown-item" onClick={onShowInspect}><InspectIcon /> Inspect</button>
            </div>
        </div>
    </div>
);

export default ActionMenu;
