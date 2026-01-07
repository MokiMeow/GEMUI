/**
 * Constants barrel export
 */

export * from './themes';
export * from './styleChips';

// Re-export from root constants
export { INITIAL_PLACEHOLDERS } from '../constants';

// Storage keys
export const STORAGE_KEY = 'flash-ui:sessions:v1';
export const API_KEY_STORAGE_KEY = 'flash-ui:api-key';
export const API_KEY_REMEMBER_KEY = 'flash-ui:api-key-remember';
export const PRIVACY_CONSENT_KEY = 'flash-ui:privacy-consent';

// Limits
export const MAX_SAVED_SESSIONS = 20;
export const MAX_SAVED_CHARS_PER_ARTIFACT = 150_000;
