// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bridge } from "../lib/bridge";
import { useWorkbench } from "../store/workbench";
import { WelcomeView } from "./WorkbenchViews";

beforeEach(() => {
  useWorkbench.setState({ root: "Browser preview", project: "", projectPath: ".", recentProjects: ["projects/last"], tree: [], view: "welcome", sidebarOpen: false, tabs: [], build: null, board: null });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("no-project welcome", () => {
  it("offers an explicit continuation without opening files or project reports", () => {
    const open = vi.spyOn(bridge, "openProject");
    render(<WelcomeView/>);
    expect(screen.getByRole("button", { name: /Continue project/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /New project/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Open project/ })).toBeTruthy();
    expect(screen.queryByText("Current project")).toBeNull();
    expect(open).not.toHaveBeenCalled();
    expect(useWorkbench.getState().sidebarOpen).toBe(false);
  });

  it("opens the remembered project only after Continue is clicked", async () => {
    const open = vi.spyOn(bridge, "openProject").mockResolvedValue({ root: "Browser preview", project: "Last", projectPath: "projects/last", tree: [], recentProjects: ["projects/last"] });
    render(<WelcomeView/>);
    fireEvent.click(screen.getByRole("button", { name: /Continue project/ }));
    await waitFor(() => expect(useWorkbench.getState().project).toBe("Last"));
    expect(open).toHaveBeenCalledWith("Browser preview", "projects/last");
    expect(useWorkbench.getState().sidebarOpen).toBe(true);
    expect(useWorkbench.getState().view).toBe("editor");
  });
});
