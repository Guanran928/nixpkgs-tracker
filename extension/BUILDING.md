## Install locally

1. From the repository root, run `pnpm install --frozen-lockfile --ignore-scripts` and `pnpm build:extension`.
2. Disable the other tracker build if installed.
   - **Chrome or Edge:** Enable **Developer mode** on the extensions page, choose **Load unpacked**, and select `extension/dist`.
   - **Firefox or Zen:** Open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `extension/dist-firefox/manifest.json`.
3. Reload any open PR tabs.

After editing, rebuild, reload the extension in the browser's extension manager, and refresh the PR. Run `pnpm test:extension` with Node.js 24 or newer to test routing and branch comparisons.

## Firefox Add-ons review

The four `Unsafe assignment to innerHTML` warnings in `content.js` and `popup.js` come from the bundled [React DOM](https://www.npmjs.com/package/react-dom) production renderer. Both bundles include React's implementation of `dangerouslySetInnerHTML`; the extension doesn't use that prop. Pull request data and API errors are rendered as React text children.
