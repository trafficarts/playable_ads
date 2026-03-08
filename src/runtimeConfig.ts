import type { Config, EmbeddedAssets } from './config';
import { buildConfig } from './config';
import { EMBEDDED_ASSETS } from './embeddedAssets';

export function getRuntimeEmbeddedAssets(): EmbeddedAssets {
  if (import.meta.env.PROD) {
    return window.__PLAYABLE_EMBEDDED_ASSETS__;
  }

  return EMBEDDED_ASSETS;
}

export function getRuntimeConfig(): Config {
  if (import.meta.env.PROD) {
    return window.__PLAYABLE_CONFIG__;
  }

  return buildConfig(EMBEDDED_ASSETS);
}
