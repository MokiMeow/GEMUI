export type PreviewViewportId = 'mobile' | 'tablet' | 'laptop' | 'desktop';

export interface PreviewViewport {
    id: PreviewViewportId;
    label: string;
    width: number;
    height: number;
}

export const VIEWPORTS: readonly PreviewViewport[] = Object.freeze([
    Object.freeze({ id: 'mobile' as const, label: 'Mobile', width: 390, height: 844 }),
    Object.freeze({ id: 'tablet' as const, label: 'Tablet', width: 768, height: 1024 }),
    Object.freeze({ id: 'laptop' as const, label: 'Laptop', width: 1280, height: 800 }),
    Object.freeze({ id: 'desktop' as const, label: 'Desktop', width: 1440, height: 900 }),
]);

export const DEFAULT_VIEWPORT_ID: PreviewViewportId = 'laptop';

export const getViewport = (id: string | undefined): PreviewViewport => (
    VIEWPORTS.find((viewport) => viewport.id === id)
    || VIEWPORTS.find((viewport) => viewport.id === DEFAULT_VIEWPORT_ID)
    || VIEWPORTS[0]
);
