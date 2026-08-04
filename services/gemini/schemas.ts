export type ReferenceRole = 'include' | 'style' | 'both';

export interface ReferenceManifestItem {
  name: string;
  role: ReferenceRole;
  placeholder?: string;
}

export interface DesignDirection {
  name: string;
  rationale: string;
  signature: string;
  colors: Array<{ name: string; value: string }>;
  typography: {
    display: string;
    body: string;
    utility?: string;
  };
  layout: string;
  motion: string;
}

export const FALLBACK_DESIGN_DIRECTIONS: readonly DesignDirection[] = Object.freeze([
  {
    name: 'Editorial narrative',
    rationale: 'Organizes the requested content as a clear story with a strong reading sequence.',
    signature: 'A contextual chapter marker that reinforces the current section.',
    colors: [
      { name: 'Canvas', value: '#f7f5f0' },
      { name: 'Ink', value: '#1d1d1f' },
      { name: 'Accent', value: '#315c8c' },
      { name: 'Rule', value: '#c9c5bc' },
    ],
    typography: { display: 'Subject-appropriate display face', body: 'Highly readable sans-serif' },
    layout: 'A narrative flow with clear sections, supporting context, and one primary action.',
    motion: 'Subtle progress and state feedback only.',
  },
  {
    name: 'Task-focused workspace',
    rationale: 'Keeps the main task, its controls, and current state visible for efficient repeat use.',
    signature: 'An adaptive command area tied directly to the live work surface.',
    colors: [
      { name: 'Surface', value: '#f4f6f8' },
      { name: 'Text', value: '#18212b' },
      { name: 'Action', value: '#1769aa' },
      { name: 'Border', value: '#cad2dc' },
    ],
    typography: { display: 'Clear interface sans-serif', body: 'Clear interface sans-serif' },
    layout: 'Persistent task controls beside an adaptive content workspace.',
    motion: 'Functional state transitions with reduced-motion support.',
  },
  {
    name: 'Visual showcase',
    rationale: 'Lets the most important visual content lead while preserving direct navigation and action.',
    signature: 'A responsive focal stage with controls that adapt to its content.',
    colors: [
      { name: 'Backdrop', value: '#111827' },
      { name: 'Light', value: '#f9fafb' },
      { name: 'Accent', value: '#6d5bd0' },
      { name: 'Muted', value: '#9ca3af' },
    ],
    typography: { display: 'Confident display sans-serif', body: 'Neutral sans-serif' },
    layout: 'A strong focal region followed by evidence, context, and a primary action.',
    motion: 'A restrained focal transition with a no-motion alternative.',
  },
]);

export type VisualEditOperation =
  | { type: 'setText'; id: string; text: string }
  | { type: 'setStyle'; id: string; style: Record<string, string> }
  | { type: 'replaceOuterHTML'; id: string; outerHTML: string }
  | { type: 'delete'; id: string };

export interface VisualEditResponse {
  ops: VisualEditOperation[];
}

const DIRECTION_FIELDS = ['name', 'rationale', 'signature', 'colors', 'typography', 'layout', 'motion'];
const ALLOWED_STYLE_KEYS = new Set([
  'color',
  'background-color',
  'font-size',
  'font-weight',
  'padding',
  'margin',
  'border-radius',
  'border',
  'opacity',
]);
const STYLE_KEY_ALIASES: Record<string, string> = {
  backgroundColor: 'background-color',
  fontSize: 'font-size',
  fontWeight: 'font-weight',
  borderRadius: 'border-radius',
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const boundedString = (value: unknown, field: string, max: number): string => {
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    throw new Error(`Invalid ${field}`);
  }
  return value.trim();
};

export const parseDesignDirections = (value: unknown): DesignDirection[] => {
  if (!Array.isArray(value) || value.length !== 3) {
    throw new Error('Expected exactly three design directions');
  }

  return value.map((entry, index) => {
    if (!isRecord(entry) || !DIRECTION_FIELDS.every((field) => field in entry)) {
      throw new Error(`Invalid design direction ${index + 1}`);
    }
    if (!Array.isArray(entry.colors) || entry.colors.length < 4 || entry.colors.length > 6) {
      throw new Error('Each design direction requires four to six colors');
    }
    const colors = entry.colors.map((color, colorIndex) => {
      if (!isRecord(color)) throw new Error(`Invalid color ${colorIndex + 1}`);
      return {
        name: boundedString(color.name, 'color name', 40),
        value: boundedString(color.value, 'color value', 40),
      };
    });
    if (!isRecord(entry.typography)) throw new Error('Invalid typography');
    const utility = entry.typography.utility;
    return {
      name: boundedString(entry.name, 'direction name', 80),
      rationale: boundedString(entry.rationale, 'direction rationale', 500),
      signature: boundedString(entry.signature, 'direction signature', 300),
      colors,
      typography: {
        display: boundedString(entry.typography.display, 'display typography', 100),
        body: boundedString(entry.typography.body, 'body typography', 100),
        ...(typeof utility === 'string' && utility.trim()
          ? { utility: boundedString(utility, 'utility typography', 100) }
          : {}),
      },
      layout: boundedString(entry.layout, 'direction layout', 500),
      motion: boundedString(entry.motion, 'direction motion', 300),
    };
  });
};

const visualOperationsFrom = (value: unknown, depth = 0): unknown[] | null => {
  if (Array.isArray(value)) return value;
  if (!isRecord(value)) return null;

  if (Array.isArray(value.ops)) return value.ops;
  if (isRecord(value.ops)) return [value.ops];
  if (Array.isArray(value.operations)) return value.operations;
  if (isRecord(value.operations)) return [value.operations];
  if (isRecord(value.operation)) return [value.operation];
  if (typeof value.type === 'string' && typeof value.id === 'string') return [value];

  if (depth < 2) {
    for (const key of ['result', 'response', 'data', 'edit']) {
      const nested = visualOperationsFrom(value[key], depth + 1);
      if (nested) return nested;
    }
  }
  return null;
};

export const parseVisualEdit = (value: unknown): VisualEditResponse => {
  const rawOperations = visualOperationsFrom(value);
  if (!rawOperations || rawOperations.length === 0 || rawOperations.length > 20) {
    throw new Error('The selected model returned JSON without usable edit operations. Retry this change or use the main prompt for a full-design edit.');
  }

  const ops = rawOperations.map((raw): VisualEditOperation => {
    if (!isRecord(raw)) throw new Error('Invalid visual edit operation');
    const type = raw.type;
    const id = boundedString(raw.id, 'operation id', 200);

    if (type === 'setText') {
      return { type, id, text: boundedString(raw.text, 'operation text', 4_000) };
    }
    if (type === 'replaceOuterHTML') {
      return {
        type,
        id,
        outerHTML: boundedString(raw.outerHTML, 'operation HTML', 50_000),
      };
    }
    if (type === 'delete') return { type, id };
    if (type === 'setStyle' && isRecord(raw.style)) {
      const style: Record<string, string> = {};
      for (const [key, styleValue] of Object.entries(raw.style)) {
        const normalizedKey = STYLE_KEY_ALIASES[key] || key;
        if (!ALLOWED_STYLE_KEYS.has(normalizedKey) || typeof styleValue !== 'string' || styleValue.length > 200) {
          throw new Error('Invalid visual edit operation');
        }
        style[normalizedKey] = styleValue;
      }
      if (Object.keys(style).length === 0) throw new Error('Invalid visual edit operation');
      return { type, id, style };
    }
    throw new Error('Invalid visual edit operation');
  });

  return { ops };
};

const stringSchema = { type: 'STRING' } as const;

export const DESIGN_DIRECTIONS_SCHEMA = {
  type: 'ARRAY',
  minItems: 3,
  maxItems: 3,
  items: {
    type: 'OBJECT',
    required: DIRECTION_FIELDS,
    properties: {
      name: stringSchema,
      rationale: stringSchema,
      signature: stringSchema,
      colors: {
        type: 'ARRAY',
        minItems: 4,
        maxItems: 6,
        items: {
          type: 'OBJECT',
          required: ['name', 'value'],
          properties: { name: stringSchema, value: stringSchema },
        },
      },
      typography: {
        type: 'OBJECT',
        required: ['display', 'body'],
        properties: { display: stringSchema, body: stringSchema, utility: stringSchema },
      },
      layout: stringSchema,
      motion: stringSchema,
    },
  },
} as const;

export const VISUAL_EDIT_SCHEMA = {
  type: 'OBJECT',
  required: ['ops'],
  properties: {
    ops: {
      type: 'ARRAY',
      minItems: 1,
      maxItems: 20,
      items: {
        type: 'OBJECT',
        required: ['type', 'id'],
        properties: {
          type: { type: 'STRING', enum: ['setText', 'setStyle', 'replaceOuterHTML', 'delete'] },
          id: stringSchema,
          text: stringSchema,
          outerHTML: stringSchema,
          style: { type: 'OBJECT', additionalProperties: { type: 'STRING' } },
        },
      },
    },
  },
} as const;
