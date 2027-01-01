## Install locally

1. From the repository root, run `pnpm install --frozen-lockfile --ignore-scripts` and `pnpm build:extension`.
2. Disable the other tracker build if installed.
   - **Chrome or Edge:** Enable **Developer mode** on the extensions page, choose **Load unpacked**, and select `extension/dist`.
   - **Firefox or Zen:** Open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `extension/dist-firefox/manifest.json`.
3. Reload any open PR tabs.

After editing, rebuild, reload the extension in the browser's extension manager, and refresh the PR. Run `pnpm test:extension` with Node.js 24 or newer to test routing and branch comparisons.

## Firefox Add-ons review

The four `Unsafe assignment to innerHTML` warnings in `content.js` and `popup.js` come from the bundled [React DOM](https://www.npmjs.com/package/react-dom) production renderer. Both bundles include React's implementation of `dangerouslySetInnerHTML`; the extension doesn't use that prop. Pull request data and API errors are rendered as React text children.

## Release an update

Increase `version` in `extension/public/manifest.json` and commit the release. From the repository root on Linux with Git, `tar`, Node.js 24 or newer, and pnpm:

```sh
pnpm release:extension          # Build ZIPs and the matching AMO source archive
pnpm release:extension firefox  # Submit to the existing AMO listing
pnpm release:extension chrome   # Submit to the existing Chrome Web Store item
pnpm release:extension both     # Submit to both stores
```

The script tests and builds an export of the committed source, then prints the directory containing the packages. It includes a build README in the AMO source archive. Both stores still run their normal review process.

- **Firefox:** Export `WEB_EXT_API_KEY` and `WEB_EXT_API_SECRET` from [AMO's API credentials page](https://addons.mozilla.org/en-US/developers/addon/api/key/). The script uses the add-on ID in the Firefox manifest.
- **Chrome:** Follow [Google's API setup guide](https://developer.chrome.com/docs/webstore/using-api) and export `CLIENT_ID`, `CLIENT_SECRET`, `REFRESH_TOKEN`, `PUBLISHER_ID`, and `EXTENSION_ID`. If the OAuth app is External, its Testing status limits refresh tokens to seven days; switch it to In production for ongoing releases.

If only one store's submission fails, check its dashboard for the version before retrying that store. An upload may have been accepted before the command reported a failure.
