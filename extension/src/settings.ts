import { browser } from "./browser";

export type TrackerSettings = {
  backend: "github" | "proxy";
  githubToken: string;
};

export const validToken = /^[a-z\d_]+$/i;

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
