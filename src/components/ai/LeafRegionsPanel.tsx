"use client";

import { Scan } from "lucide-react";
import type { LeafRegion } from "@/lib/ai/types";

const LABELS: Record<string, string> = {
  ALGAL_LEAF_SPOT: "Đốm rong tảo",
  ALLOCARIDARA_ATTACK: "Sâu Allocaridara",
  HEALTHY_LEAF: "Lá khỏe",
  LEAF_BLIGHT: "Cháy lá",
  PHOMOPSIS_LEAF_SPOT: "Đốm lá Phomopsis",
};

const pct = (value: number, total: number) => `${Math.max(0, Math.min(100, (value / total) * 100))}%`;

/**
 * Shows which leaves the YOLOv11 detector cut out of the photo: numbered boxes on the original image and one
 * cropped tile per leaf with its own diagnosis. Boxes are in original-image pixels, so they are drawn in percent.
 */
export function LeafRegionsPanel({ imageUrl, regions, width, height }: {
  imageUrl: string | null;
  regions: LeafRegion[];
  width?: number | null;
  height?: number | null;
}) {
  if (!imageUrl || !width || !height || regions.length === 0) return null;
  return (
    <section className="rounded-[24px] border border-[#e3eae3] bg-white p-5">
      <h3 className="flex items-center gap-2 text-[14px] font-extrabold text-neutral-900">
        <Scan size={16} className="text-[#2E5A44]" />
        YOLOv11 đã tìm thấy {regions.filter((region) => region.detectorConfidence > 0).length} lá trong ảnh
      </h3>
      <p className="mt-1 text-[12px] text-neutral-500">
        Mỗi khung là một lá được cắt ra và phân tích riêng.{regions.some((region) => region.detectorConfidence <= 0) ? " Khung \"vùng quét bổ sung\" là vùng AI quét thêm để không bỏ sót lá bệnh." : ""}
      </p>

      <div className="relative mt-4 overflow-hidden rounded-2xl bg-[#f3f6f3]">
        {/* eslint-disable-next-line @next/next/no-img-element -- blob/presigned URL, sized by its own aspect ratio */}
        <img src={imageUrl} alt="Ảnh gốc với các lá được phát hiện" className="block h-auto w-full" />
        {regions.map((region, index) => (
          <div
            key={`${region.left}-${region.top}-${index}`}
            className={`absolute rounded-md border-2 ${region.label === "HEALTHY_LEAF" ? "border-emerald-400" : "border-amber-400"}`}
            style={{
              left: pct(region.left, width),
              top: pct(region.top, height),
              width: pct(region.right - region.left, width),
              height: pct(region.bottom - region.top, height),
            }}
          >
            <span className={`absolute -top-0.5 left-0 -translate-y-full rounded-t-md px-1.5 py-0.5 text-[11px] font-extrabold text-white ${region.label === "HEALTHY_LEAF" ? "bg-emerald-500" : "bg-amber-500"}`}>
              {index + 1}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {regions.map((region, index) => {
          const w = region.right - region.left;
          const h = region.bottom - region.top;
          return (
            <figure key={`tile-${index}`} className="overflow-hidden rounded-xl border border-[#e3eae3]">
              <div
                role="img"
                aria-label={`Lá số ${index + 1}`}
                className="w-full bg-no-repeat"
                style={{
                  aspectRatio: `${w} / ${h}`,
                  backgroundImage: `url("${imageUrl}")`,
                  backgroundSize: `${(width / w) * 100}% ${(height / h) * 100}%`,
                  backgroundPosition: `${width === w ? 0 : (region.left / (width - w)) * 100}% ${height === h ? 0 : (region.top / (height - h)) * 100}%`,
                }}
              />
              <figcaption className="space-y-0.5 p-2 text-[11px]">
                <b className="block text-neutral-900">Lá {index + 1}: {LABELS[region.label] ?? region.label}</b>
                <span className="block text-neutral-500">Độ tin cậy {region.confidence.toFixed(1)}% · {region.detectorConfidence > 0 ? `nhận diện lá ${region.detectorConfidence.toFixed(0)}%` : "vùng quét bổ sung"}</span>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}
