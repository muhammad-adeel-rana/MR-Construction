import { test, expect } from "vitest";
import { estimate, progress, projectScope, privileged } from "../../logic";
const rate = {
  marla: "225",
  low: "1.01",
  high: "2",
  interior: "0.5",
  design: "0.25",
  contingency: "10",
};
test("covered area and selected services counted once", () => {
  expect(estimate(rate, 100, 1, "kanal", true, false)).toEqual({
    base: ["101.00", "200.00"],
    extras: "25.00",
    total: ["138.60", "247.50"],
    plotFeet: "4500",
  });
  expect(estimate(rate, 100, 2, "yd²", false, false).plotFeet).toBe("18");
  expect(() => estimate(rate, -1, 1, "ft²", true, true)).toThrow();
});
test("incomplete milestones never imply completion", () => {
  expect(progress([])).toBeNull();
  expect(progress([{ weight: 80, progress: 100 }])).toBeNull();
  expect(
    progress([
      { weight: 80, progress: 100 },
      { weight: 20, progress: 50 },
    ]),
  ).toBe(90);
});
test("access defaults to denied", () => {
  for (const role of ["PROJECT_MANAGER", "CLIENT"])
    expect(projectScope({ role, id: "a" })).toEqual({
      assignments: { some: { userId: "a" } },
    });
  expect(() => projectScope({ role: "CONTENT_EDITOR", id: "a" })).toThrow();
  expect(privileged("CLIENT")).toBe(false);
});
