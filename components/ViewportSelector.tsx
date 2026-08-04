import { VIEWPORTS, type PreviewViewportId } from '../services/artifacts/viewports';

export const ViewportSelector = ({ value, onChange, disabled = false }: {
    value: PreviewViewportId;
    onChange: (viewport: PreviewViewportId) => void;
    disabled?: boolean;
}) => (
    <fieldset className="viewport-selector">
        <legend className="sr-only">Preview viewport</legend>
        {VIEWPORTS.map((viewport) => (
            <label key={viewport.id} className={value === viewport.id ? 'active' : ''}>
                <input
                    type="radio"
                    name="preview-viewport"
                    value={viewport.id}
                    checked={value === viewport.id}
                    onChange={() => onChange(viewport.id)}
                    disabled={disabled}
                    aria-label={`${viewport.label} ${viewport.width} by ${viewport.height}`}
                />
                <span>{viewport.label}</span>
                <small>{viewport.width}Ã—{viewport.height}</small>
            </label>
        ))}
    </fieldset>
);
