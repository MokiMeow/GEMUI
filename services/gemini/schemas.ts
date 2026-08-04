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

export const parseVisualEdit = (value: unknown): VisualEditResponse => {
  if (!isRecord(value) || !Array.isArray(value.ops) || value.ops.length === 0 || value.ops.length > 20) {
    throw new Error('Invalid visual edit response');
  }

  const ops = value.ops.map((raw): VisualEditOperation => {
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
        if (!ALLOWED_STYLE_KEYS.has(key) || typeof styleValue !== 'string' || styleValue.length > 200) {
          throw new Error('Invalid visual edit operation');
        }
        style[key] = styleValue;
      }
      if (Object.keys(style).length === 0) throw new Error('Invalid visual edit operation');
      return { type, id, style };
    }
    throw new Error('Invalid visual edit operation');
  });

  return { ops };
};

const stringSchema = { type: 'string' } as const;

export const DESIGN_DIRECTIONS_SCHEMA = {
  type: 'array',
  minItems: 3,
  maxItems: 3,
  items: {
    type: 'object',
    required: DIRECTION_FIELDS,
    properties: {
      name: stringSchema,
      rationale: stringSchema,
      signature: stringSchema,
      colors: {
        type: 'array',
        minItems: 4,
        maxItems: 6,
        items: {
          type: 'object',
          required: ['name', 'value'],
          properties: { name: stringSchema, value: stringSchema },
        },
      },
      typography: {
        type: 'object',
        required: ['display', 'body'],
        properties: { display: stringSchema, body: stringSchema, utility: stringSchema },
      },
      layout: stringSchema,
      motion: stringSchema,
    },
  },
} as const;

export const VISUAL_EDIT_SCHEMA = {
  type: 'object',
  required: ['ops'],
  properties: {
    ops: {
      type: 'array',
      minItems: 1,
      maxItems: 20,
      items: {
        type: 'object',
        required: ['type', 'id'],
        properties: {
          type: { type: 'string', enum: ['setText', 'setStyle', 'replaceOuterHTML', 'delete'] },
          id: stringSchema,
          text: stringSchema,
          outerHTML: stringSchema,
          style: { type: 'object', additionalProperties: { type: 'string' } },
        },
      },
    },
  },
} as const;

