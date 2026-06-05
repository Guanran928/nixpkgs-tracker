import type { RateLimitState } from "@/components/RateLimitBar";
import type { PullRequestBranchStatus } from "@/components/PullRequestStatus";
import type { components } from "@octokit/openapi-types";
import { useSettings } from "@/context/SettingsContext";
import { useGitHubFetch } from "@/hooks/use-github-fetch";
import { useProxyFetch } from "@/hooks/use-proxy-fetch";

type PullRequestInformation = components["schemas"]["pull-request"];

type UseFetchResult = {
  rateLimit: RateLimitState | undefined;
  setRateLimit:
    | React.Dispatch<React.SetStateAction<RateLimitState>>
    | undefined;
  fetchPullRequestData: (
    pullRequestNumber: number,
    signal?: AbortSignal,
  ) => Promise<PullRequestInformation | null>;
  fetchBranchData: (
    pullRequestData: PullRequestInformation,
    signal?: AbortSignal,
  ) => Promise<PullRequestBranchStatus[] | null>;
};

export function useFetch(): UseFetchResult {
  const { settings } = useSettings();
  const githubFetch = useGitHubFetch();
  const proxyFetch = useProxyFetch();

  if (settings.backend === "github") {
    return githubFetch;
  }

  return {
    ...proxyFetch,
    rateLimit: undefined,
    setRateLimit: undefined,
  };
}
