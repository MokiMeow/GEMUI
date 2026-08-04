import type { PreviewViewportId } from './services/artifacts/viewports';
import type { DesignDirection } from './services/gemini/schemas';
import type { TextModelId } from './services/ai/models';

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

export interface Artifact {
  id: string;
  styleName: string;
  html: string;
  status: 'streaming' | 'complete' | 'error';
  viewportId?: PreviewViewportId;
  error?: string;
  phase?: 'planning' | 'generating' | 'complete' | 'failed' | 'stopped';
  direction?: DesignDirection;
  modelId?: TextModelId;
  startedAt?: number;
  finishedAt?: number;
  attempts?: number;
  comments?: Array<{ id: string; elementId: string; text: string; timestamp: number }>;
}

export interface ProjectMemoryEntry {
  id: string;
  text: string;
  timestamp: number;
}

export interface Session {
    id: string;
    prompt: string;
    timestamp: number;
    artifacts: Artifact[];
    favoriteArtifactIds?: string[];
    memory?: ProjectMemoryEntry[];
}

export interface ComponentVariation { name: string; html: string; }
export interface VariationSuggestion { name: string; description: string; }
export interface LayoutOption { name: string; css: string; previewHtml: string; }

export type ReferenceRole = 'include' | 'style' | 'both';

export interface ReferenceImage {
  id: string;
  name: string;
  dataUrl: string;
  base64: string;
  mimeType: string;
  role: ReferenceRole;
  width?: number;
  height?: number;
}
