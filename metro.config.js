// Learn more https://docs.expo.dev/guides/customizing-metro
const fs = require('fs');
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// @anthropic-ai/sdk's ESM build has an internal import cycle that Metro's ESM->CJS
// transform evaluates eagerly ("Cannot access ... before initialization").
// Its CommonJS build reads the same values lazily, so resolve the package root to that.
const anthropicCjsEntry = require.resolve('@anthropic-ai/sdk');
const upstreamResolve = config.resolver.resolveRequest;

// Personal one-time imports live in the git-ignored src/lib/seed.local.ts. Use it when it exists,
// but never in the public edition (EXPO_PUBLIC_EDITION=public), so that data can't be published.
const localSeed = path.join(__dirname, 'src/lib/seed.local.ts');
const useLocalSeed = process.env.EXPO_PUBLIC_EDITION !== 'public' && fs.existsSync(localSeed);

config.resolver.resolveRequest;

// Public edition (EXPO_PUBLIC_EDITION=public): swap the owner's personal imports for an empty
// file so none of that data is bundled into the shareable app.
const isPublic = process.env.EXPO_PUBLIC_EDITION === 'public';
const publicSeed = path.join(__dirname, 'src/lib/seed.public.ts');

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === '@anthropic-ai/sdk') {
    return { type: 'sourceFile', filePath: anthropicCjsEntry };
  }
  if (useLocalSeed && moduleName === './seed' && context.originModulePath.includes(`${path.sep}src${path.sep}lib${path.sep}`)) {
    return { type: 'sourceFile', filePath: localSeed };
  }
  return (upstreamResolve ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
