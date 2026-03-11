import { EMBEDDED_ASSETS } from './embeddedAssets';

export const ASSET_KEYS = {
  laneStart: 'laneStart',
  character: 'character',
  lane: 'lane',
  car1: 'car1',
  car2: 'car2',
  manholeCover: 'manholeCover',
  hand: 'hand',
  font: 'font'
} as const;

type AssetKey = (typeof ASSET_KEYS)[keyof typeof ASSET_KEYS];

export type EmbeddedAssets = Record<AssetKey, string>;

export interface LayoutConfig {
  margin: number;
  sceneAspectW: number;
  sceneAspectH: number;
  hudHeightFrac: number;
  footerHeightFrac: number;
  grassWidthFrac: number;
  sidewalkWidthFrac: number;
  onlinePanelWidthFrac: number;
  scorePillWidthFrac: number;
  scorePillHeightFrac: number;
  characterCenterXFrac: number;
  characterCenterYFrac: number;
  characterWidthFrac: number;
  characterMaxHeightFrac: number;
  ctaButtonHeightFrac: number;
  ctaButtonWidthFrac: number;
  ctaGapFrac: number;
  handWidthFrac: number;
  laneCount: number;
  manholeYFracs: number[];
}

export interface MotionConfig {
  characterBob: {
    ampPx: number;
    driftPx: number;
    speed: number;
    tiltRad: number;
  };
  handPulse: {
    ampPx: number;
    scaleAmp: number;
    speed: number;
  };
  goPulse: {
    scaleAmp: number;
    speed: number;
  };
  carSway: {
    ampPx: number;
    speed: number;
  };
}

export interface TrafficConfig {
  spawnDelayMin: number;
  spawnDelayMax: number;
  speedMin: number;
  speedMax: number;
  maxCars: number;
  initialLaneIndex: number;
  initialCarYFrac: number;
}

export interface HudConfig {
  baseOnlinePlayers: number;
  rowsVisible: number;
}

export interface TextConfig {
  fontFamily: string;
  fallbackFontFamily: string;
  primary: number;
  accent: number;
  dark: number;
  outline: number;
}

export interface FontScaleRule {
  base: number;
  min: number;
  max: number;
}

export interface FontScaleConfig {
  hudLabel: FontScaleRule;
  hudCount: FontScaleRule;
  hudScore: FontScaleRule;
  scorePill: FontScaleRule;
  cancelButton: FontScaleRule;
  goButton: FontScaleRule;
}

export interface TextFitConfig {
  scorePillWidthFrac: number;
  scorePillHeightFrac: number;
  cancelButtonWidthFrac: number;
  cancelButtonHeightFrac: number;
  goButtonWidthFrac: number;
  goButtonHeightFrac: number;
}

export interface CopyConfig {
  onlinePlayersLabel: string;
  cancelNowLabel: string;
  goLabel: string;
  scoreValue: string;
}

export interface AssetConfig {
  laneStart: string;
  character: string;
  lane: string;
  car1: string;
  car2: string;
  manholeCover: string;
  hand: string;
  font: string;
}

export interface Config {
  layout: LayoutConfig;
  motion: MotionConfig;
  traffic: TrafficConfig;
  hud: HudConfig;
  text: TextConfig;
  fontScale: FontScaleConfig;
  textFit: TextFitConfig;
  copy: CopyConfig;
  assets: AssetConfig;
}

export const CONFIG_BASE: Omit<Config, 'assets'> = {
  layout: {
    margin: 30,
    sceneAspectW: 1080,
    sceneAspectH: 1920,
    hudHeightFrac: 0.1,
    footerHeightFrac: 0.2,
    grassWidthFrac: 0.208,
    sidewalkWidthFrac: 0.218,
    onlinePanelWidthFrac: 0.475,
    scorePillWidthFrac: 0.37,
    scorePillHeightFrac: 0.54,
    characterCenterXFrac: 0.3,
    characterCenterYFrac: 0.59,
    characterWidthFrac: 0.208,
    characterMaxHeightFrac: 0.234,
    ctaButtonHeightFrac: 0.45,
    ctaButtonWidthFrac: 0.355,
    ctaGapFrac: 0.03,
    handWidthFrac: 0.14,
    laneCount: 3,
    manholeYFracs: [0.63, 0.63, 0.63]
  },
  motion: {
    characterBob: {
      ampPx: 10,
      driftPx: 6,
      speed: 1.55,
      tiltRad: 0.035
    },
    handPulse: {
      ampPx: 12,
      scaleAmp: 0.06,
      speed: 2.2
    },
    goPulse: {
      scaleAmp: 0,
      speed: 1.25
    },
    carSway: {
      ampPx: 5,
      speed: 1.8
    }
  },
  traffic: {
    spawnDelayMin: 0.85,
    spawnDelayMax: 1.75,
    speedMin: 0.38,
    speedMax: 0.6,
    maxCars: 4,
    initialLaneIndex: 1,
    initialCarYFrac: 0.3
  },
  hud: {
    baseOnlinePlayers: 19106,
    rowsVisible: 1
  },
  text: {
    fontFamily: 'MolocoCreative',
    fallbackFontFamily: 'Arial, sans-serif',
    primary: 0xffffff,
    accent: 0x7be15b,
    dark: 0x0b0b0b,
    outline: 0xffffff
  },
  fontScale: {
    hudLabel: { base: 36, min: 16, max: 42 },
    hudCount: { base: 38, min: 18, max: 44 },
    hudScore: { base: 24, min: 14, max: 30 },
    scorePill: { base: 62, min: 28, max: 68 },
    cancelButton: { base: 58, min: 24, max: 60 },
    goButton: { base: 40, min: 50, max: 80 }
  },
  textFit: {
    scorePillWidthFrac: 0.3,
    scorePillHeightFrac: 0.82,
    cancelButtonWidthFrac: 0.84,
    cancelButtonHeightFrac: 0.78,
    goButtonWidthFrac: 0.9,
    goButtonHeightFrac: 0.9
  },
  copy: {
    onlinePlayersLabel: 'Online players',
    cancelNowLabel: 'PAYOUT\n€ 540',
    goLabel: 'GO',
    scoreValue: '0'
  }
};

export function buildConfig(embeddedAssets: EmbeddedAssets = EMBEDDED_ASSETS): Config {
  return {
    ...CONFIG_BASE,
    assets: {
      laneStart: embeddedAssets[ASSET_KEYS.laneStart],
      character: embeddedAssets[ASSET_KEYS.character],
      lane: embeddedAssets[ASSET_KEYS.lane],
      car1: embeddedAssets[ASSET_KEYS.car1],
      car2: embeddedAssets[ASSET_KEYS.car2],
      manholeCover: embeddedAssets[ASSET_KEYS.manholeCover],
      hand: embeddedAssets[ASSET_KEYS.hand],
      font: embeddedAssets[ASSET_KEYS.font]
    }
  };
}

export const CONFIG: Config = buildConfig();
