import { createRoot } from "react-dom/client";
import { TrackerCard } from "./card";
import styles from "./card.css?inline";
import { pullNumber, track, type Report } from "./tracker";

const cache = new Map<string, { report: Report; expires: number }>();
const host = document.createElement("section");
host.id = "nixpkgs-tracker";
host.setAttribute("aria-label", "Nixpkgs tracker");
const shadow = host.attachShadow({ mode: "open" });
const sheet = new CSSStyleSheet();
sheet.replaceSync(styles);
shadow.adoptedStyleSheets = [sheet];
const root = createRoot(shadow);
let result: Report | string | undefined;
let current: string | undefined;
let controller: AbortController | undefined;

function show(next?: Report | string, busy = false) {
  result = next;
  root.render(
    <TrackerCard result={result} busy={busy} refresh={() => load(true)} />,
  );
}

async function load(refresh = false) {
  const number = current;
  if (!number) return;
  const cached = cache.get(number);
  if (!refresh && cached && cached.expires > Date.now()) {
    show(cached.report);
    return;
  }

  cache.delete(number);
  controller?.abort();
  controller = new AbortController();
  const { signal } = controller;
  show(refresh ? result : undefined, true);
  try {
    const report = await track(number, signal);
    if (signal.aborted) return;
    if (!report.warning) {
      cache.set(number, { report, expires: Date.now() + 5 * 60_000 });
    }
    show(report);
  } catch (error) {
    if (!signal.aborted) {
      show(
        error instanceof Error ? error.message : "Could not check branches.",
      );
    }
  }
}

function detach() {
  controller?.abort();
  current = undefined;
  host.remove();
}

function sync() {
  const number = pullNumber(location.pathname);
  if (current !== number && current) detach();
  if (!number) return;

  // GitHub replaces the sidebar independently of the rest of the conversation.
  const sidebar =
    document.getElementById("partial-discussion-sidebar") ??
    document.getElementById("pr-conversation-sidebar");
  if (!sidebar) return;
  // Avoid competing for the first position if both local builds are enabled.
  const existing = document.getElementById(host.id);
  if (existing && existing !== host) {
    if (current) detach();
    return;
  }
  if (sidebar.firstElementChild !== host) sidebar.prepend(host);
  if (current !== number) {
    current = number;
    load();
  }
}

let scheduled = false;
function scheduleSync() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => {
    scheduled = false;
    sync();
  });
}

new MutationObserver(scheduleSync).observe(document.documentElement, {
  childList: true,
  subtree: true,
});
document.addEventListener("turbo:load", scheduleSync);
window.addEventListener("popstate", scheduleSync);
sync();
