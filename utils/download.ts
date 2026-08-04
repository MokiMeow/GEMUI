/**
 * Download utility functions for Flash UI
 */

import JSZip from 'jszip';
import { buildHtmlExport, buildZipManifest } from '../services/artifacts/export';
import type { PreviewViewportId } from '../services/artifacts/viewports';

/**
 * Wrap raw HTML in a proper document structure
 */
export const wrapHtmlDocument = (rawHtml: string): string => {
    return buildHtmlExport(rawHtml);
};

/**
 * Download HTML as a file
 */
export const downloadHtml = (filename: string, rawHtml: string): void => {
    const html = wrapHtmlDocument(rawHtml);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
};

/**
 * Download any text file
 */
export const downloadTextFile = (
    filename: string,
    contents: string,
    mimeType = 'text/plain;charset=utf-8'
): void => {
    const blob = new Blob([contents], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
};

/**
 * Copy text to clipboard
 */
export const copyToClipboard = async (text: string): Promise<boolean> => {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (e) {
        console.warn('Failed to copy to clipboard:', e);
        return false;
    }
};

/**
 * Artifact data for batch export
 */
interface ExportArtifact {
    styleName: string;
    html: string;
    viewportId?: PreviewViewportId;
}

/**
 * Sanitize filename by removing invalid characters
 */
const sanitizeFilename = (name: string): string => {
    return name
        .replace(/[<>:"/\\|?*]/g, '')
        .replace(/\s+/g, '-')
        .toLowerCase()
        .slice(0, 50);
};

/**
 * Download all artifacts as a ZIP file
 */
export const downloadBatchAsZip = async (
    artifacts: ExportArtifact[],
    sessionPrompt: string
): Promise<void> => {
    const zip = new JSZip();
    const folderName = sanitizeFilename(sessionPrompt) || 'flash-ui-export';
    const folder = zip.folder(folderName);

    if (!folder) {
        throw new Error('Failed to create ZIP folder');
    }

    const manifestInputs = artifacts.map((artifact, index) => {
        const html = wrapHtmlDocument(artifact.html);
        const filename = `${index + 1}-${sanitizeFilename(artifact.styleName)}.html`;
        folder.file(filename, html);
        return { filename, html, viewportId: artifact.viewportId };
    });
    const manifest = await buildZipManifest(manifestInputs);
    folder.file('manifest.json', JSON.stringify(manifest, null, 2));
    folder.file('README.md', [
        '# Flash UI export',
        '',
        'Open any HTML file directly in a modern browser. No install or build step is required.',
        '',
        'The files are the same normalized artifacts used by Flash UI preview and HTML download.',
        'See manifest.json for the selected viewport, fidelity warnings, byte length, and SHA-256 checksum of each file.',
    ].join('\n'));

    // Generate and download ZIP
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${folderName}.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
};
