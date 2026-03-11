import {
  Application,
  Container,
  Rectangle,
  Sprite,
  Text,
  TextStyle,
  Texture
} from './pixi-runtime';

import { getRuntimeConfig } from '@runtime-config';
import { computeLayout, type LayoutResult } from './layout';
import { clamp } from './utils';
import {
  createBrickPatternTexture,
  createGradientTexture,
  createRoundedRectTexture,
  createSidewalkTexture,
  createSolidTexture
} from './textures';

declare var FbPlayableAd: {
  onCTAClick: () => void;
};

declare global {
  interface Window {
    FbPlayableAd?: {
      onCTAClick: () => void;
    };
    __PLAYABLE_WEBGL_LOSE_CONTEXT_PATCHED__?: boolean;
  }
}

type CarVariant = 'car1' | 'car2';

type ActiveCar = {
  laneIndex: number;
  progress: number;
  speed: number;
  swayPhase: number;
  variant: CarVariant;
  sprite: Sprite;
};

type LeaderboardEntry = {
  name: string;
  score: string;
};

function disableForcedWebGLLoseContext(): void {
  if (window.__PLAYABLE_WEBGL_LOSE_CONTEXT_PATCHED__) {
    return;
  }

  const patchPrototype = (prototype: WebGLRenderingContext | WebGL2RenderingContext | null | undefined) => {
    if (!prototype) {
      return;
    }

    const originalGetExtension = prototype.getExtension;
    prototype.getExtension = function patchedGetExtension(name: string) {
      if (name === 'WEBGL_lose_context') {
        return null;
      }

      return originalGetExtension.call(this, name);
    };
  };

  patchPrototype(window.WebGLRenderingContext?.prototype);
  patchPrototype(window.WebGL2RenderingContext?.prototype);
  window.__PLAYABLE_WEBGL_LOSE_CONTEXT_PATCHED__ = true;
}

function installDevFavicon(): void {
  if (!import.meta.env.DEV) {
    return;
  }

  const existing = document.querySelector('link[rel="icon"]');
  if (existing) {
    return;
  }

  const link = document.createElement('link');
  link.rel = 'icon';
  link.href = 'data:,';
  document.head.appendChild(link);
}

function ensureMolocoStub(): void {
  if (!window.FbPlayableAd) {
    window.FbPlayableAd = {
      onCTAClick: () => {
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.log('[Playable] FbPlayableAd.onCTAClick() called');
        }
      }
    };
  }
}

async function loadEmbeddedFont(fontFamily: string, source: string): Promise<void> {
  if (!('FontFace' in window)) {
    return;
  }

  const fontFace = new FontFace(fontFamily, `url("${source}")`);
  await fontFace.load();
  document.fonts.add(fontFace);
  await document.fonts.load(`16px "${fontFamily}"`);
}

function loadTexture(src: string): Promise<Texture> {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth || image.width;
      canvas.height = image.naturalHeight || image.height;

      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error('2D context not available'));
        return;
      }

      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(Texture.from(canvas));
    };

    image.onerror = () => {
      reject(new Error(`Failed to load texture: ${src.slice(0, 64)}`));
    };

    image.src = src;
  });
}

function randomChoice<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function randomInt(min: number, max: number): number {
  return Math.floor(randomRange(min, max + 1));
}

function nextSpawnDelay(min: number, max: number): number {
  return randomRange(min, max);
}

function createLeaderboardEntry(): LeaderboardEntry {
  const prefixes = ['Ya', 'Neo', 'Fox', 'HR'];
  const roots = ['Traffic'];
  const suffixes = ['Arts'];

  return {
    name: `${randomChoice(prefixes)}${randomChoice(roots)}${randomChoice(suffixes)}`,
    score: `+€ ${randomRange(430, 920).toFixed(2)}`
  };
}

function createTextStyle(
  fontFamily: string,
  fontSize: number,
  fill: number,
  options: {
    align?: 'left' | 'center' | 'right';
    fontWeight?: string | number;
    strokeColor?: number;
    strokeWidth?: number;
    lineJoin?: CanvasLineJoin;
  } = {}
): TextStyle {
  return new TextStyle({
    fontFamily,
    fontSize,
    fill,
    align: options.align ?? 'left',
    fontWeight: options.fontWeight as never,
    stroke: options.strokeWidth
      ? {
          color: options.strokeColor ?? 0x000000,
          width: options.strokeWidth,
          join: options.lineJoin ?? 'round'
        }
      : undefined
  });
}

function scaledFont(base: number, sceneScale: number, min: number, max?: number): number {
  const scaled = Math.round(base * sceneScale);
  if (typeof max === 'number') {
    return clamp(scaled, min, max);
  }

  return Math.max(min, scaled);
}

function fitText(text: Text, maxWidth: number, maxHeight: number): void {
  text.scale.set(1, 1);
  const width = Math.max(1, text.width);
  const height = Math.max(1, text.height);
  const scale = Math.min(1, maxWidth / width, maxHeight / height);
  text.scale.set(scale, scale);
}

async function bootstrap() {
  const CONFIG = getRuntimeConfig();

  disableForcedWebGLLoseContext();
  installDevFavicon();
  ensureMolocoStub();

  try {
    await loadEmbeddedFont(CONFIG.text.fontFamily, CONFIG.assets.font);
  } catch {
    // Keep rendering with the fallback font if the embedded face cannot load.
  }

  const app = new Application();
  await app.init({
    resizeTo: window,
    preference: 'webgl',
    manageImports: false,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    antialias: true,
    autoDensity: true,
    backgroundAlpha: 1,
    backgroundColor: 0x1b1b1d
  });

  document.body.appendChild(app.canvas);

  const fontStack = `"${CONFIG.text.fontFamily}", ${CONFIG.text.fallbackFontFamily}`;

  const [
    laneStartTexture,
    characterTexture,
    laneTexture,
    car1Texture,
    car2Texture,
    manholeTexture,
    handTexture
  ] = await Promise.all([
    loadTexture(CONFIG.assets.laneStart),
    loadTexture(CONFIG.assets.character),
    loadTexture(CONFIG.assets.lane),
    loadTexture(CONFIG.assets.car1),
    loadTexture(CONFIG.assets.car2),
    loadTexture(CONFIG.assets.manholeCover),
    loadTexture(CONFIG.assets.hand)
  ]);

  const panelTexture = createGradientTexture(1080, 200, 'horizontal', [
    { stop: 0, color: 'rgba(0, 0, 0, 0.98)' },
    { stop: 0.7, color: 'rgba(28, 26, 24, 0.98)' },
    { stop: 1, color: 'rgba(28, 26, 24, 0.98)' }
  ]);
  const backdropTexture = createBrickPatternTexture(540, 960);
  const maskTexture = createSolidTexture(4, 4, '#ffffff');
  const footerTexture = createGradientTexture(1080, 430, 'vertical', [
    { stop: 0, color: 'rgba(55, 54, 57, 0.98)' },
    { stop: 1, color: 'rgba(40, 40, 43, 1)' }
  ]);
  const scorePillTexture = createRoundedRectTexture({
    width: 460,
    height: 118,
    radius: 40,
    fill: [
      { stop: 0, color: '#59575a' },
      { stop: 1, color: '#545255' }
    ],
    highlight: { color: '#ffffff', alpha: 0.08 }
  });
  const cancelTexture = createRoundedRectTexture({
    width: 350,
    height: 190,
    radius: 18,
    fill: [
      { stop: 0, color: '#dad9db' },
      { stop: 1, color: '#c9c8ca' }
    ],
    highlight: { color: '#ffffff', alpha: 0.18 }
  });
  const goTexture = createRoundedRectTexture({
    width: 350,
    height: 190,
    radius: 18,
    fill: [
      { stop: 0, color: '#478a55' },
      { stop: 1, color: '#44844f' }
    ],
    highlight: { color: '#b3d9bd', alpha: 0.12 }
  });
  const sidewalkTexture = createSidewalkTexture(440, 1500);

  const root = new Container();
  const backdrop = new Container();
  const world = new Container();
  const carsLayer = new Container();
  const ui = new Container();
  const footer = new Container();
  const playfieldMask = new Sprite(maskTexture);
  root.addChild(backdrop);
  root.addChild(world);
  root.addChild(playfieldMask);
  root.addChild(ui);
  root.addChild(footer);
  app.stage.addChild(root);
  world.mask = playfieldMask;

  const grassTiles: Sprite[] = [];
  const backdropTiles: Sprite[] = [];
  const roadLanes = Array.from({ length: CONFIG.layout.laneCount }, () => new Sprite(laneTexture));
  const sidewalk = new Sprite(sidewalkTexture);
  const onlinePanel = new Sprite(panelTexture);
  const footerPanel = new Sprite(footerTexture);
  const scorePill = new Sprite(scorePillTexture);
  const character = new Sprite(characterTexture);
  const cancelButton = new Sprite(cancelTexture);
  const goButton = new Sprite(goTexture);
  const hand = new Sprite(handTexture);
  const manholes = Array.from({ length: CONFIG.layout.laneCount }, () => new Sprite(manholeTexture));

  sidewalk.anchor.set(0, 0);
  playfieldMask.anchor.set(0, 0);
  onlinePanel.anchor.set(0, 0);
  footerPanel.anchor.set(0, 0);
  scorePill.anchor.set(0, 0);
  character.anchor.set(0.5);
  cancelButton.anchor.set(0, 0);
  goButton.anchor.set(0, 0);
  hand.anchor.set(0.5);

  for (const tile of grassTiles) {
    tile.anchor.set(0, 0);
  }

  world.addChild(sidewalk);
  for (const lane of roadLanes) {
    lane.anchor.set(0, 0);
    world.addChild(lane);
  }
  for (const manhole of manholes) {
    manhole.anchor.set(0.5);
    world.addChild(manhole);
  }
  world.addChild(carsLayer);
  world.addChild(character);
  ui.addChild(onlinePanel);
  ui.addChild(scorePill);
  footer.addChild(footerPanel);
  footer.addChild(cancelButton);
  footer.addChild(goButton);
  footer.addChild(hand);

  const onlineLabel = new Text({ text: CONFIG.copy.onlinePlayersLabel, style: createTextStyle(fontStack, 24, CONFIG.text.primary) });
  const onlineDot = new Text({ text: '•', style: createTextStyle(fontStack, 30, CONFIG.text.accent) });
  const onlineCount = new Text({ text: `${CONFIG.hud.baseOnlinePlayers}`, style: createTextStyle(fontStack, 24, CONFIG.text.primary) });
  const scoreText = new Text({ text: CONFIG.copy.scoreValue, style: createTextStyle(fontStack, 28, CONFIG.text.primary) });
  const cancelText = new Text({ text: CONFIG.copy.cancelNowLabel, style: createTextStyle(fontStack, 24, CONFIG.text.dark) });
  const goText = new Text({ text: CONFIG.copy.goLabel, style: createTextStyle(fontStack, 24, CONFIG.text.primary) });

  scoreText.anchor.set(1, 0.5);
  cancelText.anchor.set(0.5);
  goText.anchor.set(0.5);
  footer.addChild(cancelText);
  footer.addChild(goText);
  ui.addChild(onlineLabel);
  ui.addChild(onlineDot);
  ui.addChild(onlineCount);
  ui.addChild(scoreText);

  const leaderboardRows = Array.from({ length: CONFIG.hud.rowsVisible }, () => {
    const name = new Text({ text: '', style: createTextStyle(fontStack, 24, CONFIG.text.primary) });
    const score = new Text({ text: '', style: createTextStyle(fontStack, 24, CONFIG.text.accent) });
    score.anchor.set(1, 0);
    ui.addChild(name);
    ui.addChild(score);
    return { name, score };
  });

  const activeCars: ActiveCar[] = [];
  const carTextures: Record<CarVariant, Texture> = {
    car1: car1Texture,
    car2: car2Texture
  };

  let currentLayout: LayoutResult | null = null;
  let currentOnlinePlayers: number = CONFIG.hud.baseOnlinePlayers;
  let leaderboardEntries = Array.from({ length: CONFIG.hud.rowsVisible }, () => createLeaderboardEntry());
  let spawnTimer = nextSpawnDelay(CONFIG.traffic.spawnDelayMin, CONFIG.traffic.spawnDelayMax);
  let counterTimer = randomRange(0.7, 1.4);
  let leaderboardTimer = 1.6;

  function ensureBackdropTiles(count: number) {
    while (backdropTiles.length < count) {
      const tile = new Sprite(backdropTexture);
      tile.anchor.set(0, 0);
      backdrop.addChild(tile);
      backdropTiles.push(tile);
    }
  }

  function ensureGrassTiles(count: number) {
    while (grassTiles.length < count) {
      const tile = new Sprite(laneStartTexture);
      tile.anchor.set(0, 0);
      world.addChildAt(tile, 0);
      grassTiles.push(tile);
    }
  }

  function updateLeaderboardTexts() {
    leaderboardRows.forEach((row, index) => {
      const entry = leaderboardEntries[index];
      row.name.visible = Boolean(entry);
      row.score.visible = Boolean(entry);
      if (!entry) {
        return;
      }

      row.name.text = entry.name;
      row.score.text = entry.score;
    });
  }

  function spawnCar(options?: Partial<Pick<ActiveCar, 'laneIndex' | 'progress' | 'speed' | 'variant'>>) {
    if (!currentLayout || activeCars.length >= CONFIG.traffic.maxCars) {
      return;
    }

    const occupiedLanes = new Set(
      activeCars
        .filter((car) => car.progress > -0.15 && car.progress < 0.24)
        .map((car) => car.laneIndex)
    );
    const availableLanes = currentLayout.laneCenters
      .map((_, index) => index)
      .filter((index) => !occupiedLanes.has(index));

    const laneIndex =
      options?.laneIndex ??
      randomChoice(
        availableLanes.length > 0
          ? availableLanes
          : Array.from({ length: CONFIG.layout.laneCount }, (_, index) => index)
      );
    const variant = options?.variant ?? (Math.random() > 0.5 ? 'car1' : 'car2');
    const sprite = new Sprite(carTextures[variant]);
    sprite.anchor.set(0.5);
    carsLayer.addChild(sprite);

    const car: ActiveCar = {
      laneIndex,
      progress: options?.progress ?? -0.22,
      speed: options?.speed ?? randomRange(CONFIG.traffic.speedMin, CONFIG.traffic.speedMax),
      swayPhase: randomRange(0, Math.PI * 2),
      variant,
      sprite
    };
    activeCars.push(car);

    const scale =
      (currentLayout.laneWidth * (car.variant === 'car1' ? 0.62 : 0.58)) /
      Math.max(1, sprite.texture.width);
    sprite.position.set(
      currentLayout.laneCenters[car.laneIndex],
      currentLayout.road.y + currentLayout.road.height * car.progress
    );
    sprite.scale.set(scale);
  }

  function removeCar(index: number) {
    const [car] = activeCars.splice(index, 1);
    car.sprite.destroy();
  }

  function relayout() {
    const layout = computeLayout(app.screen.width, app.screen.height, CONFIG, {
      character: {
        w: Math.max(1, character.texture.width),
        h: Math.max(1, character.texture.height)
      },
      hand: {
        w: Math.max(1, hand.texture.width),
        h: Math.max(1, hand.texture.height)
      }
    });

    currentLayout = layout;

    const hitArea =
      app.stage.hitArea instanceof Rectangle
        ? app.stage.hitArea
        : new Rectangle(0, 0, app.screen.width, app.screen.height);
    hitArea.width = app.screen.width;
    hitArea.height = app.screen.height;
    app.stage.hitArea = hitArea;

    const grassScale = layout.grass.width / laneStartTexture.width;
    const grassTileHeight = laneStartTexture.height * grassScale;
    const grassTileCount = Math.ceil(layout.grass.height / grassTileHeight) + 1;
    ensureGrassTiles(grassTileCount);
    grassTiles.forEach((tile, index) => {
      if (index < grassTileCount) {
        tile.visible = true;
        tile.position.set(layout.grass.x, layout.grass.y + grassTileHeight * index);
        tile.scale.set(grassScale);
      } else {
        tile.visible = false;
      }
    });

    sidewalk.position.set(layout.sidewalk.x, layout.sidewalk.y);
    sidewalk.width = layout.sidewalk.width;
    sidewalk.height = layout.sidewalk.height;

    const targetBackdropTileWidth = clamp(app.screen.width * 0.26, 220, 360);
    const backdropScale = targetBackdropTileWidth / backdropTexture.width;
    const backdropTileWidth = backdropTexture.width * backdropScale;
    const backdropTileHeight = backdropTexture.height * backdropScale;
    const backdropCols = Math.ceil(app.screen.width / backdropTileWidth) + 1;
    const backdropRows = Math.ceil(app.screen.height / backdropTileHeight) + 1;
    const backdropTileCount = backdropCols * backdropRows;
    ensureBackdropTiles(backdropTileCount);
    backdropTiles.forEach((tile, index) => {
      if (index < backdropTileCount) {
        const col = index % backdropCols;
        const row = Math.floor(index / backdropCols);
        tile.visible = true;
        tile.position.set(col * backdropTileWidth, row * backdropTileHeight);
        tile.scale.set(backdropScale);
      } else {
        tile.visible = false;
      }
    });

    playfieldMask.position.set(layout.playfield.x, layout.playfield.y);
    playfieldMask.width = layout.playfield.width;
    playfieldMask.height = layout.playfield.height;
    playfieldMask.alpha = 0.001;

    roadLanes.forEach((lane, index) => {
      lane.position.set(layout.road.x + layout.laneWidth * index, layout.road.y);
      lane.width = layout.laneWidth;
      lane.height = layout.road.height;
    });

    manholes.forEach((manhole, index) => {
      const position = layout.manholes[index];
      manhole.position.set(position.x, position.y);
      manhole.width = position.size;
      manhole.height = position.size;
    });

    onlinePanel.position.set(layout.scene.x, layout.hud.y);
    onlinePanel.width = layout.scene.width;
    onlinePanel.height = layout.onlinePanel.height;

    scorePill.position.set(layout.scorePill.x, layout.scorePill.y);
    scorePill.width = layout.scorePill.width;
    scorePill.height = layout.scorePill.height;

    footerPanel.position.set(layout.footer.x, layout.footer.y);
    footerPanel.width = layout.footer.width;
    footerPanel.height = layout.footer.height;

    cancelButton.position.set(layout.cancelButton.x, layout.cancelButton.y);
    cancelButton.width = layout.cancelButton.width;
    cancelButton.height = layout.cancelButton.height;

    goButton.position.set(layout.goButton.x, layout.goButton.y);
    goButton.width = layout.goButton.width;
    goButton.height = layout.goButton.height;

    hand.position.set(
      layout.goButton.x + layout.goButton.width * 0.82,
      layout.goButton.y + layout.goButton.height * 0.78
    );
    hand.scale.set(layout.hand.scale);

    character.position.set(layout.character.x, layout.character.y);
    character.scale.set(layout.character.scale);

    const sceneScale = Math.min(
      layout.scene.width / CONFIG.layout.sceneAspectW,
      layout.scene.height / CONFIG.layout.sceneAspectH
    );
    const uiScale = sceneScale;
    const panelPadX = 18 * uiScale;
    const headerY = layout.onlinePanel.y + 12 * uiScale;
    const labelSize = scaledFont(
      CONFIG.fontScale.hudLabel.base,
      sceneScale,
      CONFIG.fontScale.hudLabel.min,
      CONFIG.fontScale.hudLabel.max
    );
    const countSize = scaledFont(
      CONFIG.fontScale.hudCount.base,
      sceneScale,
      CONFIG.fontScale.hudCount.min,
      CONFIG.fontScale.hudCount.max
    );
    const rowSize = scaledFont(
      CONFIG.fontScale.hudScore.base,
      sceneScale,
      CONFIG.fontScale.hudScore.min,
      CONFIG.fontScale.hudScore.max
    );
    const scoreRowSize = scaledFont(
      CONFIG.fontScale.hudScore.base,
      sceneScale,
      CONFIG.fontScale.hudScore.min,
      CONFIG.fontScale.hudScore.max
    );
    const pillSize = scaledFont(
      CONFIG.fontScale.scorePill.base,
      sceneScale,
      CONFIG.fontScale.scorePill.min,
      CONFIG.fontScale.scorePill.max
    );
    const buttonSize = scaledFont(
      CONFIG.fontScale.cancelButton.base,
      sceneScale,
      CONFIG.fontScale.cancelButton.min,
      CONFIG.fontScale.cancelButton.max
    );
    const goButtonSize = scaledFont(
      CONFIG.fontScale.goButton.base,
      sceneScale,
      CONFIG.fontScale.goButton.min,
      CONFIG.fontScale.goButton.max
    );

    onlineLabel.style = createTextStyle(fontStack, labelSize, CONFIG.text.primary, {
      fontWeight: '700'
    });
    onlineDot.style = createTextStyle(fontStack, Math.max(16, countSize - scaledFont(4, sceneScale, 2, 6)), CONFIG.text.accent, {
      fontWeight: '700'
    });
    onlineCount.style = createTextStyle(fontStack, countSize, CONFIG.text.primary, {
      fontWeight: '700'
    });
    scoreText.style = createTextStyle(fontStack, pillSize, CONFIG.text.primary, {
      fontWeight: '700'
    });
    cancelText.style = createTextStyle(fontStack, buttonSize, CONFIG.text.dark, {
      align: 'center',
      fontWeight: '900'
    });
    goText.style = createTextStyle(fontStack, goButtonSize, CONFIG.text.primary, {
      align: 'center',
      fontWeight: '900',
      strokeColor: 0x0a0a0a,
      strokeWidth: Math.max(2, Math.round(4 * uiScale))
    });

    onlineLabel.position.set(layout.scene.x + panelPadX, headerY);
    onlineDot.position.set(onlineLabel.x + onlineLabel.width + 6 * uiScale, headerY - 1 * uiScale);
    onlineCount.position.set(onlineDot.x + onlineDot.width + 6 * uiScale, headerY + 1 * uiScale);

    const maxHeaderWidth =
      Math.max(40, layout.scorePill.x - (layout.scene.x + panelPadX) - 14 * uiScale);
    const headerGroupWidth =
      onlineLabel.width + 6 * uiScale + onlineDot.width + 6 * uiScale + onlineCount.width;
    if (headerGroupWidth > maxHeaderWidth) {
      const headerScale = maxHeaderWidth / headerGroupWidth;
      onlineLabel.scale.set(headerScale);
      onlineDot.scale.set(headerScale);
      onlineCount.scale.set(headerScale);
      onlineDot.position.set(
        onlineLabel.x + onlineLabel.width + 6 * uiScale,
        headerY - 1 * uiScale
      );
      onlineCount.position.set(
        onlineDot.x + onlineDot.width + 6 * uiScale,
        headerY + 1 * uiScale
      );
    }

    leaderboardRows.forEach((row, index) => {
      row.name.style = createTextStyle(fontStack, rowSize, CONFIG.text.primary, {
        fontWeight: '700'
      });
      row.score.style = createTextStyle(fontStack, scoreRowSize, CONFIG.text.accent, {
        fontWeight: '700'
      });

      const rowY = headerY + onlineLabel.height + 10 * uiScale + index * (row.name.height + 8 * uiScale);
      row.name.position.set(layout.scene.x + panelPadX + 2 * uiScale, rowY);
      row.score.position.set(layout.scene.x + layout.onlinePanel.width - 18 * uiScale, rowY);

      const maxRowWidth = Math.max(30, layout.onlinePanel.width - panelPadX * 2 - 20 * uiScale);
      const rowGroupWidth = row.name.width + 10 * uiScale + row.score.width;
      if (rowGroupWidth > maxRowWidth) {
        const rowScale = maxRowWidth / rowGroupWidth;
        row.name.scale.set(rowScale);
        row.score.scale.set(rowScale);
        row.score.position.set(layout.scene.x + layout.onlinePanel.width - 18 * uiScale, rowY);
      } else {
        row.name.scale.set(1);
        row.score.scale.set(1);
      }
    });

    scoreText.position.set(
      layout.scorePill.x + layout.scorePill.width - 24 * uiScale,
      layout.scorePill.y + layout.scorePill.height * 0.5
    );
    fitText(
      scoreText,
      layout.scorePill.width * CONFIG.textFit.scorePillWidthFrac,
      layout.scorePill.height * CONFIG.textFit.scorePillHeightFrac
    );

    cancelText.position.set(
      layout.cancelButton.x + layout.cancelButton.width * 0.5,
      layout.cancelButton.y + layout.cancelButton.height * 0.52
    );
    fitText(
      cancelText,
      layout.cancelButton.width * CONFIG.textFit.cancelButtonWidthFrac,
      layout.cancelButton.height * CONFIG.textFit.cancelButtonHeightFrac
    );
    goText.position.set(
      layout.goButton.x + layout.goButton.width * 0.5,
      layout.goButton.y + layout.goButton.height * 0.5
    );
    fitText(
      goText,
      layout.goButton.width * CONFIG.textFit.goButtonWidthFrac,
      layout.goButton.height * CONFIG.textFit.goButtonHeightFrac
    );

    const handBaseX = layout.goButton.x + layout.goButton.width * 0.88;
    const handBaseY = layout.goButton.y + layout.goButton.height * 0.8;
    hand.position.set(handBaseX, handBaseY);
    hand.scale.set(layout.hand.scale * 0.82);

    activeCars.forEach((car) => {
      const laneCenter = layout.laneCenters[car.laneIndex];
      const scale = (layout.laneWidth * (car.variant === 'car1' ? 0.62 : 0.58)) / car.sprite.texture.width;
      const y = layout.road.y + layout.road.height * car.progress;
      car.sprite.position.set(laneCenter, y);
      car.sprite.scale.set(scale);
    });
  }

  app.stage.eventMode = 'static';
  app.stage.cursor = 'pointer';
  app.stage.hitArea = new Rectangle(0, 0, app.screen.width, app.screen.height);
  app.stage.on('pointerdown', () => {
    try {
      FbPlayableAd.onCTAClick();
    } catch {
      window.FbPlayableAd?.onCTAClick();
    }
  });

  updateLeaderboardTexts();
  relayout();
  spawnCar({
    laneIndex: CONFIG.traffic.initialLaneIndex,
    progress: CONFIG.traffic.initialCarYFrac,
    speed: 0.28,
    variant: 'car1'
  });

  window.addEventListener('resize', relayout);

  const start = performance.now();
  app.ticker.add((ticker: { deltaMS: number }) => {
    if (!currentLayout) {
      return;
    }

    const dt = ticker.deltaMS / 1000;
    const t = (performance.now() - start) / 1000;
    const uiScale = currentLayout.scene.width / CONFIG.layout.sceneAspectW;

    const characterY =
      currentLayout.character.y + Math.sin(t * CONFIG.motion.characterBob.speed) * CONFIG.motion.characterBob.ampPx * uiScale;
    const characterX =
      currentLayout.character.x + Math.sin(t * (CONFIG.motion.characterBob.speed * 0.75)) * CONFIG.motion.characterBob.driftPx * uiScale;
    character.position.set(characterX, characterY);
    character.rotation = Math.sin(t * (CONFIG.motion.characterBob.speed * 0.68)) * CONFIG.motion.characterBob.tiltRad;
    character.scale.set(currentLayout.character.scale);

    goText.position.set(
      currentLayout.goButton.x + currentLayout.goButton.width * 0.5,
      currentLayout.goButton.y + currentLayout.goButton.height * 0.5
    );

    hand.position.set(
      currentLayout.goButton.x + currentLayout.goButton.width * 0.88,
      currentLayout.goButton.y +
        currentLayout.goButton.height * 0.8 +
        Math.sin(t * CONFIG.motion.handPulse.speed) * CONFIG.motion.handPulse.ampPx * uiScale
    );
    hand.scale.set(
      currentLayout.hand.scale *
        0.82 *
        (1 + Math.sin(t * (CONFIG.motion.handPulse.speed * 0.9)) * CONFIG.motion.handPulse.scaleAmp)
    );

    counterTimer -= dt;
    if (counterTimer <= 0) {
      currentOnlinePlayers = clamp(currentOnlinePlayers + randomInt(-18, 24), CONFIG.hud.baseOnlinePlayers - 120, CONFIG.hud.baseOnlinePlayers + 180);
      onlineCount.text = `${currentOnlinePlayers}`;
      counterTimer = randomRange(0.7, 1.45);
    }

    leaderboardTimer -= dt;
    if (leaderboardTimer <= 0) {
      leaderboardEntries = [createLeaderboardEntry(), ...leaderboardEntries].slice(0, CONFIG.hud.rowsVisible);
      updateLeaderboardTexts();
      leaderboardTimer = randomRange(1.2, 2.2);
    }

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnCar();
      spawnTimer = nextSpawnDelay(CONFIG.traffic.spawnDelayMin, CONFIG.traffic.spawnDelayMax);
    }

    for (let index = activeCars.length - 1; index >= 0; index -= 1) {
      const car = activeCars[index];
      car.progress += dt * car.speed;
      if (car.progress > 1.15) {
        removeCar(index);
        continue;
      }

      const x =
        currentLayout.laneCenters[car.laneIndex] +
        Math.sin(t * CONFIG.motion.carSway.speed + car.swayPhase) * CONFIG.motion.carSway.ampPx * uiScale;
      const y = currentLayout.road.y + currentLayout.road.height * car.progress;
      const scale =
        (currentLayout.laneWidth * (car.variant === 'car1' ? 0.62 : 0.58)) /
        Math.max(1, car.sprite.texture.width);

      car.sprite.position.set(x, y);
      car.sprite.scale.set(scale);
    }
  });
}

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
});
