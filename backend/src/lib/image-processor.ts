import sharp from "sharp";

export interface WatermarkConfig {
  type: "text" | "image";
  text?: string;
  imageBuffer?: Buffer | null;
  position: "center" | "diagonal";
  opacity: number;
}

export interface ProcessedImage {
  webBuffer: Buffer;
  thumbBuffer: Buffer;
  width: number;
  height: number;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildTextWatermarkSvg(
  width: number,
  height: number,
  text: string,
  position: "center" | "diagonal",
  opacity: number
): Buffer {
  const safeText = escapeXml(text || "PROVA - NÃO COPIAR");
  const clampedOpacity = Math.max(0.05, Math.min(1, opacity));

  if (position === "center") {
    const fontSize = Math.max(24, Math.round(width * 0.045));
    const svg = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <text
          x="50%"
          y="50%"
          text-anchor="middle"
          dominant-baseline="middle"
          font-family="Arial, Helvetica, sans-serif"
          font-size="${fontSize}"
          font-weight="bold"
          fill="white"
          fill-opacity="${clampedOpacity}"
          stroke="black"
          stroke-opacity="${clampedOpacity * 0.45}"
          stroke-width="1.5"
        >${safeText}</text>
      </svg>
    `;
    return Buffer.from(svg);
  }

  // Padrão diagonal repetido
  const fontSize = Math.max(18, Math.round(width * 0.028));
  const stepX = Math.max(220, Math.round(width * 0.35));
  const stepY = Math.max(160, Math.round(height * 0.25));
  let texts = "";

  for (let y = -height * 0.2; y < height * 1.2; y += stepY) {
    for (let x = -width * 0.2; x < width * 1.2; x += stepX) {
      texts += `
        <text
          x="${Math.round(x)}"
          y="${Math.round(y)}"
          text-anchor="middle"
          font-family="Arial, Helvetica, sans-serif"
          font-size="${fontSize}"
          font-weight="bold"
          fill="white"
          fill-opacity="${clampedOpacity}"
          stroke="black"
          stroke-opacity="${clampedOpacity * 0.35}"
          stroke-width="1"
          transform="rotate(-30 ${Math.round(x)} ${Math.round(y)})"
        >${safeText}</text>
      `;
    }
  }

  const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">${texts}</svg>`;
  return Buffer.from(svg);
}

export async function processUploadedPhoto(
  inputBuffer: Buffer,
  watermark: WatermarkConfig
): Promise<ProcessedImage> {
  // 1. Redimensiona imagem principal para visualização web (máx 1600px) mantendo orientação EXIF
  const basePipeline = sharp(inputBuffer)
    .rotate()
    .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true });

  const { data: resizedBuffer, info } = await basePipeline.toBuffer({
    resolveWithObject: true,
  });

  const width = info.width || 1200;
  const height = info.height || 800;

  // 2. Aplica marca d'água
  let compositeOverlay: sharp.OverlayOptions[] = [];

  if (watermark.type === "image" && watermark.imageBuffer) {
    const wmTargetWidth = Math.max(120, Math.round(width * 0.32));
    const wmBuffer = await sharp(watermark.imageBuffer)
      .resize({ width: wmTargetWidth, fit: "inside", withoutEnlargement: true })
      .ensureAlpha()
      .toBuffer();

    compositeOverlay = [
      {
        input: wmBuffer,
        gravity: "center",
        blend: "over",
      },
    ];
  } else {
    const svgBuffer = buildTextWatermarkSvg(
      width,
      height,
      watermark.text || "PROVA - NÃO COPIAR",
      watermark.position,
      watermark.opacity
    );
    compositeOverlay = [
      {
        input: svgBuffer,
        top: 0,
        left: 0,
        blend: "over",
      },
    ];
  }

  const webBuffer = await sharp(resizedBuffer)
    .composite(compositeOverlay)
    .webp({ quality: 82 })
    .toBuffer();

  // 3. Gera thumbnail leve (500px) para carregamento rápido da grade
  const thumbBuffer = await sharp(webBuffer)
    .resize({ width: 500, height: 500, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 75 })
    .toBuffer();

  return {
    webBuffer,
    thumbBuffer,
    width,
    height,
  };
}
