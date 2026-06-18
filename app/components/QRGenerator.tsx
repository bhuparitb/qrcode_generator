"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  buildPngDataUrl,
  buildSvg,
  ContentData,
  ContentType,
  defaultContentData,
  encodeContent,
  ErrorCorrectionLevel,
} from "../lib/qr";
import ContentForm from "./ContentForm";

const TABS: { value: ContentType; label: string; icon: string }[] = [
  { value: "url", label: "URL", icon: "🔗" },
  { value: "text", label: "Text", icon: "📝" },
  { value: "wifi", label: "WiFi", icon: "📶" },
  { value: "vcard", label: "vCard", icon: "👤" },
];

interface Preset {
  name: string;
  fg: string;
  bg: string;
  frameFg: string;
  frameBg: string;
}

const PRESETS: Preset[] = [
  { name: "Sunset", fg: "#7c2d12", bg: "#fff7ed", frameFg: "#ffffff", frameBg: "#f97316" },
  { name: "Bubblegum", fg: "#831843", bg: "#fdf2f8", frameFg: "#ffffff", frameBg: "#ec4899" },
  { name: "Ocean", fg: "#0c4a6e", bg: "#f0f9ff", frameFg: "#ffffff", frameBg: "#0ea5e9" },
  { name: "Forest", fg: "#14532d", bg: "#f0fdf4", frameFg: "#ffffff", frameBg: "#22c55e" },
  { name: "Royal", fg: "#3b0764", bg: "#faf5ff", frameFg: "#ffffff", frameBg: "#8b5cf6" },
  { name: "Mono", fg: "#0f172a", bg: "#ffffff", frameFg: "#ffffff", frameBg: "#0f172a" },
];

type Theme = "light" | "dark";

export default function QRGenerator() {
  const [theme, setTheme] = useState<Theme>("dark");
  const [type, setType] = useState<ContentType>("url");
  const [data, setData] = useState<ContentData>(defaultContentData);
  const [fgColor, setFgColor] = useState("#3b0764");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [ecl, setEcl] = useState<ErrorCorrectionLevel>("M");
  const [frameEnabled, setFrameEnabled] = useState(true);
  const [frameText, setFrameText] = useState("SCAN ME");
  const [frameColor, setFrameColor] = useState("#ffffff");
  const [frameBgColor, setFrameBgColor] = useState("#8b5cf6");
  const [logoSrc, setLogoSrc] = useState<string | null>(null);
  const [logoSize, setLogoSize] = useState(0.22);
  const [logoPadded, setLogoPadded] = useState(true);
  const [svgMarkup, setSvgMarkup] = useState("");

  useEffect(() => {
    const stored = (typeof window !== "undefined" && localStorage.getItem("theme")) as Theme | null;
    setTheme(stored ?? "dark");
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
    try {
      localStorage.setItem("theme", theme);
    } catch {}
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

  const updateData = useCallback(
    <K extends ContentType>(key: K, patch: Partial<ContentData[K]>) => {
      setData((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }));
    },
    [],
  );

  const text = useMemo(() => encodeContent(type, data), [type, data]);

  const buildOpts = useMemo(
    () => ({
      fgColor,
      bgColor,
      ecl,
      frameEnabled,
      frameText,
      frameColor,
      frameBgColor,
      logo: { src: logoSrc, sizeRatio: logoSize, padded: logoPadded },
    }),
    [fgColor, bgColor, ecl, frameEnabled, frameText, frameColor, frameBgColor, logoSrc, logoSize, logoPadded],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const svg = await buildSvg(text, buildOpts);
        if (!cancelled) setSvgMarkup(svg);
      } catch (e) {
        if (!cancelled) setSvgMarkup("");
        console.error(e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [text, buildOpts]);

  const applyPreset = (p: Preset) => {
    setFgColor(p.fg);
    setBgColor(p.bg);
    setFrameColor(p.frameFg);
    setFrameBgColor(p.frameBg);
  };

  const handleLogoUpload = (file: File | null) => {
    if (!file) {
      setLogoSrc(null);
      return;
    }
    if (!file.type.startsWith("image/")) {
      alert("กรุณาเลือกไฟล์รูปภาพ");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      alert("ไฟล์ใหญ่เกินไป (จำกัด 2MB)");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setLogoSrc(reader.result as string);
      setEcl("H");
    };
    reader.readAsDataURL(file);
  };

  const downloadPng = useCallback(async () => {
    try {
      const url = await buildPngDataUrl(text, buildOpts);
      triggerDownload(url, "qrcode.png");
    } catch (e) {
      console.error(e);
      alert("เกิดข้อผิดพลาดในการสร้าง PNG");
    }
  }, [text, buildOpts]);

  const downloadSvg = useCallback(() => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, "qrcode.svg");
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [svgMarkup]);

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-12">
      <div className="mx-auto max-w-6xl">
        <header className="relative mb-6 text-center sm:mb-10">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-full bg-white/80 text-xl shadow-lg ring-1 ring-white/60 backdrop-blur transition hover:-translate-y-0.5 hover:shadow-xl dark:bg-slate-800/80 dark:ring-slate-700"
          >
            <span className="block dark:hidden">🌙</span>
            <span className="hidden dark:block">☀️</span>
          </button>
          <h1 className="bg-gradient-to-r from-pink-500 via-fuchsia-500 to-indigo-500 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl lg:text-6xl dark:from-pink-400 dark:via-fuchsia-400 dark:to-indigo-400">
            QR Code Generator
          </h1>
          <p className="mt-2 text-sm text-slate-700 sm:text-base dark:text-slate-300">
            สร้าง QR สวย ๆ ได้ในไม่กี่คลิก · URL · Text · WiFi · vCard
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-5">
          {/* Controls */}
          <section className="space-y-6 rounded-3xl bg-white/85 p-5 shadow-xl ring-1 ring-white/60 backdrop-blur sm:p-6 lg:col-span-3 dark:bg-slate-900/70 dark:ring-slate-800/80">
            <div className="flex flex-wrap gap-2">
              {TABS.map((tab) => {
                const active = type === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setType(tab.value)}
                    className={
                      "rounded-full px-4 py-2 text-sm font-semibold transition " +
                      (active
                        ? "bg-gradient-to-r from-pink-500 to-indigo-500 text-white shadow-lg shadow-fuchsia-200 scale-105 dark:shadow-fuchsia-900/50"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700")
                    }
                  >
                    <span className="mr-1">{tab.icon}</span>
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <ContentForm type={type} data={data} updateData={updateData} />

            <div className="grid gap-4 sm:grid-cols-2">
              <ColorField label="สี QR (Foreground)" value={fgColor} onChange={setFgColor} />
              <ColorField label="สีพื้นหลัง (Background)" value={bgColor} onChange={setBgColor} />
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                Error Correction Level
              </label>
              <select
                value={ecl}
                onChange={(e) => setEcl(e.target.value as ErrorCorrectionLevel)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="L">L · กู้คืนได้ ~7% (เล็กสุด)</option>
                <option value="M">M · กู้คืนได้ ~15%</option>
                <option value="Q">Q · กู้คืนได้ ~25%</option>
                <option value="H">H · กู้คืนได้ ~30% (ดีสุด)</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">
                Color Presets 🎨
              </label>
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => applyPreset(p)}
                    className="group flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <span className="flex">
                      <span className="h-4 w-4 rounded-l-full" style={{ background: p.fg }} />
                      <span className="h-4 w-4" style={{ background: p.bg }} />
                      <span className="h-4 w-4 rounded-r-full" style={{ background: p.frameBg }} />
                    </span>
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 rounded-2xl bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 p-4 ring-1 ring-orange-100 dark:from-amber-950/40 dark:via-orange-950/40 dark:to-rose-950/40 dark:ring-orange-900/40">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  🖼️ Logo ตรงกลาง QR
                </span>
                {logoSrc && (
                  <button
                    type="button"
                    onClick={() => setLogoSrc(null)}
                    className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-200 dark:bg-rose-900/50 dark:text-rose-200 dark:hover:bg-rose-900/70"
                  >
                    ลบ Logo
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="cursor-pointer rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 px-4 py-2 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg">
                  {logoSrc ? "เปลี่ยนรูป" : "เลือกรูป Logo"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleLogoUpload(e.target.files?.[0] ?? null)}
                  />
                </label>
                {logoSrc && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoSrc}
                    alt="logo preview"
                    className="h-12 w-12 rounded-lg border border-white/80 object-contain shadow-sm dark:border-slate-700"
                  />
                )}
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  PNG / JPG / SVG (≤ 2MB)
                </span>
              </div>

              {logoSrc && (
                <div className="space-y-2">
                  <label className="block">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                      <span>ขนาด Logo</span>
                      <span className="font-mono text-slate-500 dark:text-slate-400">
                        {Math.round(logoSize * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={30}
                      value={Math.round(logoSize * 100)}
                      onChange={(e) => setLogoSize(Number(e.target.value) / 100)}
                      className="mt-1 w-full accent-orange-500"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={logoPadded}
                      onChange={(e) => setLogoPadded(e.target.checked)}
                      className="h-4 w-4 accent-orange-500"
                    />
                    เพิ่มขอบสีพื้นหลังรอบ Logo (สแกนติดง่ายขึ้น)
                  </label>
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-2xl bg-gradient-to-br from-pink-50 via-fuchsia-50 to-indigo-50 p-4 ring-1 ring-fuchsia-100 dark:from-pink-950/40 dark:via-fuchsia-950/40 dark:to-indigo-950/40 dark:ring-fuchsia-900/40">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={frameEnabled}
                  onChange={(e) => setFrameEnabled(e.target.checked)}
                  className="h-5 w-5 accent-fuchsia-500"
                />
                <span className="font-semibold text-slate-800 dark:text-slate-100">Frame Text รอบ QR</span>
              </label>

              {frameEnabled && (
                <div className="space-y-3">
                  <input
                    value={frameText}
                    onChange={(e) => setFrameText(e.target.value)}
                    placeholder="เช่น SCAN ME"
                    maxLength={30}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none transition focus:border-fuchsia-400 focus:ring-2 focus:ring-fuchsia-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <ColorField label="สีตัวอักษร" value={frameColor} onChange={setFrameColor} compact />
                    <ColorField label="สีพื้น Frame" value={frameBgColor} onChange={setFrameBgColor} compact />
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Preview */}
          <section className="space-y-4 lg:col-span-2">
            <div className="rounded-3xl bg-white/85 p-5 shadow-xl ring-1 ring-white/60 backdrop-blur sm:p-6 dark:bg-slate-900/70 dark:ring-slate-800/80">
              <div className="qr-preview mx-auto w-full max-w-xs sm:max-w-sm">
                {svgMarkup ? (
                  <div dangerouslySetInnerHTML={{ __html: svgMarkup }} />
                ) : (
                  <div className="aspect-square animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={downloadPng}
                className="rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-200 transition hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0"
              >
                ⬇ Download PNG
              </button>
              <button
                type="button"
                onClick={downloadSvg}
                className="rounded-2xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-200 transition hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0"
              >
                ⬇ Download SVG
              </button>
            </div>

            <div className="rounded-2xl bg-white/70 p-4 text-xs text-slate-600 ring-1 ring-white/60 backdrop-blur dark:bg-slate-900/60 dark:text-slate-300 dark:ring-slate-800/80">
              <p className="font-semibold text-slate-700 dark:text-slate-200">💡 Tips</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                <li>ใส่ logo? เลือก ECL = H เพื่อเผื่อพื้นที่กู้คืน</li>
                <li>สีพื้น/หน้าต้องคอนทราสต์พอ สแกนถึงจะติด</li>
                <li>WiFi รหัสผ่านจะถูก escape ให้อัตโนมัติ</li>
              </ul>
            </div>
          </section>
        </div>

        <footer className="mt-10 text-center text-xs text-slate-600 dark:text-slate-400">
          Built with Next.js · qrcode · Tailwind CSS
        </footer>
      </div>
    </main>
  );
}

function ColorField({
  label,
  value,
  onChange,
  compact,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  compact?: boolean;
}) {
  return (
    <label className="block">
      <span
        className={
          "mb-1 block font-semibold text-slate-700 dark:text-slate-200 " +
          (compact ? "text-xs" : "text-sm")
        }
      >
        {label}
      </span>
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-1 shadow-sm focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:focus-within:border-indigo-400 dark:focus-within:ring-indigo-900/40">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-12 cursor-pointer rounded-md border-0 bg-transparent p-0"
          aria-label={label}
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent text-sm font-mono uppercase outline-none text-slate-800 dark:text-slate-100"
          maxLength={9}
          spellCheck={false}
        />
      </div>
    </label>
  );
}

function triggerDownload(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
