import { browser } from "./browser.ts";

export type TrackerSettings = {
  backend: "github" | "proxy";
  githubToken: string;
};

export const validToken = /^[a-z\d_]+$/i;

type DataCollectionPermissions = chrome.permissions.Permissions & {
  data_collection?: string[];
};

export async function canSendToken() {
  if (!browser.runtime.getURL("/").startsWith("moz-extension:")) return true;
  const permissions: DataCollectionPermissions =
    await browser.permissions.getAll();
  return permissions.data_collection?.includes("authenticationInfo") ?? false;
}

export function requestTokenPermission() {
  const permissions: DataCollectionPermissions = {
    data_collection: ["authenticationInfo"],
  };
  return browser.permissions.request(permissions);
}

export async function readSettings(): Promise<TrackerSettings> {
  const { backend, githubToken } = await browser.storage.local.get([
    "backend",
    "githubToken",
  ]);
  return {
    backend: backend === "proxy" ? "proxy" : "github",
    githubToken: typeof githubToken === "string" ? githubToken : "",
  };
}
