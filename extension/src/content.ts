import { createCard } from "./card";
import { pullNumber, track, type Report } from "./tracker";

const cache = new Map<string, { report: Report; expires: number }>();
const card = createCard(() => load(true));
let current: string | undefined;
let controller: AbortController | undefined;

async function load(refresh = false) {
  const number = current;
  if (!number) return;
  const cached = cache.get(number);
  if (!refresh && cached && cached.expires > Date.now()) {
    card.show(cached.report);
    return;
  }

  cache.delete(number);
  controller?.abort();
  controller = new AbortController();
  const { signal } = controller;
  card.loading(refresh);
  try {
    const report = await track(number, signal);
    if (signal.aborted) return;
    if (!report.warning) {
      cache.set(number, { report, expires: Date.now() + 5 * 60_000 });
    }
    card.show(report);
  } catch (error) {
    if (!signal.aborted) {
      card.show(
        error instanceof Error ? error.message : "Could not check branches.",
      );
    }
  }
}

function detach() {
  controller?.abort();
  current = undefined;
  card.host.remove();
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
  if (sidebar.firstElementChild !== card.host) sidebar.prepend(card.host);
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
