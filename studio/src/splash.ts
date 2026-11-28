import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

interface StartupDisplay { progress: number; message: string; warning: boolean }

const progressbar = document.querySelector<HTMLElement>(".splash-progress")!;
const fill = document.getElementById("splash-fill")!;
const message = document.getElementById("splash-message")!;
const percent = document.getElementById("splash-percent")!;
const recover = document.getElementById("splash-recover") as HTMLButtonElement;

function render(update: StartupDisplay): void {
  const value = Math.max(0, Math.min(100, Math.round(update.progress)));
  progressbar.setAttribute("aria-valuenow", String(value));
  fill.style.width = `${value}%`;
  message.textContent = update.message;
  percent.textContent = `${value}%`;
  document.body.classList.toggle("warning", update.warning);
}

recover.addEventListener("click", () => {
  recover.disabled = true;
  void invoke("startup_recover").catch(() => {
    recover.disabled = false;
    message.textContent = "Studio could not open. Check the application log.";
  });
});

void listen<StartupDisplay>("startup-progress", (event) => render(event.payload)).then(() =>
  invoke<StartupDisplay>("startup_status").then(render)
).catch(() => { message.textContent = "Waiting for Studio..."; });

window.setTimeout(() => { recover.hidden = false; }, 25_000);
