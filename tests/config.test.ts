import { describe, expect, it } from 'vitest';
import { buildConfig, CONFIG_BASE, SPRITE_ASSET_KEYS } from '../src/config';

describe('buildConfig', () => {
  it('hydrates sprite URLs from the embedded asset map', () => {
    const assets = {
      logo: 'logo-data',
      character: 'character-data',
      button: 'button-data'
    };

    const config = buildConfig(assets);

    expect(config.sprites.logo).toBe(assets[SPRITE_ASSET_KEYS.logo]);
    expect(config.sprites.character).toBe(assets[SPRITE_ASSET_KEYS.character]);
    expect(config.sprites.buttonBg).toBe(assets[SPRITE_ASSET_KEYS.buttonBg]);
  });

  it('keeps the rest of the config unchanged', () => {
    const config = buildConfig({
      logo: 'logo-data',
      character: 'character-data',
      button: 'button-data'
    });

    expect(config.ctaText).toBe(CONFIG_BASE.ctaText);
    expect(config.layout).toEqual(CONFIG_BASE.layout);
    expect(config.motion).toEqual(CONFIG_BASE.motion);
  });
});
