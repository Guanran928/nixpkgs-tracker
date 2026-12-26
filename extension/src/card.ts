import type { Report } from "./tracker";
import styles from "./card.css?inline";
import logo from "./nixos.svg?inline";

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function icon(path: string) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const shape = document.createElementNS(ns, "path");
  shape.setAttribute("d", path);
  svg.append(shape);
  return svg;
}

function branch(name: string) {
  const link = element("a", name);
  link.href =
    "https://github.com/NixOS/nixpkgs/tree/" + encodeURIComponent(name);
  return link;
}

const states = {
  included: ["Included", "M3 8l3.3 3.3L13 4.7"],
  pending: [
    "Pending",
    "M8 1.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 1 1 0-13M8 4.5V8l2.5 1.5",
  ],
  unknown: [
    "Unknown",
    "M8 1.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 1 1 0-13M8 4.6v4M8 11v.1",
  ],
};

function render(report: Report) {
  const { base, state, branches, warning } = report;
  const content = document.createDocumentFragment();
  const summary = element("p");
  content.append(summary);
  if (state === "closed") {
    summary.textContent = "Closed without merging into ";
    summary.append(branch(base));
  } else if (state === "open") {
    summary.append("Waiting for merge into ", branch(base));
  } else {
    summary.append("Merged into ", branch(base));
    if (!branches.length)
      content.append(element("p", "No downstream branches tracked."));
  }

  if (branches.length) {
    const list = element("ul");
    list.setAttribute("aria-label", "Downstream branches");
    for (const { name, state } of branches) {
      const row = element("li");
      const [label, path] = states[state];
      const badge = element("span", label);
      badge.className = state;
      badge.prepend(icon(path));
      row.append(branch(name), badge);
      list.append(row);
    }
    content.append(list);
  }
  if (warning) content.append(element("p", warning));
  return content;
}

export function createCard(refresh: () => void) {
  const host = element("section");
  host.id = "nixpkgs-tracker";
  host.setAttribute("aria-label", "Nixpkgs tracker");
  const shadow = host.attachShadow({ mode: "open" });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(styles);
  shadow.adoptedStyleSheets = [sheet];

  const header = element("header");
  const image = element("img");
  image.src = logo;
  image.alt = "";
  const button = element("button");
  button.type = "button";
  button.title = "Refresh branch status";
  button.setAttribute("aria-label", button.title);
  button.append(icon("M13.7 6A6 6 0 1 0 13.6 10.3M13.7 2v4h-4"));
  button.addEventListener("click", refresh);
  header.append(image, element("h3", "Nixpkgs tracker"), button);
  const body = element("div");
  body.setAttribute("role", "status");
  shadow.append(header, body);

  return {
    host,
    loading(refresh: boolean) {
      button.disabled = true;
      if (!refresh || !body.querySelector("ul"))
        body.replaceChildren(element("p", "Checking branches…"));
    },
    show(result: Report | string) {
      button.disabled = false;
      body.replaceChildren(
        typeof result === "string" ? element("p", result) : render(result),
      );
    },
  };
}
