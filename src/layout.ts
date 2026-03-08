import type { Config } from './config';
import { clamp } from './utils';

export type AssetSizes = {
  logo: { w: number; h: number };
  character: { w: number; h: number };
  buttonBg: { w: number; h: number };
};

export type LayoutResult = {
  contentCenter: { x: number; y: number };
  scene: { x: number; y: number; width: number; height: number };
  logo: { x: number; y: number; scale: number };
  character: { x: number; y: number; scale: number };
  cta: {
    x: number;
    y: number;
    width: number;
    height: number;
    bgScale: number;
  };
};

export function computeLayout(
  screenW: number,
  screenH: number,
  config: Config,
  sizes: AssetSizes
): LayoutResult {
  const { layout } = config;
  let sceneAspect = 1;
  if(screenW<480){
    sceneAspect = screenW / screenH;
  }else {
    sceneAspect = layout.sceneAspectW / layout.sceneAspectH;
  }
  const sceneW = Math.min(screenW, screenH * sceneAspect);
  const sceneH = Math.min(screenH, screenW / sceneAspect);
  const sceneX = (screenW - sceneW) / 2;
  const sceneY = (screenH - sceneH) / 2;
  const centerX = sceneX + sceneW / 2;
  const centerY = sceneY + sceneH / 2;

  const topBandH = sceneH * layout.topBandFrac;
  const logoScale = Math.min(
    (sceneW * layout.logoFitWidthFrac) / Math.max(1, sizes.logo.w),
    (topBandH * layout.logoFitHeightFrac) / Math.max(1, sizes.logo.h)
  );
  const logoY = sceneY + topBandH / 2;

  const characterScale = Math.min(
    (sceneH * layout.characterFitHeightFrac) / Math.max(1, sizes.character.h),
    (sceneW * layout.characterFitWidthFrac) / Math.max(1, sizes.character.w)
  );

  const bgScale = (sceneW*layout.ctaW) / Math.max(1, sizes.buttonBg.w);
  const ctaW = sizes.buttonBg.w * bgScale;
  const ctaH = sizes.buttonBg.h * bgScale;
  const ctaY = clamp(
    sceneY + sceneH - ctaH / 2 - layout.margin,
    sceneY + layout.margin + ctaH / 2,
    sceneY + sceneH - ctaH / 2
  );

  return {
    contentCenter: { x: centerX, y: centerY },
    scene: { x: sceneX, y: sceneY, width: sceneW, height: sceneH },
    logo: { x: centerX, y: logoY, scale: logoScale },
    character: { x: centerX, y: centerY+0.2*centerY, scale: characterScale },
    cta: {
      x: centerX,
      y: ctaY,
      width: ctaW,
      height: ctaH,
      bgScale
    }
  };
}
