import { describe, expect, it } from "vitest";
import config from "../src-tauri/tauri.conf.json";
import capability from "../src-tauri/capabilities/splash.json";
import splashHtml from "../splash.html?raw";

describe("desktop startup windows", () => {
  it("shows only the dedicated splash until the Studio window is ready", () => {
    const windows: Array<{ label: string; visible?: boolean; url?: string; resizable?: boolean; closable?: boolean }> = config.app.windows;
    const main = windows.find((window) => window.label === "main");
    const splash = windows.find((window) => window.label === "splash");
    expect(main?.visible).toBe(false);
    expect(splash?.url).toBe("splash.html");
    expect(splash?.resizable).toBe(false);
    expect(splash?.closable).toBe(false);
    expect(config.app.security.capabilities).toContain("splash");
  });

  it("keeps the splash capability separate from project and hardware permissions", () => {
    expect(capability.windows).toEqual(["splash"]);
    expect(capability.permissions).toEqual(["core:event:allow-listen"]);
  });

  it("loads the theme and stylesheet before splash content can paint", () => {
    const headEnd = splashHtml.indexOf("</head>");
    const themeScript = splashHtml.indexOf('src="/splash-theme.js"');
    const stylesheet = splashHtml.indexOf('href="/src/styles/splash.css"');
    expect(themeScript).toBeGreaterThan(0);
    expect(stylesheet).toBeGreaterThan(themeScript);
    expect(stylesheet).toBeLessThan(headEnd);
  });
});
