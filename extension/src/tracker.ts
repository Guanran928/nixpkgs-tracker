import { descendants } from "../../src/lib/nixpkgs-branches.ts";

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

async function github(path: string, signal: AbortSignal) {
  const response = await fetch(
    "https://api.github.com/repos/NixOS/nixpkgs/" + path,
    {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      signal: AbortSignal.any([signal, AbortSignal.timeout(20000)]),
    },
  );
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
  if (!response.ok) throw new Error("GitHub returned " + response.status + ".");
  return response.json();
}

export async function track(
  number: string,
  signal: AbortSignal,
): Promise<Report> {
  const pr = await github("pulls/" + number, signal);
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
        const { status } = await github(
          `compare/${name}...${sha}?per_page=1`,
          signal,
        );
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
