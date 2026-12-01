"use client";
import QRCode from "qrcode";
import { readableOn } from "@/lib/content/colors";

/** Builds a printable "scan to visit" poster PNG with the site's colours. */
export async function makeQrPoster({ url, name, primary }: { url: string; name: string; primary: string }): Promise<string> {
  const width = 1200;
  const height = 1560;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  const ink = readableOn(primary);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  // Header band
  ctx.fillStyle = primary;
  roundRect(ctx, 40, 40, width - 80, 360, 48);
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.font = "800 92px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(fit(ctx, name, width - 180), width / 2, 230);
  ctx.font = "600 44px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.globalAlpha = 0.85;
  ctx.fillText("Scan to visit our website", width / 2, 320);
  ctx.globalAlpha = 1;

  // QR code
  const qr = document.createElement("canvas");
  await QRCode.toCanvas(qr, url, { width: 820, margin: 1, errorCorrectionLevel: "M", color: { dark: "#14121F", light: "#FFFFFF" } });
  ctx.drawImage(qr, (width - 820) / 2, 460);

  // URL + footer
  ctx.fillStyle = "#14121F";
  ctx.font = "700 46px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText(fit(ctx, url.replace(/^https?:\/\//, ""), width - 120), width / 2, 1380);
  ctx.fillStyle = "#6f6c84";
  ctx.font = "500 32px system-ui, -apple-system, 'Segoe UI', sans-serif";
  ctx.fillText("✦ Made with SiteCraft AI", width / 2, 1480);

  return canvas.toDataURL("image/png");
}

export function qrDataUrl(url: string) {
  return QRCode.toDataURL(url, { width: 480, margin: 1, color: { dark: "#14121F", light: "#FFFFFF" } });
}

function fit(ctx: CanvasRenderingContext2D, text: string, max: number) {
  if (ctx.measureText(text).width <= max) return text;
  let cut = text;
  while (cut.length > 3 && ctx.measureText(`${cut}…`).width > max) cut = cut.slice(0, -1);
  return `${cut}…`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
