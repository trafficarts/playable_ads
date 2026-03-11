import { describe, expect, it } from 'vitest';
import { ASSET_KEYS, buildConfig, CONFIG_BASE } from '../src/config';

describe('buildConfig', () => {
  it('hydrates runtime assets from the embedded asset map', () => {
    const assets = {
      laneStart: 'lane-start-data',
      character: 'character-data',
      lane: 'lane-data',
      car1: 'car1-data',
      car2: 'car2-data',
      manholeCover: 'manhole-data',
      hand: 'hand-data',
      font: 'font-data'
    };

    const config = buildConfig(assets);

    expect(config.assets.laneStart).toBe(assets[ASSET_KEYS.laneStart]);
    expect(config.assets.character).toBe(assets[ASSET_KEYS.character]);
    expect(config.assets.lane).toBe(assets[ASSET_KEYS.lane]);
    expect(config.assets.car1).toBe(assets[ASSET_KEYS.car1]);
    expect(config.assets.car2).toBe(assets[ASSET_KEYS.car2]);
    expect(config.assets.manholeCover).toBe(assets[ASSET_KEYS.manholeCover]);
    expect(config.assets.hand).toBe(assets[ASSET_KEYS.hand]);
    expect(config.assets.font).toBe(assets[ASSET_KEYS.font]);
  });

  it('keeps the rest of the config unchanged', () => {
    const config = buildConfig({
      laneStart: 'lane-start-data',
      character: 'character-data',
      lane: 'lane-data',
      car1: 'car1-data',
      car2: 'car2-data',
      manholeCover: 'manhole-data',
      hand: 'hand-data',
      font: 'font-data'
    });

    expect(config.layout).toEqual(CONFIG_BASE.layout);
    expect(config.motion).toEqual(CONFIG_BASE.motion);
    expect(config.traffic).toEqual(CONFIG_BASE.traffic);
    expect(config.hud).toEqual(CONFIG_BASE.hud);
  });
});
