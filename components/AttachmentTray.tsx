import type { ReferenceImage, ReferenceRole } from '../types';

interface AttachmentTrayProps {
    references: ReferenceImage[];
    maximum: number;
    disabled?: boolean;
    onPreview: (reference: ReferenceImage) => void;
    onRemove: (id: string) => void;
    onRoleChange: (id: string, role: ReferenceRole) => void;
}

export const AttachmentTray = ({
    references,
    maximum,
    disabled = false,
    onPreview,
    onRemove,
    onRoleChange,
}: AttachmentTrayProps) => {
    if (references.length === 0) return null;

    return (
        <section className="attachment-tray" aria-label="Reference images">
            <div className="attachment-tray-summary">{references.length} of {maximum} references</div>
            <div className="attachment-tray-list">
                {references.map((reference) => (
                    <article className="attachment-item" key={reference.id}>
                        <button
                            type="button"
                            className="attachment-preview"
                            aria-label={`Preview ${reference.name}`}
                            onClick={() => onPreview(reference)}
                            disabled={disabled}
                        >
                            <img src={reference.dataUrl} alt="" width="42" height="42" />
                        </button>
                        <div className="attachment-details">
                            <span className="attachment-name" title={reference.name}>{reference.name}</span>
                            <select
                                aria-label={`Role for ${reference.name}`}
                                value={reference.role}
                                onChange={(event) => onRoleChange(reference.id, event.target.value as ReferenceRole)}
                                disabled={disabled}
                            >
                                <option value="style">Style only</option>
                                <option value="include">Include image</option>
                                <option value="both">Style + include</option>
                            </select>
                        </div>
                        <button
                            type="button"
                            className="attachment-remove"
                            aria-label={`Remove ${reference.name}`}
                            onClick={() => onRemove(reference.id)}
                            disabled={disabled}
                        >
                            &times;
                        </button>
                    </article>
                ))}
            </div>
        </section>
    );
};
