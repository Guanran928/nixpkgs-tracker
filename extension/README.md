# Nixpkgs Tracker for GitHub

The Manifest V3 extension adds a **Downstream branches** section above **Reviewers** on the Conversation and Overview tabs of merged NixOS/nixpkgs pull requests. It uses React and follows GitHub's current theme. Try [PR #449457](https://github.com/NixOS/nixpkgs/pull/449457).

## Install locally

1. From the repository root, run `pnpm install --frozen-lockfile --ignore-scripts` and `pnpm build:extension`.
2. Disable the other tracker build if installed.
   - **Chrome or Edge:** Enable **Developer mode** on the extensions page, choose **Load unpacked**, and select `extension/dist-shadcn`.
   - **Firefox or Zen:** Open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `extension/dist-firefox/manifest.json`.
3. Reload any open PR tabs.

After editing, rebuild, reload the extension in the browser's extension manager, and refresh the PR. Run `pnpm test:extension` with Node.js 24 or newer to test routing and branch comparisons.

## API settings

Click **Nixpkgs Tracker** in the browser toolbar or extensions menu. Choose **GitHub API** to call GitHub directly with an optional personal access token, or **Cloudflare proxy** to use the web app's shared API quota. The token is stored in this browser profile and only sent to GitHub when using the direct option. Refresh any open PR after saving.

## Reading branch status

For merged PRs, the extension uses the [web app's branch graph](../src/lib/nixpkgs-branches.ts) and compares the merge commit against each downstream branch. **Included** means the branch contains the commit. **Pending** means the branch doesn't contain it yet. **Unknown** means GitHub couldn't confirm the result. A cherry-pick with a different commit ID can appear as **Pending**.

The content script handles GitHub's in-page navigation and asks the extension background process to fetch data only on the main PR page. Requests omit cookies.

Successful results are reused for up to five minutes within the same document. Use the refresh button to check immediately. The extension doesn't poll or save your browsing history.

The NixOS mark is adapted from Simple Icons via the repository's `@icons-pack/react-simple-icons` dependency.
