import QRCode from "qrcode";

export type ContentType = "url" | "text" | "wifi" | "vcard";
export type ErrorCorrectionLevel = "L" | "M" | "Q" | "H";

export interface UrlData {
  url: string;
}
export interface TextData {
  text: string;
}
export interface WifiData {
  ssid: string;
  password: string;
  encryption: "WPA" | "WEP" | "nopass";
  hidden: boolean;
}
export interface VCardData {
  firstName: string;
  lastName: string;
  org: string;
  title: string;
  phone: string;
  email: string;
  url: string;
}

export interface ContentData {
  url: UrlData;
  text: TextData;
  wifi: WifiData;
  vcard: VCardData;
}

export const defaultContentData: ContentData = {
  url: { url: "https://example.com" },
  text: { text: "Hello, world!" },
  wifi: { ssid: "", password: "", encryption: "WPA", hidden: false },
  vcard: {
    firstName: "",
    lastName: "",
    org: "",
    title: "",
    phone: "",
    email: "",
    url: "",
  },
};

function escapeWifi(value: string): string {
  return value.replace(/([\\;,":])/g, "\\$1");
}

function escapeVCard(value: string): string {
  return value.replace(/([\\,;])/g, "\\$1").replace(/\n/g, "\\n");
}

export function encodeContent(type: ContentType, data: ContentData): string {
  switch (type) {
    case "url":
      return data.url.url.trim();
    case "text":
      return data.text.text;
    case "wifi": {
      const w = data.wifi;
      const pass = w.encryption === "nopass" ? "" : escapeWifi(w.password);
      const hidden = w.hidden ? "H:true;" : "";
      return `WIFI:T:${w.encryption};S:${escapeWifi(w.ssid)};P:${pass};${hidden};`;
    }
    case "vcard": {
      const v = data.vcard;
      const lines = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `N:${escapeVCard(v.lastName)};${escapeVCard(v.firstName)};;;`,
        `FN:${escapeVCard(`${v.firstName} ${v.lastName}`.trim())}`,
        v.org && `ORG:${escapeVCard(v.org)}`,
        v.title && `TITLE:${escapeVCard(v.title)}`,
        v.phone && `TEL;TYPE=CELL:${escapeVCard(v.phone)}`,
        v.email && `EMAIL:${escapeVCard(v.email)}`,
        v.url && `URL:${escapeVCard(v.url)}`,
        "END:VCARD",
      ].filter(Boolean);
      return lines.join("\n");
    }
  }
}

export interface LogoOptions {
  src: string | null;
  sizeRatio: number; // 0.1 - 0.3 of QR width
  padded: boolean; // white rounded background behind logo
}

export interface BuildOptions {
  fgColor: string;
  bgColor: string;
  ecl: ErrorCorrectionLevel;
  frameEnabled: boolean;
  frameText: string;
  frameColor: string;
  frameBgColor: string;
  logo: LogoOptions;
}

const QR_PX = 480;
const PADDING = 24;
const FRAME_H = 64;
const FONT_SIZE = 24;

function dimensions(frameEnabled: boolean) {
  const w = QR_PX + PADDING * 2;
  const h = QR_PX + PADDING * 2 + (frameEnabled ? FRAME_H : 0);
  return { w, h };
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function buildSvg(text: string, opts: BuildOptions): Promise<string> {
  const { w, h } = dimensions(opts.frameEnabled);
  const safe = text.length > 0 ? text : " ";

  const innerSvg = await QRCode.toString(safe, {
    type: "svg",
    width: QR_PX,
    margin: 0,
    errorCorrectionLevel: opts.ecl,
    color: { dark: opts.fgColor, light: "#00000000" },
  });

  const viewBoxMatch = innerSvg.match(/viewBox="([^"]+)"/);
  const viewBox = viewBoxMatch ? viewBoxMatch[1] : `0 0 ${QR_PX} ${QR_PX}`;

  const nested = innerSvg
    .replace(/<\?xml[^?]*\?>/, "")
    .replace(
      /<svg[^>]*>/,
      `<svg x="${PADDING}" y="${PADDING}" width="${QR_PX}" height="${QR_PX}" viewBox="${viewBox}" preserveAspectRatio="xMidYMid meet" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">`,
    )
    .trim();

  const frameTextSvg = opts.frameEnabled
    ? `<rect x="${PADDING}" y="${PADDING + QR_PX + 8}" width="${QR_PX}" height="${FRAME_H - 8}" rx="14" ry="14" fill="${opts.frameBgColor}"/>
       <text x="${w / 2}" y="${PADDING + QR_PX + 8 + (FRAME_H - 8) / 2}" font-family="Inter, system-ui, sans-serif" font-size="${FONT_SIZE}" font-weight="700" fill="${opts.frameColor}" text-anchor="middle" dominant-baseline="central" letter-spacing="2">${escapeXml(opts.frameText)}</text>`
    : "";

  let logoSvg = "";
  if (opts.logo.src) {
    const ratio = Math.min(0.3, Math.max(0.1, opts.logo.sizeRatio));
    const logoSize = Math.round(QR_PX * ratio);
    const padPx = opts.logo.padded ? Math.round(logoSize * 0.12) : 0;
    const boxSize = logoSize + padPx * 2;
    const boxX = PADDING + (QR_PX - boxSize) / 2;
    const boxY = PADDING + (QR_PX - boxSize) / 2;
    const imgX = boxX + padPx;
    const imgY = boxY + padPx;
    const bgRect = opts.logo.padded
      ? `<rect x="${boxX}" y="${boxY}" width="${boxSize}" height="${boxSize}" rx="${Math.round(boxSize * 0.18)}" ry="${Math.round(boxSize * 0.18)}" fill="${opts.bgColor}"/>`
      : "";
    logoSvg = `${bgRect}<image href="${opts.logo.src}" x="${imgX}" y="${imgY}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet"/>`;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" rx="28" ry="28" fill="${opts.bgColor}"/>
  ${nested}
  ${logoSvg}
  ${frameTextSvg}
</svg>`;
}

export async function buildPngDataUrl(text: string, opts: BuildOptions): Promise<string> {
  const { w, h } = dimensions(opts.frameEnabled);
  const scale = 2; // for crispness
  const canvas = document.createElement("canvas");
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  ctx.scale(scale, scale);

  // Background with rounded corners
  roundedRect(ctx, 0, 0, w, h, 28);
  ctx.fillStyle = opts.bgColor;
  ctx.fill();

  // QR
  const qrCanvas = document.createElement("canvas");
  await QRCode.toCanvas(qrCanvas, text.length > 0 ? text : " ", {
    width: QR_PX,
    margin: 0,
    errorCorrectionLevel: opts.ecl,
    color: { dark: opts.fgColor, light: "#00000000" },
  });
  ctx.drawImage(qrCanvas, PADDING, PADDING, QR_PX, QR_PX);

  // Logo (drawn over QR, before frame)
  if (opts.logo.src) {
    const ratio = Math.min(0.3, Math.max(0.1, opts.logo.sizeRatio));
    const logoSize = Math.round(QR_PX * ratio);
    const padPx = opts.logo.padded ? Math.round(logoSize * 0.12) : 0;
    const boxSize = logoSize + padPx * 2;
    const boxX = PADDING + (QR_PX - boxSize) / 2;
    const boxY = PADDING + (QR_PX - boxSize) / 2;
    const img = await loadImage(opts.logo.src);
    if (opts.logo.padded) {
      roundedRect(ctx, boxX, boxY, boxSize, boxSize, Math.round(boxSize * 0.18));
      ctx.fillStyle = opts.bgColor;
      ctx.fill();
    }
    ctx.drawImage(img, boxX + padPx, boxY + padPx, logoSize, logoSize);
  }

  // Frame text
  if (opts.frameEnabled) {
    const fx = PADDING;
    const fy = PADDING + QR_PX + 8;
    const fw = QR_PX;
    const fh = FRAME_H - 8;
    roundedRect(ctx, fx, fy, fw, fh, 14);
    ctx.fillStyle = opts.frameBgColor;
    ctx.fill();
    ctx.fillStyle = opts.frameColor;
    ctx.font = `700 ${FONT_SIZE}px Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(opts.frameText, w / 2, fy + fh / 2);
  }

  return canvas.toDataURL("image/png");
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
