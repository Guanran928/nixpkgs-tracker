import { cp, readFile, rm, writeFile } from "node:fs/promises";

const chromeDir = new URL("./dist-shadcn/", import.meta.url);
const firefoxDir = new URL("./dist-firefox/", import.meta.url);
const chromeManifest = new URL("manifest.json", chromeDir);
const firefoxManifest = new URL("manifest.json", firefoxDir);
const template = new URL("./public/manifest.json", import.meta.url);
const { browser_specific_settings, background, ...shared } = JSON.parse(
  await readFile(template, "utf8"),
);

await rm(firefoxDir, { recursive: true, force: true });
await cp(chromeDir, firefoxDir, { recursive: true });
await Promise.all([
  writeFile(
    chromeManifest,
    JSON.stringify({ ...shared, background }, null, 2) + "\n",
  ),
  writeFile(
    firefoxManifest,
    JSON.stringify(
      {
        ...shared,
        browser_specific_settings,
        background: {
          scripts: [background.service_worker],
          type: background.type,
        },
      },
      null,
      2,
    ) + "\n",
  ),
]);
