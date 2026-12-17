"use client";

import { useState } from "react";
import { cultivationClient } from "@/lib/cultivation/client";
import type { AgriculturalInput, BiologicalLevel, InputCategory } from "@/lib/cultivation/types";
import { inputCategoryLabels } from "./labels";

const fieldClass = "mt-1 h-10 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm text-neutral-950";
const choices: InputCategory[] = [
  "ORGANIC_FERTILIZER", "MICROBIAL_FERTILIZER", "CHEMICAL_FERTILIZER", "SOIL_CONDITIONER",
  "BIOLOGICAL_CONTROL", "BOTANICAL_PRODUCT", "CHEMICAL_PESTICIDE", "OTHER",
];

const catalogLevel = (category: InputCategory): BiologicalLevel =>
  category === "CHEMICAL_PESTICIDE" ? "CHEMICAL"
    : ["BIOLOGICAL_CONTROL", "ORGANIC_FERTILIZER", "MICROBIAL_FERTILIZER"].includes(category) ? "BIOLOGICAL" : "UNKNOWN";

/**
 * Adds a supply. `catalog` (administrators) writes to the shared list; otherwise it is the user's own record.
 * Not a <form>: it is also used inside other forms.
 */
export function SupplyForm({ catalog = false, initialCategory = "ORGANIC_FERTILIZER", onSaved, onCancel }: {
  catalog?: boolean;
  initialCategory?: InputCategory;
  onSaved: (input: AgriculturalInput) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState({ productName: "", category: initialCategory, unit: "", phi: "", ingredients: "", registrationNumber: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const isPesticide = draft.category === "CHEMICAL_PESTICIDE";

  const save = async () => {
    const phi = draft.phi.trim() ? Number(draft.phi) : undefined;
    if (!draft.productName.trim()) return setError("Vui lòng nhập tên vật tư.");
    if (isPesticide && phi === undefined) return setError("Thuốc hóa học cần số ngày cách ly ghi trên nhãn.");
    if (phi !== undefined && (!Number.isInteger(phi) || phi < 0 || phi > 730)) return setError("Số ngày cách ly phải từ 0 đến 730.");
    setError("");
    setSaving(true);
    const body = {
      productName: draft.productName.trim(),
      category: draft.category,
      unit: draft.unit.trim() || undefined,
      registrationNumber: draft.registrationNumber.trim() || undefined,
      preHarvestIntervalDays: phi,
      activeIngredients: draft.ingredients.split(",").map((name) => name.trim()).filter(Boolean)
        .map((name) => ({ code: name.toLocaleUpperCase("vi").replace(/\s+/g, "_"), name })),
    };
    try {
      onSaved(catalog
        ? await cultivationClient.createAgriculturalInput({
          ...body, code: `INPUT-${Date.now()}`, biologicalLevel: catalogLevel(draft.category), status: "VERIFIED", applicableCrops: ["DURIAN"],
        })
        : await cultivationClient.createUserRecordedInput({ ...body, source: "MANUAL" }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Không thể lưu vật tư.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-3 rounded-2xl border border-[#2E5A44]/30 bg-[#f6faf6] p-3 text-sm">
      <b>{catalog ? "Thêm vật tư vào danh mục chung" : "Ghi vật tư mới của bạn"}</b>
      {catalog ? null : <p className="text-xs text-neutral-600">Nhập đúng thông tin trên bao bì. Vật tư này được đánh dấu là do bạn tự ghi, chưa được quản trị viên xác minh.</p>}
      <label>Tên vật tư *<input maxLength={200} className={fieldClass} value={draft.productName} onChange={(event) => setDraft({ ...draft, productName: event.target.value })} /></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>Loại vật tư<select className={fieldClass} value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value as InputCategory })}>{choices.map((item) => <option key={item} value={item}>{inputCategoryLabels[item]}</option>)}</select></label>
        <label>Đơn vị dùng<input maxLength={30} placeholder="kg, lít, ml..." className={fieldClass} value={draft.unit} onChange={(event) => setDraft({ ...draft, unit: event.target.value })} /></label>
        <label>Số ngày cách ly{isPesticide ? " *" : ""}<input type="number" min="0" max="730" className={fieldClass} value={draft.phi} onChange={(event) => setDraft({ ...draft, phi: event.target.value })} /></label>
        <label>Số đăng ký<input maxLength={100} className={fieldClass} value={draft.registrationNumber} onChange={(event) => setDraft({ ...draft, registrationNumber: event.target.value })} /></label>
      </div>
      <label>Hoạt chất (cách nhau bằng dấu phẩy)<input maxLength={500} className={fieldClass} value={draft.ingredients} onChange={(event) => setDraft({ ...draft, ingredients: event.target.value })} /></label>
      {error ? <p role="alert" className="text-xs font-semibold text-red-700!">{error}</p> : null}
      <div className="flex gap-2">
        <button type="button" disabled={saving} onClick={() => void save()} className="rounded-xl bg-[#2E5A44] px-4 py-2 text-xs font-bold text-white disabled:opacity-60">{saving ? "Đang lưu..." : "Lưu vật tư"}</button>
        <button type="button" disabled={saving} onClick={onCancel} className="rounded-xl border border-neutral-300 bg-white px-4 py-2 text-xs font-bold">Hủy</button>
      </div>
    </div>
  );
}
