import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const [target = "prepare", ...extra] = process.argv.slice(2);
if (
  extra.length ||
  !["prepare", "firefox", "chrome", "both"].includes(target)
) {
  throw new Error(
    "Usage: pnpm release:extension [prepare|firefox|chrome|both]",
  );
}

const firefox = target === "firefox" || target === "both";
const chrome = target === "chrome" || target === "both";
const amoKeys = ["WEB_EXT_API_KEY", "WEB_EXT_API_SECRET"];
const chromeKeys = [
  "PUBLISHER_ID",
  "EXTENSION_ID",
  "CLIENT_ID",
  "CLIENT_SECRET",
  "REFRESH_TOKEN",
];
const requiredKeys = [
  ...(firefox ? amoKeys : []),
  ...(chrome ? chromeKeys : []),
];
const missing = requiredKeys.filter((key) => !process.env[key]);
if (missing.length) {
  throw new Error(`Missing store credentials: ${missing.join(", ")}`);
}

const buildEnv = { ...process.env };
for (const key of [...amoKeys, ...chromeKeys]) delete buildEnv[key];

const repo = fileURLToPath(new URL("../", import.meta.url));
function run(command, args, cwd = repo, keys = []) {
  const env = { ...buildEnv };
  for (const key of keys) env[key] = process.env[key];
  execFileSync(command, args, { cwd, env, stdio: "inherit" });
}

const capture = { cwd: repo, env: buildEnv, encoding: "utf8" };
if (execFileSync("git", ["status", "--porcelain", "-uno"], capture).trim()) {
  throw new Error(
    "Commit tracked changes before preparing an extension release.",
  );
}

const revision = execFileSync("git", ["rev-parse", "HEAD"], capture).trim();
const pnpmVersion = execFileSync("pnpm", ["--version"], capture).trim();
const artifacts = mkdtempSync(join(tmpdir(), "nixpkgs-tracker-release-"));
const checkout = mkdtempSync(join(artifacts, "build-"));
const source = join(artifacts, "nixpkgs-tracker-source.tar.gz");
const webExt = ["dlx", "web-ext@10.10.0"];
const reviewReadme = `# Build Nixpkgs Tracker for AMO review

Source commit: \`${revision}\`. Build platform: ${process.platform} (${process.arch}).

1. Install [Node.js ${process.version}](https://nodejs.org/en/download/release/${process.version}/).
2. Install pnpm: \`npm install --global pnpm@${pnpmVersion}\`.
3. Extract this archive and run the following from the directory containing \`package.json\`:

   \`\`\`sh
   pnpm install --frozen-lockfile --ignore-scripts --prod=false
   pnpm build:extension
   \`\`\`

The matching add-on files are in \`extension/dist-firefox/\`. See
\`extension/BUILDING.md\` for local testing and the React DOM linter warnings.
`;

try {
  run("git", [
    "archive",
    "--format=tar.gz",
    `--add-virtual-file=README.AMO.md:${reviewReadme}`,
    `--output=${source}`,
    revision,
  ]);
  run("tar", ["-xzf", source, "-C", checkout]);
  run(
    "pnpm",
    ["install", "--frozen-lockfile", "--ignore-scripts", "--prod=false"],
    checkout,
  );
  run("pnpm", ["test:extension"], checkout);
  run("pnpm", ["build:extension"], checkout);

  const firefoxDir = join(checkout, "extension/dist-firefox");
  const chromeDir = join(checkout, "extension/dist");
  const chromeZip = "nixpkgs-tracker-chrome.zip";
  for (const [directory, filename] of [
    [firefoxDir, "nixpkgs-tracker-firefox.zip"],
    [chromeDir, chromeZip],
  ]) {
    run(
      "pnpm",
      [
        ...webExt,
        "build",
        "--no-config-discovery",
        `--source-dir=${directory}`,
        `--artifacts-dir=${artifacts}`,
        `--filename=${filename}`,
      ],
      checkout,
    );
  }
  console.log(`Release packages: ${artifacts}`);

  if (firefox) {
    run(
      "pnpm",
      [
        ...webExt,
        "sign",
        "--no-config-discovery",
        "--channel=listed",
        `--source-dir=${firefoxDir}`,
        `--artifacts-dir=${artifacts}`,
        `--upload-source-code=${source}`,
        "--approval-timeout=0",
      ],
      checkout,
      amoKeys,
    );
  }
  if (chrome) {
    run(
      "pnpm",
      [
        "--package=chrome-webstore-upload-cli@4.0.2",
        "dlx",
        "chrome-webstore-upload",
        `--source=${join(artifacts, chromeZip)}`,
      ],
      checkout,
      chromeKeys,
    );
  }
} finally {
  rmSync(checkout, { recursive: true, force: true });
}
