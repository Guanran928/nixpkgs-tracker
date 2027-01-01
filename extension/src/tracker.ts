import { GITHUB_PROXY_ORIGIN } from "../../src/lib/github-proxy.ts";
import { descendants } from "../../src/lib/nixpkgs-branches.ts";
import type { TrackerSettings } from "./settings.ts";

export const TRACK_PORT = "nixpkgs-track";

export function pullNumber(path: string) {
  return /^\/nixos\/nixpkgs\/pull\/([1-9]\d*)\/?$/i.exec(path)?.[1];
}

type Branch = {
  name: string;
  state: "included" | "pending" | "unknown";
};

export type Report = {
  base: string;
  state: "open" | "closed" | "merged";
  branches: Branch[];
  warning?: string;
};

export type TrackReply = { report: Report } | { error: string };

async function github(url: string, signal: AbortSignal, token?: string) {
  const response = await fetch(url, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.any([signal, AbortSignal.timeout(20000)]),
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (
    response.status === 429 ||
    (response.headers.get("x-ratelimit-remaining") === "0" && !response.ok)
  ) {
    const reset = Number(response.headers.get("x-ratelimit-reset")) * 1000;
    const when =
      reset > Date.now()
        ? " at " +
          new Date(reset).toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
          })
        : " later";
    throw new Error("GitHub rate limit reached. Retry" + when + ".");
  }
  if (response.status === 401 && token) {
    throw new Error(
      "GitHub rejected the token. Update it in the tracker popup.",
    );
  }
  if (!response.ok) throw new Error("GitHub returned " + response.status + ".");
  return response.json();
}

export async function track(
  number: string,
  signal: AbortSignal,
  settings?: TrackerSettings,
): Promise<Report> {
  const proxy = settings?.backend === "proxy";
  const origin = proxy ? GITHUB_PROXY_ORIGIN : "https://api.github.com";
  const token = proxy ? undefined : settings?.githubToken;
  const request = (path: string) =>
    github(`${origin}/repos/NixOS/nixpkgs/${path}`, signal, token);
  const pr = await request("pulls/" + number);
  const base = pr.base.ref;
  if (!pr.merged) {
    return { base, state: pr.state, branches: [] };
  }

  const sha = pr.merge_commit_sha;
  if (!/^[a-f0-9]{40}$/i.test(sha))
    throw new Error("Merge commit unavailable.");

  let warning: string | undefined;
  const branches = await Promise.all(
    [...descendants(base)].map(async (name): Promise<Branch> => {
      try {
        // The merge commit is the head. If it's behind the branch, it's included.
        const { status } = await request(`compare/${name}...${sha}?per_page=1`);
        if (status === "behind" || status === "identical")
          return { name, state: "included" };
        if (status === "ahead" || status === "diverged")
          return { name, state: "pending" };
        throw new Error("Unexpected comparison result.");
      } catch (error) {
        signal.throwIfAborted();
        warning ??=
          error instanceof Error ? error.message : "Comparison unavailable.";
        return { name, state: "unknown" };
      }
    }),
  );

  return { base, state: "merged", branches, warning };
}
