import type { Config } from './config';

export type AssetSizes = {
  character: { w: number; h: number };
  hand: { w: number; h: number };
};

export type Box = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type LayoutResult = {
  scene: Box;
  hud: Box;
  playfield: Box;
  footer: Box;
  onlinePanel: Box;
  scorePill: Box;
  grass: Box;
  sidewalk: Box;
  road: Box;
  character: { x: number; y: number; scale: number };
  cancelButton: Box;
  goButton: Box;
  hand: { x: number; y: number; scale: number; width: number; height: number };
  laneWidth: number;
  laneCenters: number[];
  manholes: Array<{ x: number; y: number; size: number }>;
};

export function computeLayout(
  screenW: number,
  screenH: number,
  config: Config,
  sizes: AssetSizes
): LayoutResult {
  const { layout } = config;
  const sceneAspect = layout.sceneAspectW / layout.sceneAspectH;
  const sceneW = Math.min(screenW, screenH * sceneAspect);
  const sceneH = Math.min(screenH, sceneW / sceneAspect);
  const sceneX = (screenW - sceneW) / 2;
  const sceneY = (screenH - sceneH) / 2;

  const hudH = sceneH * layout.hudHeightFrac;
  const footerH = sceneH * layout.footerHeightFrac;
  const playfieldH = sceneH - hudH - footerH;

  const hud = { x: sceneX, y: sceneY, width: sceneW, height: hudH };
  const playfield = { x: sceneX, y: sceneY + hudH, width: sceneW, height: playfieldH };
  const footer = { x: sceneX, y: sceneY + sceneH - footerH, width: sceneW, height: footerH };

  const grass = {
    x: sceneX,
    y: playfield.y,
    width: sceneW * layout.grassWidthFrac,
    height: playfieldH
  };
  const sidewalk = {
    x: grass.x + grass.width,
    y: playfield.y,
    width: sceneW * layout.sidewalkWidthFrac,
    height: playfieldH
  };
  const road = {
    x: sidewalk.x + sidewalk.width,
    y: playfield.y,
    width: sceneW - grass.width - sidewalk.width,
    height: playfieldH
  };

  const onlinePanel = {
    x: hud.x,
    y: hud.y,
    width: hud.width * layout.onlinePanelWidthFrac,
    height: hud.height
  };

  const scorePillHeight = hud.height * layout.scorePillHeightFrac;
  const scorePill = {
    x: hud.x + hud.width - hud.width * layout.scorePillWidthFrac - layout.margin,
    y: hud.y + hud.height * 0.14,
    width: hud.width * layout.scorePillWidthFrac,
    height: scorePillHeight
  };

  const characterScale = Math.min(
    (sceneW * layout.characterWidthFrac) / Math.max(1, sizes.character.w),
    (playfield.height * layout.characterMaxHeightFrac) / Math.max(1, sizes.character.h)
  );
  const character = {
    x: sceneX + sceneW * layout.characterCenterXFrac,
    y: playfield.y + playfield.height * layout.characterCenterYFrac,
    scale: characterScale
  };

  const buttonWidth = sceneW * layout.ctaButtonWidthFrac;
  const buttonHeight = footer.height * layout.ctaButtonHeightFrac;
  const buttonGap = sceneW * layout.ctaGapFrac;
  const buttonsTotalWidth = buttonWidth * 2 + buttonGap;
  const buttonsStartX = sceneX + (sceneW - buttonsTotalWidth) / 2;
  const buttonY = footer.y + footer.height * 0.5 - buttonHeight / 2;

  const cancelButton = {
    x: buttonsStartX,
    y: buttonY,
    width: buttonWidth,
    height: buttonHeight
  };
  const goButton = {
    x: cancelButton.x + buttonWidth + buttonGap,
    y: buttonY,
    width: buttonWidth,
    height: buttonHeight
  };

  const handWidth = sceneW * layout.handWidthFrac;
  const handScale = handWidth / Math.max(1, sizes.hand.w);
  const hand = {
    x: goButton.x + goButton.width * 0.92,
    y: goButton.y + goButton.height * 0.82,
    scale: handScale,
    width: sizes.hand.w * handScale,
    height: sizes.hand.h * handScale
  };

  const laneWidth = road.width / layout.laneCount;
  const laneCenters = Array.from({ length: layout.laneCount }, (_, index) => road.x + laneWidth * (index + 0.5));
  const manholes = laneCenters.map((x, index) => ({
    x,
    y: road.y + road.height * layout.manholeYFracs[index],
    size: laneWidth * 0.54
  }));

  return {
    scene: { x: sceneX, y: sceneY, width: sceneW, height: sceneH },
    hud,
    playfield,
    footer,
    onlinePanel,
    scorePill,
    grass,
    sidewalk,
    road,
    character,
    cancelButton,
    goButton,
    hand,
    laneWidth,
    laneCenters,
    manholes
  };
}
