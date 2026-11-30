import { farmZoneClient } from "./client";
import type { CanonicalCultivationZone } from "./types";
import { treeClient } from "@/lib/trees/client";
import type { TreeSummary } from "@/lib/trees/types";

export interface GardenZone extends CanonicalCultivationZone {
  currentTreeCount: number;
  variety: string;
  /** From the zone's agronomy profile ("YYYY-MM-DD"), or null when the farmer never entered it. */
  plantingDate: string | null;
  growthStage: string | null;
  areaValue: number | null;
  areaUnit: "SQUARE_METER";
  trees: TreeSummary[];
}

export async function enrichGardenZone(zone: CanonicalCultivationZone): Promise<GardenZone> {
  const [detail, trees] = await Promise.all([treeClient.getZone(zone.id), treeClient.listTrees(zone.id)]);
  if (detail.id !== zone.id || detail.farmId !== zone.farmId || !Array.isArray(trees)) {
    throw new Error("Dữ liệu khu canh tác chưa đồng bộ. Vui lòng tải lại.");
  }
  const active = trees.filter(tree => tree.status !== "REMOVED");
  if (detail.activeTreeCount !== active.length) {
    throw new Error("Số cây chưa đồng bộ. Vui lòng tải lại.");
  }
  // Stage and planting date come from the zone's agronomy profile; tree count and varieties from the tree map.
  const agronomy = zone.agronomy ?? null;
  return { ...zone, currentTreeCount: active.length, trees: active,
    variety: [...new Set(active.map(tree => tree.variety).filter(Boolean))].join(", ") || agronomy?.variety || "",
    plantingDate: agronomy?.plantingDate ?? null, growthStage: agronomy?.growthStage ?? null,
    areaValue: zone.areaSquareMeters ?? null, areaUnit: "SQUARE_METER" };
}

export async function loadGardenCatalog() {
  const farms = await farmZoneClient.listFarms();
  const zones = await Promise.all(farms.flatMap(farm => (farm.zones ?? []).map(zone =>
    enrichGardenZone({ ...zone, farmId: farm.id, farmName: farm.name ?? farm.id }))));
  return { farms, zones };
}
