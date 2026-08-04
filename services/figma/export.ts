import { sanitizeExportTreePayload } from '../../utils/iframeSecurity';

const MAX_FIGMA_NODES = 1_000;
const MAX_FIGMA_PAYLOAD_BYTES = 1_000_000;

type ExportRequest = { type: 'flashui:export-tree'; artifactId: string };
type PostExportRequest = (message: ExportRequest) => boolean | void;
export type FigmaExportNode = ReturnType<typeof sanitizeExportTreePayload>[number];

interface PendingExport {
    artifactId: string;
    resolve: (nodes: FigmaExportNode[]) => void;
    reject: (error: Error) => void;
    timeout: ReturnType<typeof setTimeout>;
}

export interface FigmaExportController {
    start(artifactId: string): Promise<FigmaExportNode[]>;
    accept(message: unknown): boolean;
    cancel(reason?: string): void;
}

export const createFigmaExportController = ({
    post,
    timeoutMs = 8_000,
}: {
    post: PostExportRequest;
    timeoutMs?: number;
}): FigmaExportController => {
    let pending: PendingExport | null = null;

    const rejectPending = (error: Error) => {
        if (!pending) return;
        const current = pending;
        pending = null;
        clearTimeout(current.timeout);
        current.reject(error);
    };

    return {
        start(artifactId) {
            if (!artifactId) return Promise.reject(new Error('Select a complete artifact before exporting to Figma.'));
            if (pending) rejectPending(new Error('The previous Figma export was replaced by a new request.'));

            return new Promise<FigmaExportNode[]>((resolve, reject) => {
                const timeout = setTimeout(() => {
                    rejectPending(new Error('Figma export timed out. Try focusing the design and exporting again.'));
                }, timeoutMs);
                pending = { artifactId, resolve, reject, timeout };

                try {
                    if (post({ type: 'flashui:export-tree', artifactId }) === false) {
                        rejectPending(new Error('The design preview is not ready for Figma export.'));
                    }
                } catch {
                    rejectPending(new Error('The Figma export request could not be sent.'));
                }
            });
        },
        accept(message) {
            if (!pending || !message || typeof message !== 'object') return false;
            const candidate = message as Record<string, unknown>;
            if (candidate.type !== 'flashui:export-tree-result' || candidate.artifactId !== pending.artifactId) return false;

            const current = pending;
            pending = null;
            clearTimeout(current.timeout);
            try {
                if (!Array.isArray(candidate.nodes)) throw new Error('The Figma export returned an invalid node tree.');
                if (candidate.nodes.length > MAX_FIGMA_NODES || JSON.stringify(candidate).length > MAX_FIGMA_PAYLOAD_BYTES) {
                    throw new Error('The Figma export is too large. Simplify the design and try again.');
                }
                const nodes = sanitizeExportTreePayload(candidate) as FigmaExportNode[];
                if (!nodes.length) throw new Error('The Figma export did not contain any importable layers.');
                current.resolve(nodes);
            } catch (error) {
                current.reject(error instanceof Error ? error : new Error('The Figma export payload was invalid.'));
            }
            return true;
        },
        cancel(reason = 'Figma export cancelled.') {
            rejectPending(new Error(reason));
        },
    };
};
