import type { ProjectMemoryEntry } from '../types';

export const ProjectMemoryPanel = ({
    entries,
    onDelete,
    onClear,
}: {
    entries: readonly ProjectMemoryEntry[];
    onDelete: (id: string) => void;
    onClear: () => void;
}) => (
    <section className="project-memory-panel" aria-label="Remembered project changes">
        <p className="project-memory-intro">
            Remembered changes are stored with this project in this browser. They are sent only to your selected provider during a follow-up edit.
        </p>
        {entries.length === 0 ? (
            <div className="project-memory-empty">No remembered changes yet. Successful edits from the focused composer will appear here.</div>
        ) : (
            <>
                <ol className="project-memory-list">
                    {[...entries].reverse().map((entry) => (
                        <li key={entry.id}>
                            <span>{entry.text}</span>
                            <button type="button" onClick={() => onDelete(entry.id)} aria-label={`Forget: ${entry.text}`}>×</button>
                        </li>
                    ))}
                </ol>
                <button type="button" className="project-memory-clear" onClick={onClear}>Clear project memory</button>
            </>
        )}
        <p className="project-memory-limit">Flash UI keeps only the newest eight changes. API keys, generated code, and hidden model reasoning are never remembered here.</p>
    </section>
);

export default ProjectMemoryPanel;
