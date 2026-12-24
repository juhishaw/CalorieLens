/**
 * Public edition (the shareable web app): no personal imports, no photo analysis (it needs an
 * API key), neutral defaults. Build it with EXPO_PUBLIC_EDITION=public.
 */
export const IS_PUBLIC = process.env.EXPO_PUBLIC_EDITION === 'public';
