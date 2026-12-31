import { createRoot } from "react-dom/client";
import { browser } from "./browser";
import { BranchTracker } from "./card";
import styles from "./card.css?inline";
import {
  pullNumber,
  TRACK_PORT,
  type Report,
  type TrackReply,
} from "./tracker";

const overviewReviewers =
  'section[data-overview-sidebar-item][aria-label="Reviewers"]';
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

function syncSidebarStyle() {
  host.toggleAttribute(
    "data-overview-sidebar-item",
    !host.hidden &&
      host.nextElementSibling?.matches(overviewReviewers) === true,
  );
}

function show(next?: Report | string, busy = false) {
  result = next;
  host.hidden = typeof next === "object" && next.state !== "merged";
  syncSidebarStyle();
  root.render(
    <BranchTracker result={next} busy={busy} refresh={() => load(true)} />,
  );
}

function requestReport(number: string, signal: AbortSignal) {
  return new Promise<Report>((resolve, reject) => {
    signal.throwIfAborted();
    const port = browser.runtime.connect({ name: TRACK_PORT });
    function abort() {
      port.disconnect();
      reject(signal.reason);
    }
    signal.addEventListener("abort", abort, { once: true });
    port.onDisconnect.addListener(() => {
      signal.removeEventListener("abort", abort);
      void browser.runtime.lastError;
      reject(
        new Error("Could not reach the tracker. Reload the PR and try again."),
      );
    });
    port.onMessage.addListener((reply: TrackReply) => {
      signal.removeEventListener("abort", abort);
      port.disconnect();
      if ("report" in reply) resolve(reply.report);
      else reject(new Error(reply.error));
    });
    port.postMessage(number);
  });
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
    const report = await requestReport(number, signal);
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

  // The Overview preview uses a different sidebar on the same PR URL.
  const reviewers = document.querySelector(overviewReviewers);
  const conversationSidebar =
    document.getElementById("partial-discussion-sidebar") ??
    document.getElementById("pr-conversation-sidebar");
  if (!reviewers && !conversationSidebar) return;
  // Avoid competing for the first position if both local builds are enabled.
  const existing = document.getElementById(host.id);
  if (existing && existing !== host) {
    if (current) detach();
    return;
  }
  if (reviewers) {
    if (reviewers.previousElementSibling !== host) reviewers.before(host);
  } else if (
    conversationSidebar &&
    conversationSidebar.firstElementChild !== host
  ) {
    conversationSidebar.prepend(host);
  }
  syncSidebarStyle();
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
