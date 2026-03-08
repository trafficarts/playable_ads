import { describe, it, expect } from 'vitest';
import { computeLayout } from '../src/layout';
import { CONFIG } from '../src/config';

describe('computeLayout', () => {
  const sizes = {
    logo: { w: 512, h: 256 },
    character: { w: 512, h: 768 },
    buttonBg: { w: 600, h: 200 }
  };

  it('keeps elements on-screen in portrait', () => {
    const w = 1080;
    const h = 1920;
    const r = computeLayout(w, h, CONFIG, sizes);
    const sceneAspect = CONFIG.layout.sceneAspectW / CONFIG.layout.sceneAspectH;
    const logoHeight = sizes.logo.h * r.logo.scale;
    const logoWidth = sizes.logo.w * r.logo.scale;
    const characterHeight = sizes.character.h * r.character.scale;
    const characterWidth = sizes.character.w * r.character.scale;

    expect(r.scene.width / r.scene.height).toBeCloseTo(sceneAspect, 4);
    expect(r.scene.width).toBeCloseTo(w);
    expect(r.scene.height).toBeCloseTo(h);
    expect(r.logo.x).toBeCloseTo(r.scene.x + r.scene.width / 2);
    expect(r.character.x).toBeCloseTo(r.scene.x + r.scene.width / 2);
    expect(r.cta.x).toBeCloseTo(r.scene.x + r.scene.width / 2);
    expect(logoWidth).toBeLessThanOrEqual(r.scene.width);
    expect(logoHeight).toBeLessThanOrEqual(r.scene.height * CONFIG.layout.topBandFrac);
    expect(r.logo.y).toBeCloseTo(r.scene.y + (r.scene.height * CONFIG.layout.topBandFrac) / 2);
    expect(characterHeight).toBeCloseTo(r.scene.height * CONFIG.layout.characterFitHeightFrac, 3);
    expect(characterWidth).toBeLessThanOrEqual(r.scene.width * CONFIG.layout.characterFitWidthFrac + 0.001);
    expect(r.character.y).toBeCloseTo(r.scene.y + r.scene.height * 0.6);
    expect(r.cta.width).toBeCloseTo(r.scene.width * CONFIG.layout.ctaW);
    expect(r.cta.y + r.cta.height / 2).toBeCloseTo(r.scene.y + r.scene.height - CONFIG.layout.margin);
  });

  it('keeps elements on-screen in landscape', () => {
    const w = 1920;
    const h = 1080;
    const r = computeLayout(w, h, CONFIG, sizes);
    const sceneAspect = CONFIG.layout.sceneAspectW / CONFIG.layout.sceneAspectH;
    const logoHeight = sizes.logo.h * r.logo.scale;
    const logoWidth = sizes.logo.w * r.logo.scale;
    const characterHeight = sizes.character.h * r.character.scale;
    const characterWidth = sizes.character.w * r.character.scale;

    expect(r.scene.width / r.scene.height).toBeCloseTo(sceneAspect, 4);
    expect(r.scene.height).toBeCloseTo(h);
    expect(r.scene.width).toBeCloseTo(h * sceneAspect);
    expect(r.scene.x).toBeCloseTo((w - r.scene.width) / 2);
    expect(r.logo.x).toBeCloseTo(r.scene.x + r.scene.width / 2);
    expect(r.character.x).toBeCloseTo(r.scene.x + r.scene.width / 2);
    expect(r.cta.x).toBeCloseTo(r.scene.x + r.scene.width / 2);
    expect(logoWidth).toBeLessThanOrEqual(r.scene.width);
    expect(logoHeight).toBeLessThanOrEqual(r.scene.height * CONFIG.layout.topBandFrac);
    expect(r.logo.y).toBeCloseTo(r.scene.y + (r.scene.height * CONFIG.layout.topBandFrac) / 2);
    expect(characterHeight).toBeCloseTo(r.scene.height * CONFIG.layout.characterFitHeightFrac, 3);
    expect(characterWidth).toBeLessThanOrEqual(r.scene.width * CONFIG.layout.characterFitWidthFrac + 0.001);
    expect(r.character.y).toBeCloseTo(r.scene.y + r.scene.height * 0.6);
    expect(r.cta.width).toBeCloseTo(r.scene.width * CONFIG.layout.ctaW);
    expect(r.cta.y + r.cta.height / 2).toBeCloseTo(r.scene.y + r.scene.height - CONFIG.layout.margin);
  });

  it('handles replacement assets with contain-based fitting', () => {
    const sizes = {
      logo: { w: 1536, h: 1024 },
      character: { w: 1024, h: 1536 },
      buttonBg: { w: 1536, h: 1024 }
    };

    const portrait = computeLayout(600, 1066, CONFIG, sizes);
    const landscape = computeLayout(2048, 1146, CONFIG, sizes);

    expect(portrait.scene.width / portrait.scene.height).toBeCloseTo(
      CONFIG.layout.sceneAspectW / CONFIG.layout.sceneAspectH,
      4
    );
    expect(portrait.logo.scale).toBeCloseTo(
      Math.min(
        portrait.scene.width / sizes.logo.w,
        (portrait.scene.height * CONFIG.layout.topBandFrac) / sizes.logo.h
      ),
      4
    );
    expect(portrait.character.scale).toBeCloseTo(
      Math.min(
        (portrait.scene.height * CONFIG.layout.characterFitHeightFrac) / sizes.character.h,
        (portrait.scene.width * CONFIG.layout.characterFitWidthFrac) / sizes.character.w
      ),
      4
    );
    expect(portrait.cta.width).toBeCloseTo(portrait.scene.width * CONFIG.layout.ctaW);

    expect(landscape.scene.width / landscape.scene.height).toBeCloseTo(
      CONFIG.layout.sceneAspectW / CONFIG.layout.sceneAspectH,
      4
    );
    expect(landscape.logo.scale).toBeCloseTo(
      Math.min(
        landscape.scene.width / sizes.logo.w,
        (landscape.scene.height * CONFIG.layout.topBandFrac) / sizes.logo.h
      ),
      4
    );
    expect(landscape.character.scale).toBeCloseTo(
      Math.min(
        (landscape.scene.height * CONFIG.layout.characterFitHeightFrac) / sizes.character.h,
        (landscape.scene.width * CONFIG.layout.characterFitWidthFrac) / sizes.character.w
      ),
      4
    );
    expect(landscape.cta.width).toBeCloseTo(landscape.scene.width * CONFIG.layout.ctaW);
  });
});
