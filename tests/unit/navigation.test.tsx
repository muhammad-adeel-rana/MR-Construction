// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect } from "vitest";
import Header from "../../components/Header";
test("service menu supports Escape", () => {
  render(
    <Header services={[["residential", "Residential"]]} path="" ur={false} />,
  );
  const button = screen.getByRole("button", { name: "Services menu" });
  fireEvent.click(button);
  expect(screen.getByText("Residential").getAttribute("href")).toBe(
    "/en/services/residential",
  );
  fireEvent.keyDown(window, { key: "Escape" });
  expect(button.getAttribute("aria-expanded")).toBe("false");
});
