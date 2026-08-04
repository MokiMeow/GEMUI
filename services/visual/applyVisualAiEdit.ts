import {
  deleteById,
  replaceOuterHtmlById,
  setTextById,
  setUserStyles,
} from '../../flashHtml';
import type { VisualEditOperation } from '../gemini/schemas';

const STYLE_LABELS: Record<string, string> = {
  color: 'text color',
  'background-color': 'background color',
  'font-size': 'font size',
  'font-weight': 'font weight',
  padding: 'padding',
  margin: 'margin',
  'border-radius': 'corner radius',
  border: 'border',
  opacity: 'opacity',
};

export interface VisualAiEditResult {
  html: string;
  changed: boolean;
  appliedCount: number;
  ignoredCount: number;
  deleted: boolean;
  summary: string;
}

const formatList = (items: string[]): string => {
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items.at(-1)}`;
};

export const applyVisualAiEdit = (input: {
  html: string;
  selectedId: string;
  ops: VisualEditOperation[];
}): VisualAiEditResult => {
  let html = input.html;
  let appliedCount = 0;
  let ignoredCount = 0;
  let deleted = false;
  const changes = new Set<string>();

  for (const op of input.ops) {
    if (op.id !== input.selectedId || deleted) {
      ignoredCount += 1;
      continue;
    }

    let next: string | null = null;
    const operationChanges: string[] = [];
    if (op.type === 'setText') {
      next = setTextById(html, op.id, op.text);
      operationChanges.push('text');
    } else if (op.type === 'setStyle') {
      next = setUserStyles(html, op.id, op.style);
      Object.keys(op.style).forEach((key) => operationChanges.push(STYLE_LABELS[key] || key));
    } else if (op.type === 'replaceOuterHTML') {
      next = replaceOuterHtmlById(html, op.id, op.outerHTML);
      operationChanges.push('element structure');
    } else if (op.type === 'delete') {
      next = deleteById(html, op.id);
      operationChanges.push('selected element');
    }

    if (!next || next === html) {
      ignoredCount += 1;
      continue;
    }

    html = next;
    operationChanges.forEach((change) => changes.add(change));
    if (op.type === 'delete') deleted = true;
    appliedCount += 1;
  }

  if (appliedCount === 0) {
    return {
      html: input.html,
      changed: false,
      appliedCount,
      ignoredCount,
      deleted: false,
      summary: 'The model did not return a usable change for the selected element. Try a more specific instruction.',
    };
  }

  const changedItems = Array.from(changes);
  return {
    html,
    changed: true,
    appliedCount,
    ignoredCount,
    deleted,
    summary: deleted ? 'Deleted the selected element.' : `Changed ${formatList(changedItems)}.`,
  };
};
