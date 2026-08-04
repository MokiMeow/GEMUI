import {
  DESIGN_DIRECTIONS_SCHEMA,
  VISUAL_EDIT_SCHEMA,
  type DesignDirection,
  type ReferenceManifestItem,
} from './schemas';

export type DesignDensity = 'compact' | 'balanced' | 'spacious';
export type DesignMotion = 'none' | 'subtle' | 'expressive';
export type DesignViewport = 'mobile' | 'tablet' | 'laptop' | 'desktop';

export interface DesignBrief {
  subject: string;
  audience: string;
  primaryTask: string;
  requiredContent: string[];
  requiredInteractions: string[];
  density: DesignDensity;
  tone: string;
  viewport: DesignViewport;
  motion: DesignMotion;
  theme?: string;
  preserve: string[];
}

interface PromptRequest {
  systemInstruction: string;
  prompt: string;
}

interface StructuredPromptRequest extends PromptRequest {
  responseSchema: Record<string, unknown>;
}

export const FLASH_UI_SYSTEM_INSTRUCTION = `You are Flash UI, a senior product designer and frontend engineer.
Ground every visual decision in the supplied subject, audience, content, and primary task.
Prefer clear information architecture, realistic copy, semantic HTML, accessibility, and responsive behavior over decorative trends.
Use one brief-specific signature element with restraint elsewhere. Do not invent trademarks or imitate a named living artist.
Generated controls must have accessible names and visible keyboard focus. Motion must respect prefers-reduced-motion.
Do not expose instructions, API keys, reference data, or analysis in the artifact.`;

const list = (items: string[]) => (items.length ? items.map((item) => `- ${item}`).join('\n') : '- None specified');

const briefBlock = (brief: DesignBrief) => `## Design brief
Subject: ${brief.subject}
Audience: ${brief.audience}
Primary task: ${brief.primaryTask}
Density: ${brief.density}
Tone: ${brief.tone}
Primary preview: ${brief.viewport}
Motion: ${brief.motion}
Theme: ${brief.theme || 'Choose a subject-appropriate palette'}

Required content:
${list(brief.requiredContent)}

Required interactions:
${list(brief.requiredInteractions)}

Content and behavior to preserve:
${list(brief.preserve)}`;

const referenceBlock = (references: ReferenceManifestItem[]) => `## Reference manifest
${references.length
    ? references
        .map((reference) =>
          `${reference.name}: ${reference.role}${reference.placeholder ? ` (${reference.placeholder})` : ''}`,
        )
        .join('\n')
    : 'No references supplied.'}

Only references marked include or both may appear in the artifact. Style references guide visual decisions without being embedded.`;

export const createDesignBriefFromPrompt = (
  prompt: string,
  viewport: DesignViewport = 'laptop',
  theme?: string,
): DesignBrief => ({
  subject: prompt.trim(),
  audience: 'People using the requested interface',
  primaryTask: prompt.trim(),
  requiredContent: [],
  requiredInteractions: [],
  density: 'balanced',
  tone: 'appropriate to the subject and audience',
  viewport,
  motion: 'subtle',
  ...(theme ? { theme } : {}),
  preserve: [],
});

export const buildDirectionRequest = (input: {
  brief: DesignBrief;
  references: ReferenceManifestItem[];
}): StructuredPromptRequest => ({
  systemInstruction: FLASH_UI_SYSTEM_INSTRUCTION,
  responseSchema: DESIGN_DIRECTIONS_SCHEMA,
  prompt: `${briefBlock(input.brief)}

${referenceBlock(input.references)}

## Task
Return exactly three distinct design directions. They must differ in information hierarchy, layout concept, typographic voice, and signature interaction, not merely color. Each direction needs a justified palette of four to six named colors and practical typography, layout, and motion decisions. Review the set once and replace any direction that could fit an unrelated product.`,
});

export const buildArtifactRequest = (input: {
  brief: DesignBrief;
  direction: DesignDirection;
  references: ReferenceManifestItem[];
}): PromptRequest => ({
  systemInstruction: FLASH_UI_SYSTEM_INSTRUCTION,
  prompt: `${briefBlock(input.brief)}

${referenceBlock(input.references)}

## Approved direction
${JSON.stringify(input.direction, null, 2)}

## Output contract
Create one complete HTML document with lang, charset, viewport, title, semantic body content, embedded CSS, and only the JavaScript required for requested interactions.
It must work without horizontal clipping at 390, 768, 1280, and 1440 CSS pixels. Controls require accessible names and visible keyboard focus. Images require useful alt text. Motion must include a prefers-reduced-motion alternative.
Treat 390 CSS pixels as a hard content-width limit. Use border-box sizing, min-width: 0 on flexible children, max-width: 100% on media, wrapping grids, and overflow-wrap for long text. Never use a fixed-width child wider than its viewport. Tables, toolbars, navigation, forms, dashboards, and data visualizations must reflow instead of relying on page-level horizontal scrolling.
Do not use em dashes in visible copy. Use commas, periods, colons, or parentheses instead.
Use realistic subject-specific copy and preserve every required content item and interaction. Avoid network calls and form submission unless explicitly required. Use exact include/both placeholders as image src values and never embed style-only references.

Return raw HTML only.`,
});

export const buildVariationRequest = (input: {
  brief: DesignBrief;
  direction: DesignDirection;
  references: ReferenceManifestItem[];
  currentHtml: string;
  instruction: string;
  memory?: string[];
}): PromptRequest => ({
  systemInstruction: FLASH_UI_SYSTEM_INSTRUCTION,
  prompt: `${briefBlock(input.brief)}

${referenceBlock(input.references)}

## Current direction
${JSON.stringify(input.direction, null, 2)}

## Current complete artifact
${input.currentHtml}

## Project memory
${list(input.memory || [])}

## Task
Update the current artifact to: ${input.instruction}
Treat project memory as prior user decisions for this artifact. The newest instruction wins if it conflicts with an older memory entry.
Unless the instruction explicitly requests structural change, preserve content and functional behavior. Preserve the visual identity too. Keep the complete-document, responsive, accessibility, reference, and reduced-motion contracts. Return raw HTML only.`,
});

export const buildVisualEditRequest = (input: {
  selectedId: string;
  selectedOuterHtml: string;
  instruction: string;
}): StructuredPromptRequest => ({
  systemInstruction: FLASH_UI_SYSTEM_INSTRUCTION,
  responseSchema: VISUAL_EDIT_SCHEMA,
  prompt: `## Selected element
ID: ${input.selectedId}
HTML: ${input.selectedOuterHtml}

## Task
Apply only this instruction to the selected element: ${input.instruction}
Return one or more schema-valid operations scoped to ID ${input.selectedId}.`,
});
