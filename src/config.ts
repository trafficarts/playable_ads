import { EMBEDDED_ASSETS } from './embeddedAssets';

export const SPRITE_ASSET_KEYS = {
  logo: 'logo',
  character: 'character',
  buttonBg: 'button'
} as const;

export const CONFIG_BASE = {
  // --- Text ---
  ctaText: 'INSTALL NOW',

  // --- Background ---
  sky: {
    topColor: 0x8ed0ff,
    midColor: 0xcfe8ff,
    bottomColor: 0xf6fbff,
    sunColor: 'rgba(255,255,255,0.30)'
  },

  clouds: {
    tint: 0xffffff,
    layer1: { speed: 5.5, alpha: 0.46, scale: 0.66, yWaveAmp: 8, yWaveSpeed: 0.34 },
    layer2: { speed: 8.4, alpha: 0.32, scale: 0.5, yWaveAmp: 10, yWaveSpeed: 0.42 }
  },

  ctaGlow: {
    outerGradient: [
      { stop: 0, color: 'rgba(150, 224, 255, 0.30)' },
      { stop: 0.38, color: 'rgba(99, 177, 255, 0.26)' },
      { stop: 0.74, color: 'rgba(74, 132, 255, 0.14)' },
      { stop: 1, color: 'rgba(74, 132, 255, 0)' }
    ],
    outerStroke: {
      color: 'rgba(116, 210, 255, 0.68)',
      shadowColor: 'rgba(70, 165, 255, 0.98)',
      shadowBlur: 64,
      lineWidth: 28
    },
    innerStroke: {
      color: 'rgba(255, 242, 181, 0.92)',
      shadowColor: 'rgba(255, 232, 138, 0.98)',
      shadowBlur: 38,
      lineWidth: 18
    },
    edgeShine: [
      { stop: 0, color: 'rgba(255,255,255,0.24)' },
      { stop: 0.4, color: 'rgba(160,220,255,0.10)' },
      { stop: 1, color: 'rgba(160,220,255,0)' }
    ],
    flareInnerColor: 'rgba(255,255,230,0.95)',
    flareOuterColor: 'rgba(255,220,120,0.72)',
    flareRadius: 28,
    cornerInset: 18,
    width: 960,
    height: 420,
    radius: 54
  },

  // --- Layout ---
  layout: {
    margin: 30,
    sceneAspectW: 1080,
    sceneAspectH: 1920,
    topBandFrac: 0.25,
    ctaW: 0.8,
    logoFitWidthFrac: 1,
    logoFitHeightFrac: 1,
    characterFitHeightFrac: 0.7,
    characterFitWidthFrac: 0.9
  },

  // --- Attention animations (seconds-based) ---
  motion: {
    logoBob: { ampPx: 8, speed: 0.9, scaleAmp: 0.02, scaleSpeed: 0.8 },
    characterBob: { ampPx: 10, speed: 1.1, rotAmpRad: 0.02, rotSpeed: 0.7 },
    ctaBob: { ampPx: 8, speed: 1.0, scaleAmp: 0.024, scaleSpeed: 1.35 },
    glow: { alphaMin: 0.72, alphaMax: 1, speed: 1.9, scaleAmp: 0.1 }
  },

  // --- CTA Text style ---
  text: {
    fontFamily: 'Arial, sans-serif',
    fontSizeBase: 52,
    fill: 0xff00cc,
    stroke: 0xffffff,
    strokeThickness: 6
  }
} as const;

export type EmbeddedAssets = typeof EMBEDDED_ASSETS;

export function buildConfig(embeddedAssets: EmbeddedAssets = EMBEDDED_ASSETS) {
  return {
    ...CONFIG_BASE,
    sprites: {
      logo: embeddedAssets[SPRITE_ASSET_KEYS.logo],
      character: embeddedAssets[SPRITE_ASSET_KEYS.character],
      buttonBg: embeddedAssets[SPRITE_ASSET_KEYS.buttonBg]
    }
  } as const;
}

export const CONFIG = buildConfig();

export type Config = ReturnType<typeof buildConfig>;
