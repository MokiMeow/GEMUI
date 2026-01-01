/**
 * Utils barrel export
 */

export * from './colorUtils';
export * from './download';
export * from './convert';

/**
 * Generate a unique ID
 */
export const generateId = () => Date.now().toString(36) + Math.random().toString(36).substring(2);
