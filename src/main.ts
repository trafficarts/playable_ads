import {
  Application,
  Container,
  Sprite,
  Text,
  TextStyle,
  BlurFilter,
  Rectangle,
  Texture
} from './pixi-runtime';

import { getRuntimeConfig } from '@runtime-config';
import { computeLayout } from './layout';
import { lerp, pulse01 } from './utils';
import { createCloudTexture, createRadialGlowTexture, createSkyTexture } from './textures';

// Moloco provides a global `FbPlayableAd` object in production.
// We also install a local stub for development.
// eslint-disable-next-line no-var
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

function disableForcedWebGLLoseContext(): void {
  if (window.__PLAYABLE_WEBGL_LOSE_CONTEXT_PATCHED__) {
    return;
  }

  // Pixi probes WebGL support by intentionally losing temporary contexts.
  // That is harmless but noisy in dev tools, so the template disables the
  // extension globally before Pixi initialization.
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

  // Dev server requests /favicon.ico by default. Injecting a data URL keeps
  // local console output clean without affecting the final artifact.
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
          // Local dev stub. In Moloco, this will open the store.
          // eslint-disable-next-line no-console
          console.log('[Playable] FbPlayableAd.onCTAClick() called');
        }
      }
    };
  }
}

function loadTexture(src: string): Promise<Texture> {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => {
      // Route loaded images through a canvas so the runtime always creates
      // textures from the same Pixi texture source path in dev and production.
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

async function bootstrap() {
  // Production reads config from readable globals embedded in playable.html.
  // Dev uses the source config module through the runtime-config alias.
  const CONFIG = getRuntimeConfig();

  disableForcedWebGLLoseContext();
  installDevFavicon();
  ensureMolocoStub();

  const app = new Application();
  await app.init({
    resizeTo: window,
    preference: 'webgl',
    manageImports: false,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    antialias: true,
    autoDensity: true,
    backgroundAlpha: 0
  });

  document.body.appendChild(app.canvas);

  // --- Root containers ---
  const bg = new Container();
  const content = new Container();
  app.stage.addChild(bg);
  app.stage.addChild(content);

  // --- Background sky ---
  const skySprite = new Sprite();
  bg.addChild(skySprite);
  let skyTex = skySprite.texture;

  // --- Clouds ---
  const cloudWideTexture = createCloudTexture('wide');
  const cloudCompactTexture = createCloudTexture('compact');
  const cloudSprites = [
    { sprite: new Sprite(cloudWideTexture), layer: CONFIG.clouds.layer1, xFrac: -0.18, yFrac: 0.15, drift: 1, bobPhase: 0.3, scaleBoost: 1.08 },
    { sprite: new Sprite(cloudCompactTexture), layer: CONFIG.clouds.layer1, xFrac: 0.26, yFrac: 0.21, drift: 0.86, bobPhase: 1.4, scaleBoost: 0.72 },
    { sprite: new Sprite(cloudWideTexture), layer: CONFIG.clouds.layer1, xFrac: 0.82, yFrac: 0.18, drift: 0.94, bobPhase: 2.5, scaleBoost: 0.84 },
    { sprite: new Sprite(cloudCompactTexture), layer: CONFIG.clouds.layer2, xFrac: -0.1, yFrac: 0.31, drift: 1.12, bobPhase: 2.1, scaleBoost: 0.88 },
    { sprite: new Sprite(cloudWideTexture), layer: CONFIG.clouds.layer2, xFrac: 0.54, yFrac: 0.3, drift: 1.06, bobPhase: 2.8, scaleBoost: 0.78 },
    { sprite: new Sprite(cloudCompactTexture), layer: CONFIG.clouds.layer2, xFrac: 1.02, yFrac: 0.25, drift: 0.92, bobPhase: 3.6, scaleBoost: 0.68 }
  ];
  for (const cloud of cloudSprites) {
    cloud.sprite.anchor.set(0.5);
    cloud.sprite.alpha = cloud.layer.alpha;
    cloud.sprite.tint = CONFIG.clouds.tint;
    bg.addChild(cloud.sprite);
  }

  const [logoTexture, characterTexture, buttonTexture] = await Promise.all([
    loadTexture(CONFIG.sprites.logo),
    loadTexture(CONFIG.sprites.character),
    loadTexture(CONFIG.sprites.buttonBg)
  ]);

  // --- Sprites: logo, character ---
  const logo = new Sprite(logoTexture);
  logo.anchor.set(0.5);

  const character = new Sprite(characterTexture);
  character.anchor.set(0.5);

  // --- CTA ---
  const cta = new Container();

  const glow = Sprite.from(createRadialGlowTexture(CONFIG.ctaGlow));
  glow.anchor.set(0.5);
  glow.blendMode = 'add';
  glow.filters = [new BlurFilter({ strength: 18 })];

  const btnBg = new Sprite(buttonTexture);
  btnBg.anchor.set(0.5);

  const baseTextStyle = new TextStyle({
    fontFamily: CONFIG.text.fontFamily,
    fontSize: CONFIG.text.fontSizeBase,
    fill: CONFIG.text.fill,
    stroke: {
      color: CONFIG.text.stroke,
      width: CONFIG.text.strokeThickness,
      join: 'round'
    },
    align: 'center'
  });
  const btnText = new Text({ text: CONFIG.ctaText, style: baseTextStyle });
  btnText.anchor.set(0.5);

  cta.addChild(glow);
  cta.addChild(btnBg);
  cta.addChild(btnText);

  // Z-order: clouds -> logo behind -> character -> CTA
  content.addChild(logo);
  content.addChild(character);
  content.addChild(cta);

  // Whole-canvas clickable
  app.stage.eventMode = 'static';
  app.stage.cursor = 'pointer';
  app.stage.hitArea = new Rectangle(0, 0, app.screen.width, app.screen.height);
  app.stage.on('pointerdown', () => {
    // Moloco requirement: call without parameters.
    try {
      FbPlayableAd.onCTAClick();
    } catch {
      window.FbPlayableAd?.onCTAClick();
    }
  });

  // --- Base transforms captured from relayout() to avoid drift ---
  const base = {
    logo: { x: 0, y: 0, s: 1 },
    character: { x: 0, y: 0, s: 1 },
    cta: { x: 0, y: 0, bgS: 1 },
    glow: { s: 1 },
    clouds: cloudSprites.map(() => ({
      x: 0,
      y: 0,
      scale: 1,
      wrapWidth: 0,
      width: 0,
      alpha: 1
    }))
  };

  // --- Resize / layout ---
  function relayout() {
    const w = app.screen.width;
    const h = app.screen.height;

    // Update hit area
    (app.stage.hitArea as Rectangle).width = w;
    (app.stage.hitArea as Rectangle).height = h;

    // Rebuild sky to match resolution
    const newSky = createSkyTexture(
      w,
      h,
      CONFIG.sky.topColor,
      CONFIG.sky.midColor,
      CONFIG.sky.bottomColor,
      CONFIG.sky.sunColor
    );
    skySprite.texture = newSky;
    skySprite.position.set(0, 0);
    skySprite.width = w;
    skySprite.height = h;

    // Destroy old sky texture (avoid leaking)
    if (skyTex && skyTex !== newSky) {
      try {
        skyTex.destroy(true);
      } catch {
        // ignore
      }
    }
    skyTex = newSky;

    cloudSprites.forEach((cloud, index) => {
      const sprite = cloud.sprite;
      const scale =
        (Math.min(w, h) * cloud.layer.scale * cloud.scaleBoost) / sprite.texture.width;
      const width = sprite.texture.width * scale;
      const height = sprite.texture.height * scale;

      base.clouds[index].x = cloud.xFrac * w;
      base.clouds[index].y = cloud.yFrac * h;
      base.clouds[index].scale = scale;
      base.clouds[index].width = width;
      base.clouds[index].wrapWidth = w + width * 2;
      base.clouds[index].alpha = cloud.layer.alpha;

      sprite.scale.set(scale);
      sprite.position.set(base.clouds[index].x, base.clouds[index].y);
      sprite.alpha = cloud.layer.alpha;
      sprite.width = width;
      sprite.height = height;
    });

    // Layout using source sizes
    const sizes = {
      logo: { w: Math.max(1, logo.texture.width), h: Math.max(1, logo.texture.height) },
      character: { w: Math.max(1, character.texture.width), h: Math.max(1, character.texture.height) },
      buttonBg: { w: Math.max(1, btnBg.texture.width), h: Math.max(1, btnBg.texture.height) }
    };

    const layout = computeLayout(w, h, CONFIG, sizes);

    base.logo.x = layout.logo.x;
    base.logo.y = layout.logo.y;
    base.logo.s = layout.logo.scale;

    base.character.x = layout.character.x;
    base.character.y = layout.character.y;
    base.character.s = layout.character.scale;

    base.cta.x = layout.cta.x;
    base.cta.y = layout.cta.y;
    base.cta.bgS = layout.cta.bgScale;

    // Apply base transforms immediately
    logo.position.set(base.logo.x, base.logo.y);
    logo.scale.set(base.logo.s);

    character.position.set(base.character.x, base.character.y);
    character.scale.set(base.character.s);

    cta.position.set(base.cta.x, base.cta.y);
    cta.scale.set(1);

    btnBg.scale.set(base.cta.bgS);

    // CTA text scaling relative to button size
    const targetFont = Math.max(
      24,
      Math.floor(lerp(30, 64, Math.min(1, (sizes.buttonBg.w * base.cta.bgS) / 720)))
    );
    btnText.style = new TextStyle({
      fontFamily: CONFIG.text.fontFamily,
      fontSize: targetFont,
      fill: CONFIG.text.fill,
      stroke: {
        color: CONFIG.text.stroke,
        width: CONFIG.text.strokeThickness,
        join: 'round'
      },
      align: 'center'
    });
    btnText.scale.set(1);

    const maxTextWidth = layout.cta.width * 0.74;
    const maxTextHeight = layout.cta.height * 0.42;
    const fittedTextScale = Math.min(
      1,
      maxTextWidth / Math.max(1, btnText.width),
      maxTextHeight / Math.max(1, btnText.height)
    );
    btnText.scale.set(fittedTextScale);

    base.glow.s = base.cta.bgS * 1.72;
    glow.scale.set(base.glow.s);
  }

  relayout();
  window.addEventListener('resize', relayout);

  // --- Animation ---
  const start = performance.now();

  app.ticker.add(() => {
    const t = (performance.now() - start) / 1000;

    // Clouds drift slowly so the sky feels alive without obvious scrolling.
    cloudSprites.forEach((cloud, index) => {
      const baseCloud = base.clouds[index];
      const driftDistance = (t * cloud.layer.speed * cloud.drift) % Math.max(1, baseCloud.wrapWidth);
      let x = baseCloud.x + driftDistance;
      const wrapEdge = app.screen.width + baseCloud.width / 2;
      if (x > wrapEdge) {
        x -= baseCloud.wrapWidth;
      }

      const y =
        baseCloud.y +
        Math.sin(t * cloud.layer.yWaveSpeed + cloud.bobPhase) * cloud.layer.yWaveAmp;
      const alphaPulse = 0.82 + Math.sin(t * (cloud.layer.yWaveSpeed * 1.8) + cloud.bobPhase) * 0.18;
      const scalePulse = 1 + Math.sin(t * (cloud.layer.yWaveSpeed * 1.35) + cloud.bobPhase) * 0.035;
      cloud.sprite.position.set(x, y);
      cloud.sprite.scale.set(baseCloud.scale * scalePulse);
      cloud.sprite.alpha = baseCloud.alpha * alphaPulse;
    });

    // Logo motion (float + scale pulse)
    {
      const y = base.logo.y + Math.sin(t * CONFIG.motion.logoBob.speed) * CONFIG.motion.logoBob.ampPx;
      const s = base.logo.s * (1 + Math.sin(t * CONFIG.motion.logoBob.scaleSpeed) * CONFIG.motion.logoBob.scaleAmp);
      logo.position.set(base.logo.x, y);
      logo.scale.set(s);
    }

    // Character motion
    {
      const y = base.character.y + Math.sin(t * CONFIG.motion.characterBob.speed) * CONFIG.motion.characterBob.ampPx;
      character.position.set(base.character.x, y);
      character.rotation = Math.sin(t * CONFIG.motion.characterBob.rotSpeed) * CONFIG.motion.characterBob.rotAmpRad;
      character.scale.set(base.character.s);
    }

    // CTA motion + glow
    {
      const y = base.cta.y + Math.sin(t * CONFIG.motion.ctaBob.speed) * CONFIG.motion.ctaBob.ampPx;
      const s = 1 + Math.sin(t * CONFIG.motion.ctaBob.scaleSpeed) * CONFIG.motion.ctaBob.scaleAmp;
      cta.position.set(base.cta.x, y);
      cta.scale.set(s);

      const g = pulse01(t, CONFIG.motion.glow.speed);
      glow.alpha = lerp(CONFIG.motion.glow.alphaMin, CONFIG.motion.glow.alphaMax, g) * 1.05;
      const gs = 1 + (g - 0.5) * 2 * CONFIG.motion.glow.scaleAmp;
      glow.scale.set(base.glow.s * gs);
    }
  });
}

bootstrap().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
});
