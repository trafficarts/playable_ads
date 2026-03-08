import type { Config } from './config';

export function getRuntimeConfig(): Config {
  return window.__PLAYABLE_CONFIG__;
}
