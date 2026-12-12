// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bridge } from "../lib/bridge";
import { useWorkbench } from "../store/workbench";
import { BottomDock } from "./BottomDock";
import { ProjectWizard } from "./ProjectWizard";
import { Sidebar } from "./Sidebar";

const tree = [{ name: "rtl", path: "rtl", kind: "directory" as const, children: [{ name: "top.sv", path: "rtl/top.sv", kind: "file" as const }] }];

describe("configurable project and navigation UI", () => {
  beforeEach(() => {
    useWorkbench.setState({
      root: "Browser preview",
      project: "Demo",
      projectPath: ".",
      tree,
      recentProjects: [],
      tabs: [],
      activePath: null,
      projectWizardOpen: false,
      activity: "explorer",
      bottomPanel: "problems",
      bottomOpen: true,
      diagnostics: [],
      hdlIndex: null,
      intelligenceStatus: "idle",
    });
  });

  afterEach(() => cleanup());

  it("creates a custom project from separately presented board and FPGA target settings", async () => {
    useWorkbench.setState({ projectWizardOpen: true });
    render(<ProjectWizard/>);
    fireEvent.click(await screen.findByRole("tab", { name: /Custom project/i }));
    fireEvent.change(screen.getByRole("textbox", { name: /Project name/i }), { target: { value: "UART Terminal v1" } });
    expect(await screen.findByText("FPGA vendor")).toBeTruthy();
    expect(screen.getByText("Physical board")).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Constraint path" })).toBeTruthy();
    expect(screen.queryByText("Portable paths follow this project automatically")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Create project" }));
    await waitFor(() => expect(useWorkbench.getState().projectWizardOpen).toBe(false));
    expect(useWorkbench.getState().projectPath).toBe("projects/UART Terminal v1");
  });

  it("keeps the two 138K silicon targets selectable when their ordering part matches", async () => {
    const [primer] = await bridge.boards("Browser preview");
    if (!primer) throw new Error("Missing browser preview board fixture");
    const device = "GW5AST-LV138PG484AC1/I0";
    const boards = vi.spyOn(bridge, "boards").mockResolvedValue([
      primer,
      { ...primer, id: "tang_mega_138k_dock_b", name: "Mega Dock Rev B", device, family: "GW5AST-138B",
        build: { backend: "gowin-eda", deviceName: "GW5AST-138B", deviceVersion: "B" } },
      { ...primer, id: "tang_mega_138k_dock_c", name: "Mega Dock Rev C", device, family: "GW5AST-138C",
        build: { backend: "oss-cad-suite", deviceName: "GW5AST-138C", deviceVersion: "C" } },
    ]);
    try {
      useWorkbench.setState({ projectWizardOpen: true });
      render(<ProjectWizard/>);
      fireEvent.click(await screen.findByRole("tab", { name: /Custom project/i }));
      fireEvent.click(await screen.findByRole("button", { name: /GW5AST-138B/i }));
      const boardSelect = screen.getByRole<HTMLSelectElement>("combobox", { name: "Physical board" });
      expect(boardSelect.value).toBe("tang_mega_138k_dock_b");
      expect(screen.getByText(/Open-source builds are not available for this Mega Rev B target/)).toBeTruthy();
      expect(screen.getByRole<HTMLButtonElement>("button", { name: "Create project" }).disabled).toBe(true);
      fireEvent.click(screen.getByRole("button", { name: /GW5AST-138C/i }));
      expect(boardSelect.value).toBe("tang_mega_138k_dock_c");
      expect(screen.queryByText(/Open-source builds are not available for this Mega Rev B target/)).toBeNull();
      expect(screen.getByRole<HTMLButtonElement>("button", { name: "Create project" }).disabled).toBe(false);
    } finally {
      boards.mockRestore();
    }
  });

  it("groups Problems by severity and opens the exact source location", async () => {
    useWorkbench.setState({ diagnostics: [{ severity: "error", source: "yosys", message: "Unknown signal", file: "rtl/top.sv", line: 12, column: 7, code: "HDL" }] });
    render(<BottomDock/>);
    expect(screen.getByText("ERROR")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Unknown signal/i }));
    await waitFor(() => expect(useWorkbench.getState().activePath).toBe("rtl/top.sv"));
    expect(useWorkbench.getState().navigation).toMatchObject({ path: "rtl/top.sv", line: 12, column: 7 });
  });

  it("provides keyboard-style file and symbol search in the project sidebar", async () => {
    useWorkbench.setState({ activity: "search" });
    render(<Sidebar/>);
    fireEvent.change(screen.getByRole("textbox", { name: "Find in project" }), { target: { value: "logic" } });
    await waitFor(() => expect(screen.getByText(/logic \[23:0\] counter/i)).toBeTruthy());
    fireEvent.click(screen.getByRole("button", { name: "Toggle Replace" }));
    expect(screen.getByRole("textbox", { name: "Replace in project" })).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: /Files/i }));
    fireEvent.change(screen.getByRole("textbox", { name: "Find in project" }), { target: { value: "" } });
    expect(screen.getByRole("button", { name: /top\.sv/i })).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: /Symbols/i }));
    expect(await screen.findByRole("button", { name: /top.*module/i })).toBeTruthy();
  });

  it("creates files and refreshes the Explorer without discarding the workspace", async () => {
    render(<Sidebar/>);
    fireEvent.click(screen.getByRole("button", { name: "New file" }));
    fireEvent.change(screen.getByRole("textbox", { name: "New file path" }), { target: { value: "rtl/new_uart.sv" } });
    fireEvent.click(screen.getByRole("button", { name: "Create" }));
    await waitFor(() => expect(useWorkbench.getState().activePath).toBe("rtl/new_uart.sv"));
    fireEvent.click(screen.getByRole("button", { name: "Refresh Explorer" }));
    await waitFor(() => expect(useWorkbench.getState().output.some((event) => event.phase === "refresh")).toBe(true));
  });
});
