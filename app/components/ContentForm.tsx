"use client";

import { ContentData, ContentType } from "../lib/qr";

interface Props {
  type: ContentType;
  data: ContentData;
  updateData: <K extends ContentType>(key: K, patch: Partial<ContentData[K]>) => void;
}

export default function ContentForm({ type, data, updateData }: Props) {
  if (type === "url") {
    return (
      <Field label="URL" hint="ลิงก์เว็บที่ผู้ใช้สแกนแล้วจะไป">
        <input
          type="url"
          value={data.url.url}
          onChange={(e) => updateData("url", { url: e.target.value })}
          placeholder="https://example.com"
          className={inputClass}
        />
      </Field>
    );
  }

  if (type === "text") {
    return (
      <Field label="Text" hint="ข้อความใด ๆ ก็ได้">
        <textarea
          value={data.text.text}
          onChange={(e) => updateData("text", { text: e.target.value })}
          placeholder="พิมพ์ข้อความที่นี่..."
          rows={4}
          className={inputClass + " resize-none"}
        />
      </Field>
    );
  }

  if (type === "wifi") {
    const w = data.wifi;
    return (
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="SSID (ชื่อเครือข่าย)">
            <input
              value={w.ssid}
              onChange={(e) => updateData("wifi", { ssid: e.target.value })}
              placeholder="MyWiFi"
              className={inputClass}
            />
          </Field>
          <Field label="ประเภทการเข้ารหัส">
            <select
              value={w.encryption}
              onChange={(e) =>
                updateData("wifi", { encryption: e.target.value as "WPA" | "WEP" | "nopass" })
              }
              className={inputClass}
            >
              <option value="WPA">WPA / WPA2 / WPA3</option>
              <option value="WEP">WEP</option>
              <option value="nopass">ไม่มีรหัส</option>
            </select>
          </Field>
        </div>
        {w.encryption !== "nopass" && (
          <Field label="รหัสผ่าน">
            <input
              type="text"
              value={w.password}
              onChange={(e) => updateData("wifi", { password: e.target.value })}
              placeholder="••••••••"
              className={inputClass}
            />
          </Field>
        )}
        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={w.hidden}
            onChange={(e) => updateData("wifi", { hidden: e.target.checked })}
            className="h-4 w-4 accent-fuchsia-500"
          />
          เครือข่ายซ่อนอยู่ (Hidden SSID)
        </label>
      </div>
    );
  }

  // vcard
  const v = data.vcard;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="ชื่อ">
        <input
          value={v.firstName}
          onChange={(e) => updateData("vcard", { firstName: e.target.value })}
          className={inputClass}
        />
      </Field>
      <Field label="นามสกุล">
        <input
          value={v.lastName}
          onChange={(e) => updateData("vcard", { lastName: e.target.value })}
          className={inputClass}
        />
      </Field>
      <Field label="ตำแหน่ง">
        <input
          value={v.title}
          onChange={(e) => updateData("vcard", { title: e.target.value })}
          className={inputClass}
        />
      </Field>
      <Field label="องค์กร">
        <input
          value={v.org}
          onChange={(e) => updateData("vcard", { org: e.target.value })}
          className={inputClass}
        />
      </Field>
      <Field label="เบอร์โทร">
        <input
          type="tel"
          value={v.phone}
          onChange={(e) => updateData("vcard", { phone: e.target.value })}
          placeholder="+66..."
          className={inputClass}
        />
      </Field>
      <Field label="อีเมล">
        <input
          type="email"
          value={v.email}
          onChange={(e) => updateData("vcard", { email: e.target.value })}
          className={inputClass}
        />
      </Field>
      <div className="sm:col-span-2">
        <Field label="เว็บไซต์">
          <input
            type="url"
            value={v.url}
            onChange={(e) => updateData("vcard", { url: e.target.value })}
            placeholder="https://..."
            className={inputClass}
          />
        </Field>
      </div>
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:ring-indigo-900/40";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-200">
        {label}
      </span>
      {children}
      {hint && (
        <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{hint}</span>
      )}
    </label>
  );
}
