# Nixpkgs Tracker extension privacy policy

Nixpkgs Tracker shows which downstream branches contain a merged NixOS/nixpkgs pull request. This policy covers the browser extension.

## Branch lookups

When you open a NixOS/nixpkgs pull request, the extension reads the PR number from the current page's URL. It uses that number and, for merged PRs, the merge commit and branch names to check downstream branch status.

By default, these requests go directly to the [GitHub API](https://api.github.com). If you choose **Cloudflare proxy** in Settings, the same lookup requests go through `nixpkgs-tracker-api.guanranwang.workers.dev`, which requests the data from GitHub. These services may receive standard request information, such as IP addresses and request paths. See the [GitHub Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) and [Cloudflare Privacy Policy](https://www.cloudflare.com/privacypolicy/) for how those services handle request data.

The extension doesn't read your browser history or send analytics. It uses lookup data to show branch status and doesn't sell it or use it for advertising.

## Settings and GitHub tokens

The extension stores your API source and optional GitHub personal access token in the browser's local extension storage. If you save a token, the extension sends it over HTTPS only to the GitHub API to authenticate direct requests. The Cloudflare proxy never receives your token.

In Firefox, allow the optional **Authentication information** permission to use a saved token. You can turn that permission off under **Permissions and data** in `about:addons`; direct lookups will continue without the token.

To delete the stored token, open the extension's **Settings**, select **GitHub API**, and choose **Remove token**. This removes the local copy; to revoke the token, use your GitHub account settings. Uninstalling the extension removes its local settings.

## Chrome Web Store Limited Use

Nixpkgs Tracker's use of user data follows the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/limited-use), including its Limited Use requirements.

## Contact

For privacy questions, [open an issue in the Nixpkgs Tracker repository](https://github.com/Guanran928/nixpkgs-tracker/issues/new). Don't include your access token in an issue.
