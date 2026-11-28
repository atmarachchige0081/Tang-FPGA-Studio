// Runs synchronously in the document head so the first painted frame uses the saved theme.
try {
  const theme = localStorage.getItem("fpga-studio.theme");
  document.documentElement.dataset.theme =
    theme === "light" ||
    (theme === "system" && window.matchMedia("(prefers-color-scheme: light)").matches)
      ? "light"
      : "dark";
} catch {
  document.documentElement.dataset.theme = "dark";
}
