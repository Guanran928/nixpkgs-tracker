import type { components } from "@octokit/openapi-types";
import type { PullRequestBranchStatus } from "@/components/PullRequestStatus";
type GitHubErrorResponse = components["schemas"]["basic-error"];
type PullRequestInformation = components["schemas"]["pull-request"];

import { toast } from "sonner";
import { useCallback } from "react";
import { descendants } from "@/lib/nixpkgs-branches";

export function useProxyFetch() {
  const fetchPullRequestData = useCallback(
    async (pullRequestNumber: number, signal?: AbortSignal) => {
      const response = await fetch(
        `https://nixpkgs-tracker-api.guanranwang.workers.dev/repos/nixos/nixpkgs/pulls/${pullRequestNumber}`,
        { signal },
      );

      if (!response.ok) {
        const data = (await response.json()) as GitHubErrorResponse;
        toast.error(`Error while fetching PR #${pullRequestNumber}`, {
          description: data.message,
        });

        return null;
      }

      return (await response.json()) as PullRequestInformation;
    },
    [],
  );

  const fetchBranchData = useCallback(
    async (pullRequestData: PullRequestInformation, signal?: AbortSignal) => {
      const branches = descendants(pullRequestData.base.ref);

      if (branches.size === 0) {
        toast.error("Unknown target branch");
        return null;
      }

      const status = await Promise.all(
        [...branches].map(async (branch) => {
          const response = await fetch(
            `https://nixpkgs-tracker-api.guanranwang.workers.dev/repos/NixOS/nixpkgs/compare/${branch}...${pullRequestData.merge_commit_sha}`,
            { signal },
          );

          if (!response.ok) {
            const prdata = (await response.json()) as GitHubErrorResponse;

            return {
              branch,
              status: "fetch-error",
              message: prdata.message,
            } as PullRequestBranchStatus;
          }

          const prdata = await response.json();
          if (prdata.status === "identical" || prdata.status === "behind") {
            return { branch, status: "merged" } as PullRequestBranchStatus;
          }
          return { branch, status: "not-merged" } as PullRequestBranchStatus;
        }),
      );

      const failed = status.filter((s) => s.status === "fetch-error");
      if (failed.length > 0) {
        const uniqueMessages = [
          ...new Set(failed.map((s) => s.message).filter(Boolean)),
        ];
        toast.error(
          `Failed to fetch ${failed.length}/${branches.size} branches for PR #${pullRequestData.number}`,
          { description: uniqueMessages.join(", ") },
        );
      }

      return status;
    },
    [],
  );

  return { fetchPullRequestData, fetchBranchData };
}
