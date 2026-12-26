# Nixpkgs Tracker for GitHub

The Manifest V3 extension adds a card above **Reviewers** on the Conversation tab of NixOS/nixpkgs pull requests. Try [PR #449457](https://github.com/NixOS/nixpkgs/pull/449457).

![Nixpkgs Tracker on a merged pull request](screenshot.png)

## Install locally

1. From the repository root, run `pnpm install --frozen-lockfile --ignore-scripts` and `pnpm build:extension`.
2. Open `chrome://extensions` or `edge://extensions` and enable **Developer mode**.
3. Choose **Load unpacked** and select `extension/dist`. Reload any open PR tabs.

After editing, rebuild, reload the extension in the browser's extension manager, and refresh the PR. Run `pnpm test:extension` with Node.js 24 or newer to test routing and branch comparisons.

## Reading the card

For merged PRs, the extension uses the [web app's branch graph](../src/lib/nixpkgs-branches.ts) and compares the merge commit against each downstream branch. **Included** means the branch contains the commit. **Pending** means the branch doesn't contain it yet. **Unknown** means GitHub couldn't confirm the result. A cherry-pick with a different commit ID can show as pending.

The content script runs within the nixpkgs repository to handle GitHub's in-page navigation. It only requests data on PR conversation pages. It calls GitHub's public REST API directly, without cookies, tokens, third-party services, or a background worker. GitHub's unauthenticated rate limit applies.

Successful results are reused for up to five minutes within the same document. Use the refresh button to check immediately. The extension doesn't poll or save your browsing history.

The NixOS mark is adapted from Simple Icons via the repository's `@icons-pack/react-simple-icons` dependency.
