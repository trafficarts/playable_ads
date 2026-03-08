import type { Config, EmbeddedAssets } from './config';

declare global {
  interface Window {
    __PLAYABLE_CONFIG__: Config;
    __PLAYABLE_EMBEDDED_ASSETS__: EmbeddedAssets;
  }
}

export {};
