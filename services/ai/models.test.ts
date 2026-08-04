import { describe, expect, it } from 'vitest';
import {
    DEFAULT_TEXT_MODEL_ID,
    MODEL_CATALOG_UPDATED_AT,
    TEXT_MODELS,
    getTextModel,
    recommendedModels,
} from './models';

describe('text model catalog', () => {
    it('defaults to the stable Gemini balance model', () => {
        expect(DEFAULT_TEXT_MODEL_ID).toBe('gemini-3.6-flash');
        expect(getTextModel(DEFAULT_TEXT_MODEL_ID)).toMatchObject({
            provider: 'google',
            intent: 'balanced',
            inputUsdPerMillion: 1.5,
            outputUsdPerMillion: 7.5,
        });
    });

    it('contains the current curated provider models and prices', () => {
        expect(MODEL_CATALOG_UPDATED_AT).toBe('2026-08-04');
        expect(TEXT_MODELS.map((model) => model.id)).toEqual(expect.arrayContaining([
            'gemini-3.5-flash-lite',
            'gemini-3.1-pro-preview',
            'gpt-5.6-sol',
            'gpt-5.6-terra',
            'gpt-5.6-luna',
            'claude-opus-5',
            'claude-sonnet-5',
            'claude-haiku-4-5-20251001',
            'deepseek-v4-flash',
            'deepseek-v4-pro',
            'kimi-k2.7-code-highspeed',
            'kimi-k3',
        ]));
        expect(getTextModel('gemini-3.5-flash-lite')).toMatchObject({
            inputUsdPerMillion: 0.3,
            outputUsdPerMillion: 2.5,
        });
        expect(getTextModel('deepseek-v4-flash')).toMatchObject({
            cachedInputUsdPerMillion: 0.0028,
            inputUsdPerMillion: 0.14,
            outputUsdPerMillion: 0.28,
        });
        expect(getTextModel('kimi-k3')).toMatchObject({
            cachedInputUsdPerMillion: 0.3,
            inputUsdPerMillion: 3,
            outputUsdPerMillion: 15,
        });
        expect(getTextModel('gpt-5.6-luna')).toMatchObject({
            cachedInputUsdPerMillion: 0.02,
            inputUsdPerMillion: 0.2,
            outputUsdPerMillion: 1.2,
        });
        expect(getTextModel('gpt-5.6-terra')).toMatchObject({
            cachedInputUsdPerMillion: 0.2,
            inputUsdPerMillion: 2,
            outputUsdPerMillion: 12,
        });
        expect(getTextModel('gpt-5.6-sol')).toMatchObject({
            cachedInputUsdPerMillion: 0.5,
            inputUsdPerMillion: 5,
            outputUsdPerMillion: 30,
        });
    });

    it('offers one non-overwhelming recommendation for each intent', () => {
        expect(recommendedModels.map((model) => model.intent)).toEqual(['fast', 'balanced', 'quality']);
        expect(new Set(recommendedModels.map((model) => model.id)).size).toBe(3);
    });
});
