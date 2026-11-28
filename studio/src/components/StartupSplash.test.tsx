// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { StartupSplash, type StartupState } from "./StartupSplash";

afterEach(cleanup);

it("shows real startup steps and explains browser-preview limitations", () => {
  const state: StartupState = {
    steps: { workspace: "done", plugins: "done", toolchain: "skipped" },
    warning: null, canContinue: false,
  };
  render(<StartupSplash state={state} onContinue={() => undefined}/>);
  expect(screen.getByText("Built for Everyone")).toBeTruthy();
  expect(screen.getByText("Build tools are checked in the desktop app.")).toBeTruthy();
  expect(screen.getByLabelText("Desktop only")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Open Studio" })).toBeNull();
});

it("offers a way into Studio when a check needs attention", () => {
  const onContinue = vi.fn();
  render(<StartupSplash state={{
    steps: { workspace: "done", plugins: "warning", toolchain: "done" },
    warning: "One plugin needs attention.", canContinue: true,
  }} onContinue={onContinue}/>);
  expect(screen.getByRole("alert").textContent).toContain("One plugin needs attention.");
  fireEvent.click(screen.getByRole("button", { name: "Open Studio" }));
  expect(onContinue).toHaveBeenCalledOnce();
});
