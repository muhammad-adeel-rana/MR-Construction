import Decimal from "decimal.js";
export function progress(rows: { weight: number; progress: number }[]) {
  return rows.some(
    (x) => x.weight <= 0 || x.progress < 0 || x.progress > 100,
  ) || rows.reduce((s, x) => s + x.weight, 0) !== 100
    ? null
    : rows.reduce((s, x) => s + x.progress * x.weight, 0) / 100;
}
export type Pricing = {
  low: string;
  high: string;
  marla: string;
  design: string;
  interior: string;
  contingency: string;
};
export function estimate(
  rate: Pricing,
  area: number,
  plot: number,
  unit: string,
  design: boolean,
  interior: boolean,
) {
  if (!(area > 0 && area <= 1e7 && plot > 0 && plot <= 1e7))
    throw Error("Invalid area");
  const add = new Decimal(design ? rate.design : 0)
    .plus(interior ? rate.interior : 0)
    .mul(area);
  const base = [rate.low, rate.high].map((x) => new Decimal(x).mul(area));
  const total = base.map((x) =>
    x.plus(add).mul(new Decimal(rate.contingency).div(100).plus(1)).toFixed(2),
  );
  return {
    base: base.map((x) => x.toFixed(2)),
    extras: add.toFixed(2),
    total,
    plotFeet: new Decimal(plot)
      .mul(
        unit === "yd²"
          ? 9
          : unit === "ft²"
            ? 1
            : new Decimal(rate.marla).mul(unit === "kanal" ? 20 : 1),
      )
      .toString(),
  };
}
export const privileged = (role?: string) =>
  role === "SUPER_ADMIN" || role === "ADMIN";
export function projectScope(user: { role: string; id: string }) {
  if (privileged(user.role)) return {};
  if (!["PROJECT_MANAGER", "CLIENT"].includes(user.role))
    throw Error("Forbidden");
  return { assignments: { some: { userId: user.id } } };
}
export const stages = [
  "New",
  "Under review",
  "Contacted",
  "Quotation prepared",
  "Quotation sent",
  "Accepted",
  "Rejected",
  "Closed",
] as const;
export const statuses = [
  "Planning",
  "In progress",
  "Completed",
  "On hold",
  "Archived",
] as const;
