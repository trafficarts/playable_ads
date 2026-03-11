import { Texture } from './pixi-runtime';

type GradientStop = {
  stop: number;
  color: string;
};

type RoundedRectOptions = {
  width: number;
  height: number;
  radius: number;
  fill: string | GradientStop[];
  stroke?: { color: string; width: number };
  shadow?: { color: string; blur: number; offsetX?: number; offsetY?: number };
  highlight?: { color: string; alpha: number };
};

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(2, Math.floor(width));
  canvas.height = Math.max(2, Math.floor(height));

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D context not available');
  }

  return [canvas, ctx];
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

function resolveFill(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  fill: string | GradientStop[]
) {
  if (typeof fill === 'string') {
    return fill;
  }

  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  for (const stop of fill) {
    gradient.addColorStop(stop.stop, stop.color);
  }
  return gradient;
}

export function createGradientTexture(
  width: number,
  height: number,
  direction: 'horizontal' | 'vertical',
  stops: GradientStop[]
): Texture {
  const [canvas, ctx] = createCanvas(width, height);
  const gradient =
    direction === 'horizontal'
      ? ctx.createLinearGradient(0, 0, canvas.width, 0)
      : ctx.createLinearGradient(0, 0, 0, canvas.height);

  for (const stop of stops) {
    gradient.addColorStop(stop.stop, stop.color);
  }

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return Texture.from(canvas);
}

export function createSolidTexture(width: number, height: number, color: string): Texture {
  const [canvas, ctx] = createCanvas(width, height);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return Texture.from(canvas);
}

export function createRoundedRectTexture(options: RoundedRectOptions): Texture {
  const [canvas, ctx] = createCanvas(options.width, options.height);
  const inset = Math.max(0, (options.stroke?.width ?? 0) / 2 + 2);
  const width = canvas.width - inset * 2;
  const height = canvas.height - inset * 2;

  if (options.shadow) {
    ctx.save();
    ctx.shadowColor = options.shadow.color;
    ctx.shadowBlur = options.shadow.blur;
    ctx.shadowOffsetX = options.shadow.offsetX ?? 0;
    ctx.shadowOffsetY = options.shadow.offsetY ?? 0;
    ctx.fillStyle = resolveFill(ctx, width, height, options.fill);
    roundedRectPath(ctx, inset, inset, width, height, options.radius);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = resolveFill(ctx, width, height, options.fill);
  roundedRectPath(ctx, inset, inset, width, height, options.radius);
  ctx.fill();

  if (options.highlight) {
    ctx.save();
    ctx.globalAlpha = options.highlight.alpha;
    const gradient = ctx.createLinearGradient(0, inset, 0, inset + height * 0.55);
    gradient.addColorStop(0, options.highlight.color);
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    roundedRectPath(ctx, inset + 10, inset + 8, width - 20, height * 0.48, Math.max(12, options.radius - 12));
    ctx.fill();
    ctx.restore();
  }

  if (options.stroke) {
    ctx.strokeStyle = options.stroke.color;
    ctx.lineWidth = options.stroke.width;
    roundedRectPath(ctx, inset, inset, width, height, options.radius);
    ctx.stroke();
  }

  return Texture.from(canvas);
}

export function createSidewalkTexture(width: number, height: number): Texture {
  const [canvas, ctx] = createCanvas(width, height);
  ctx.fillStyle = '#cdcbc6';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#8f8d89';
  ctx.lineWidth = Math.max(2, canvas.width * 0.01);
  ctx.strokeRect(0, 0, canvas.width, canvas.height);

  const slabWidth = canvas.width / 3;
  const slabHeight = canvas.height / 7;

  for (let row = 0; row < 8; row++) {
    const y = row * slabHeight;
    ctx.strokeStyle = row % 2 === 0 ? '#a4a19d' : '#b7b4b0';
    ctx.lineWidth = Math.max(2, canvas.width * 0.008);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();

    for (let col = 0; col < 4; col++) {
      const x = col * slabWidth + (row % 2 === 0 ? 0 : slabWidth * 0.5);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, Math.min(canvas.height, y + slabHeight));
      ctx.stroke();
    }
  }

  ctx.strokeStyle = 'rgba(120,120,120,0.22)';
  ctx.lineWidth = Math.max(1, canvas.width * 0.006);
  for (let row = 0; row < 18; row++) {
    const baseY = row * (canvas.height / 18) + canvas.height * 0.02;
    ctx.beginPath();
    ctx.moveTo(canvas.width * 0.18, baseY);
    ctx.lineTo(canvas.width * 0.42, baseY);
    ctx.lineTo(canvas.width * 0.42, baseY + canvas.height * 0.015);
    ctx.lineTo(canvas.width * 0.66, baseY + canvas.height * 0.015);
    ctx.stroke();
  }

  return Texture.from(canvas);
}

export function createBrickPatternTexture(width: number, height: number): Texture {
  const [canvas, ctx] = createCanvas(width, height);
  ctx.fillStyle = '#c8c5be';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const brickW = canvas.width / 4;
  const brickH = canvas.height / 10;
  ctx.strokeStyle = '#b2afa9';
  ctx.lineWidth = Math.max(1, canvas.width * 0.01);

  for (let row = 0; row < Math.ceil(canvas.height / brickH) + 1; row++) {
    const y = row * brickH;
    const offset = row % 2 === 0 ? 0 : brickW / 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();

    for (let col = -1; col < Math.ceil(canvas.width / brickW) + 1; col++) {
      const x = col * brickW + offset;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + brickH);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = 'rgba(155, 153, 148, 0.32)';
  ctx.lineWidth = Math.max(1, canvas.width * 0.006);
  for (let row = 0; row < Math.ceil(canvas.height / brickH); row++) {
    for (let col = 0; col < Math.ceil(canvas.width / brickW); col++) {
      const x = col * brickW + brickW * 0.18;
      const y = row * brickH + brickH * 0.46;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + brickW * 0.28, y);
      ctx.lineTo(x + brickW * 0.28, y + brickH * 0.12);
      ctx.lineTo(x + brickW * 0.54, y + brickH * 0.12);
      ctx.stroke();
    }
  }

  return Texture.from(canvas);
}
