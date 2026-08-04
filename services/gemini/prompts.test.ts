import { describe, expect, it } from 'vitest';
import {
  buildArtifactRequest,
  buildDirectionRequest,
  buildVariationRequest,
  buildVisualEditRequest,
  type DesignBrief,
} from './prompts';
import type { DesignDirection, ReferenceManifestItem } from './schemas';

const brief: DesignBrief = {
  subject: 'A route planner for weekend hikers',
  audience: 'People choosing a safe trail for this weekend',
  primaryTask: 'Compare routes and choose one confidently',
  requiredContent: ['route name', 'distance', 'difficulty', 'weather'],
  requiredInteractions: ['filter routes', 'open route details'],
  density: 'balanced',
  tone: 'calm and outdoorsy',
  viewport: 'laptop',
  motion: 'subtle',
  preserve: ['route facts'],
};

const direction: DesignDirection = {
  name: 'Field Notes',
  rationale: 'Connects observations to route decisions.',
  signature: 'A route ribbon that shows progress.',
  colors: [
    { name: 'Pine', value: '#173F35' },
    { name: 'Fog', value: '#EDF2EC' },
    { name: 'Clay', value: '#B35C3D' },
    { name: 'Ink', value: '#17201C' },
  ],
  typography: { display: 'Fraunces', body: 'Source Sans 3' },
  layout: 'A route-led single column.',
  motion: 'One progress transition.',
};

const references: ReferenceManifestItem[] = [
  { name: 'trail-logo.png', role: 'include', placeholder: '__GEMUI_IMAGE_1__' },
  { name: 'map-style.jpg', role: 'style' },
];

describe('GEMUI prompt pipeline', () => {
  it('plans from a structured brief and explicit reference roles', () => {
    const request = buildDirectionRequest({ brief, references });
    expect(request.systemInstruction).toContain('accessibility');
    expect(request.prompt).toContain(brief.subject);
    expect(request.prompt).toContain(brief.audience);
    expect(request.prompt).toContain(brief.primaryTask);
    expect(request.prompt).toContain('trail-logo.png: include');
    expect(request.prompt).toContain('map-style.jpg: style');
    expect(request.responseSchema).toBeDefined();
  });

  it('generates a responsive complete document without hard-coded trend bias', () => {
    const request = buildArtifactRequest({ brief, direction, references });
    expect(request.prompt).toContain('390');
    expect(request.prompt).toContain('1440');
    expect(request.prompt).toContain('__GEMUI_IMAGE_1__');
    expect(request.prompt).toContain('complete HTML document');
    expect(request.prompt).toContain('prefers-reduced-motion');
    expect(request.prompt).not.toMatch(/risograph|glassmorphism|neon|monospace for data/i);
  });

  it('gives variations the current artifact and preservation contract', () => {
    const html = '<!doctype html><html><body><button>Choose trail</button></body></html>';
    const request = buildVariationRequest({
      brief,
      direction,
      references,
      currentHtml: html,
      instruction: 'Make the route comparison more compact',
      memory: ['Keep the field-note typography', 'Retain the route ribbon'],
    });
    expect(request.prompt).toContain(html);
    expect(request.prompt).toContain('preserve content and functional behavior');
    expect(request.prompt).toContain('Make the route comparison more compact');
    expect(request.prompt).toContain('Keep the field-note typography');
    expect(request.prompt).toContain('Retain the route ribbon');
    expect(request.prompt).toContain('Project memory');
  });

  it('gives selected-element edits enough visual and project context to make an effective patch', () => {
    const currentHtml = '<!doctype html><html><body><section data-flashui-id="hero"><h1 data-flashui-id="title">A very loud title</h1><p>Supporting copy</p></section></body></html>';
    const input = {
      selectedId: 'title',
      selectedOuterHtml: '<h1 data-flashui-id="title">A very loud title</h1>',
      selectedComputedStyles: {
        color: 'rgb(255, 255, 255)',
        fontSize: '53.76px',
        margin: '0px 0px 24px',
      },
      currentHtml,
      projectPrompt: 'Create a calm personal finance dashboard',
      direction,
      memory: ['Keep the muted purple palette'],
      instruction: 'Make this heading quieter and more compact',
    };

    const request = buildVisualEditRequest(input);

    expect(request.prompt).toContain('fontSize');
    expect(request.prompt).toContain('53.76px');
    expect(request.prompt).toContain(currentHtml);
    expect(request.prompt).toContain('Create a calm personal finance dashboard');
    expect(request.prompt).toContain('Field Notes');
    expect(request.prompt).toContain('Keep the muted purple palette');
    expect(request.prompt).toContain('Keep every operation scoped to the exact selected ID: title');
  });
});

