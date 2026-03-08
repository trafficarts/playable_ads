import { Texture } from './pixi-runtime';
import type { Config } from './config';

function hexToCss(hex: number): string {
  const r = (hex >> 16) & 0xff;
  const g = (hex >> 8) & 0xff;
  const b = hex & 0xff;
  return `rgb(${r},${g},${b})`;
}

export function createSkyTexture(
  width: number,
  height: number,
  topColor: number,
  midColor: number,
  bottomColor: number,
  sunColor: string
): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(2, Math.floor(width));
  canvas.height = Math.max(2, Math.floor(height));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context not available');

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, hexToCss(topColor));
  grad.addColorStop(0.55, hexToCss(midColor));
  grad.addColorStop(1, hexToCss(bottomColor));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const glow = ctx.createRadialGradient(
    canvas.width * 0.68,
    canvas.height * 0.18,
    0,
    canvas.width * 0.68,
    canvas.height * 0.18,
    canvas.width * 0.52
  );
  glow.addColorStop(0, sunColor);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const haze = ctx.createLinearGradient(0, canvas.height * 0.62, 0, canvas.height);
  haze.addColorStop(0, 'rgba(255,255,255,0)');
  haze.addColorStop(1, 'rgba(255,255,255,0.18)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  return Texture.from(canvas);
}

export function createCloudTexture(variant: 'wide' | 'compact'): Texture {
  const w = variant === 'wide' ? 1120 : 820;
  const h = variant === 'wide' ? 420 : 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context not available');

  ctx.clearRect(0, 0, w, h);

  const cores =
    variant === 'wide'
      ? [
          { x: 166, y: 224, r: 42 },
          { x: 256, y: 194, r: 54 },
          { x: 338, y: 172, r: 62 },
          { x: 422, y: 156, r: 70 },
          { x: 510, y: 152, r: 74 },
          { x: 600, y: 158, r: 70 },
          { x: 690, y: 174, r: 62 },
          { x: 772, y: 198, r: 54 },
          { x: 856, y: 226, r: 44 }
        ]
      : [
          { x: 128, y: 182, r: 34 },
          { x: 202, y: 160, r: 44 },
          { x: 272, y: 144, r: 52 },
          { x: 344, y: 132, r: 58 },
          { x: 420, y: 130, r: 60 },
          { x: 496, y: 138, r: 56 },
          { x: 570, y: 156, r: 48 },
          { x: 642, y: 182, r: 38 }
        ];

  const scatter = variant === 'wide' ? 18 : 14;
  const palette = [
    ['rgba(255,255,255,0.82)', 'rgba(255,255,255,0)'],
    ['rgba(241,247,255,0.78)', 'rgba(241,247,255,0)'],
    ['rgba(228,240,250,0.72)', 'rgba(228,240,250,0)'],
    ['rgba(214,231,245,0.64)', 'rgba(214,231,245,0)'],
    ['rgba(255,243,228,0.38)', 'rgba(255,243,228,0)'],
    ['rgba(205,228,255,0.34)', 'rgba(205,228,255,0)']
  ] as const;

  const puffs = [...cores];
  for (let i = 0; i < scatter; i++) {
    const base = cores[i % cores.length];
    const angle = (i * 1.83) % (Math.PI * 2);
    const distance = base.r * (0.36 + (i % 4) * 0.12);
    const radius = base.r * (0.34 + (i % 5) * 0.08);
    puffs.push({
      x: base.x + Math.cos(angle) * distance,
      y: base.y + Math.sin(angle) * distance * 0.62,
      r: radius
    });
  }

  for (let i = 0; i < puffs.length; i++) {
    const puff = puffs[i];
    const colors = palette[i % palette.length];
    const g = ctx.createRadialGradient(
      puff.x - puff.r * 0.22,
      puff.y - puff.r * 0.26,
      puff.r * 0.08,
      puff.x,
      puff.y,
      puff.r
    );
    g.addColorStop(0, colors[0]);
    g.addColorStop(0.58, colors[0].replace(/0\.(\d+)\)$/, '0.42)'));
    g.addColorStop(1, colors[1]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, puff.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const mist = ctx.createRadialGradient(
    variant === 'wide' ? 512 : 388,
    variant === 'wide' ? 226 : 184,
    10,
    variant === 'wide' ? 512 : 388,
    variant === 'wide' ? 226 : 184,
    variant === 'wide' ? 382 : 274
  );
  mist.addColorStop(0, 'rgba(199,221,240,0.18)');
  mist.addColorStop(0.55, 'rgba(184,211,235,0.12)');
  mist.addColorStop(1, 'rgba(184,211,235,0)');
  ctx.fillStyle = mist;
  ctx.beginPath();
  ctx.ellipse(
    variant === 'wide' ? 512 : 388,
    variant === 'wide' ? 244 : 198,
    variant === 'wide' ? 352 : 252,
    variant === 'wide' ? 70 : 52,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  return Texture.from(canvas);
}

export function createRadialGlowTexture(glowConfig: Config['ctaGlow']): Texture {
  const w = glowConfig.width;
  const h = glowConfig.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context not available');

  ctx.clearRect(0, 0, w, h);

  const cx = w / 2;
  const cy = h / 2;
  const radius = glowConfig.radius;
  const rectW = w * 0.74;
  const rectH = h * 0.42;
  const x = (w - rectW) / 2;
  const y = (h - rectH) / 2 + 6;

  const outerGlow = ctx.createRadialGradient(cx, cy, rectH * 0.2, cx, cy, rectW * 0.72);
  for (const stop of glowConfig.outerGradient) {
    outerGlow.addColorStop(stop.stop, stop.color);
  }
  ctx.fillStyle = outerGlow;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.shadowBlur = glowConfig.outerStroke.shadowBlur;
  ctx.shadowColor = glowConfig.outerStroke.shadowColor;
  ctx.lineWidth = glowConfig.outerStroke.lineWidth;
  ctx.strokeStyle = glowConfig.outerStroke.color;
  ctx.beginPath();
  ctx.roundRect(x - 10, y - 8, rectW + 20, rectH + 16, radius + 8);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.shadowBlur = glowConfig.innerStroke.shadowBlur;
  ctx.shadowColor = glowConfig.innerStroke.shadowColor;
  ctx.lineWidth = glowConfig.innerStroke.lineWidth;
  ctx.strokeStyle = glowConfig.innerStroke.color;
  ctx.beginPath();
  ctx.roundRect(x + 8, y + 6, rectW - 16, rectH - 12, radius - 8);
  ctx.stroke();
  ctx.restore();

  const edgeShine = ctx.createLinearGradient(x, y, x, y + rectH);
  for (const stop of glowConfig.edgeShine) {
    edgeShine.addColorStop(stop.stop, stop.color);
  }
  ctx.fillStyle = edgeShine;
  ctx.beginPath();
  ctx.roundRect(x + 24, y + 14, rectW - 48, rectH - 28, radius - 16);
  ctx.fill();

  for (const flare of [
    { x: x + glowConfig.cornerInset, y: y + rectH - 10, r: glowConfig.flareRadius },
    { x: x + rectW - glowConfig.cornerInset, y: y + rectH - 10, r: glowConfig.flareRadius }
  ]) {
    const star = ctx.createRadialGradient(flare.x, flare.y, 2, flare.x, flare.y, flare.r);
    star.addColorStop(0, glowConfig.flareInnerColor);
    star.addColorStop(0.42, glowConfig.flareOuterColor);
    star.addColorStop(1, glowConfig.flareOuterColor.replace(/, ?([0-9.]+)\)$/, ', 0)'));
    ctx.fillStyle = star;
    ctx.fillRect(flare.x - flare.r, flare.y - flare.r, flare.r * 2, flare.r * 2);
  }

  return Texture.from(canvas);
}
