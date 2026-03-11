import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { computeLayout } from '../src/layout';

describe('computeLayout', () => {
  const sizes = {
    character: { w: 300, h: 300 },
    hand: { w: 397, h: 396 }
  };

  it('matches the portrait reference proportions', () => {
    const result = computeLayout(1080, 1920, CONFIG, sizes);

    expect(result.scene.width).toBeCloseTo(1080);
    expect(result.scene.height).toBeCloseTo(1920);
    expect(result.hud.height).toBeCloseTo(result.scene.height * CONFIG.layout.hudHeightFrac);
    expect(result.footer.height).toBeCloseTo(result.scene.height * CONFIG.layout.footerHeightFrac);
    expect(result.grass.width).toBeCloseTo(result.scene.width * CONFIG.layout.grassWidthFrac);
    expect(result.sidewalk.width).toBeCloseTo(result.scene.width * CONFIG.layout.sidewalkWidthFrac);
    expect(result.road.x).toBeCloseTo(result.sidewalk.x + result.sidewalk.width);
    expect(result.road.width).toBeCloseTo(
      result.scene.width - result.grass.width - result.sidewalk.width,
      4
    );
    expect(result.character.x).toBeLessThan(result.road.x);
    expect(result.character.y).toBeGreaterThan(result.playfield.y);
    expect(result.goButton.x).toBeGreaterThan(result.cancelButton.x);
    expect(result.hand.x).toBeGreaterThan(result.goButton.x + result.goButton.width * 0.5);
    expect(result.hand.y).toBeGreaterThan(result.goButton.y + result.goButton.height * 0.5);
    expect(result.laneCenters).toHaveLength(CONFIG.layout.laneCount);
    expect(result.manholes).toHaveLength(CONFIG.layout.laneCount);
  });

  it('keeps the scene centered and CTA visible in landscape', () => {
    const result = computeLayout(1920, 1080, CONFIG, sizes);
    const sceneAspect = CONFIG.layout.sceneAspectW / CONFIG.layout.sceneAspectH;

    expect(result.scene.width / result.scene.height).toBeCloseTo(sceneAspect, 4);
    expect(result.scene.height).toBeCloseTo(1080);
    expect(result.scene.x).toBeCloseTo((1920 - result.scene.width) / 2);
    expect(result.footer.y + result.footer.height).toBeCloseTo(result.scene.y + result.scene.height);
    expect(result.cancelButton.x).toBeGreaterThanOrEqual(result.scene.x);
    expect(result.goButton.x + result.goButton.width).toBeLessThanOrEqual(
      result.scene.x + result.scene.width
    );
    for (const laneCenter of result.laneCenters) {
      expect(laneCenter).toBeGreaterThan(result.road.x);
      expect(laneCenter).toBeLessThan(result.road.x + result.road.width);
    }
  });

  it('scales character and hand from asset dimensions', () => {
    const resized = computeLayout(600, 1066, CONFIG, {
      character: { w: 1024, h: 768 },
      hand: { w: 1024, h: 1024 }
    });

    const expectedCharacterScale = Math.min(
      (resized.scene.width * CONFIG.layout.characterWidthFrac) / 1024,
      (resized.playfield.height * CONFIG.layout.characterMaxHeightFrac) / 768
    );
    const expectedHandScale = (resized.scene.width * CONFIG.layout.handWidthFrac) / 1024;

    expect(resized.character.scale).toBeCloseTo(expectedCharacterScale, 4);
    expect(resized.hand.scale).toBeCloseTo(expectedHandScale, 4);
    expect(resized.hand.width).toBeCloseTo(1024 * resized.hand.scale, 4);
    expect(resized.hand.height).toBeCloseTo(1024 * resized.hand.scale, 4);
  });
});
