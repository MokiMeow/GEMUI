export type ExperimentalExportId = 'react' | 'vue' | 'tailwind' | 'shadcn' | 'mui' | 'chakra';

interface ExportSheetProps {
    disabled: boolean;
    onDownloadHtml: () => void;
    onDownloadZip: () => void;
    onDownloadPng: () => void;
    onOpenCodeSandbox: () => void;
    onOpenStackBlitz: () => void;
    onDownloadTokens: () => void;
    onShareLink: () => void;
    onExperimentalExport: (id: ExperimentalExportId) => void;
    warnings?: string[];
}

export const ExportSheet = ({ disabled, onDownloadHtml, onDownloadZip, onDownloadPng, onOpenCodeSandbox, onOpenStackBlitz, onDownloadTokens, onShareLink, onExperimentalExport, warnings = [] }: ExportSheetProps) => (
    <div className="export-sheet">
        <section>
            <h3>Trusted exports</h3>
            <p>Deterministic output from the complete artifact and selected viewport.</p>
            <div className="export-sheet-grid">
                <button disabled={disabled} onClick={onDownloadHtml}>Download HTML</button>
                <button disabled={disabled} onClick={onDownloadZip}>Download ZIP</button>
                <button disabled={disabled} onClick={onDownloadPng}>Download PNG</button>
                <button disabled={disabled} onClick={onOpenCodeSandbox}>Open CodeSandbox</button>
                <button disabled={disabled} onClick={onOpenStackBlitz}>Open StackBlitz</button>
                <button disabled={disabled} onClick={onDownloadTokens}>Download tokens</button>
                <button disabled={disabled} onClick={onShareLink}>Create share link</button>
            </div>
        </section>
        <section>
            <h3>Experimental conversions</h3>
            <p>Review and test converted code before using it in a project.</p>
            <div className="export-sheet-grid compact">
                {(['react', 'vue', 'tailwind', 'shadcn', 'mui', 'chakra'] as const).map((id) => (
                    <button key={id} disabled={disabled} onClick={() => onExperimentalExport(id)}>{id}</button>
                ))}
            </div>
            {warnings.length > 0 && (
                <div className="export-conversion-warnings" role="status">
                    <strong>Conversion warnings</strong>
                    <ul>{warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
                </div>
            )}
        </section>
    </div>
);
