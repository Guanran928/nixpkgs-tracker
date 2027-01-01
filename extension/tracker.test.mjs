import { test } from "node:test";
import assert from "node:assert/strict";
import { pullNumber, track } from "./src/tracker.ts";

const sha = "a".repeat(40);
const merged = { base: { ref: "master" }, merged: true, merge_commit_sha: sha };

test("only matches nixpkgs PR conversation paths", () => {
  assert.equal(pullNumber("/NixOS/nixpkgs/pull/42"), "42");
  assert.equal(pullNumber("/nixos/nixpkgs/pull/42/"), "42");
  for (const path of [
    "/other/nixpkgs/pull/42",
    "/NixOS/nixpkgs/pull/0",
    "/NixOS/nixpkgs/pull/42/files",
    "/NixOS/nixpkgs/issues/42",
  ]) {
    assert.equal(pullNumber(path), undefined);
  }
});

test("never compares a synthetic merge commit for an unmerged PR", async (t) => {
  const mock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ ...merged, state: "open", merged: false }),
  );
  assert.equal((await track("1", new AbortController().signal)).state, "open");
  mock.mock.mockImplementation(async () =>
    Response.json({ ...merged, state: "closed", merged: false }),
  );
  assert.equal(
    (await track("2", new AbortController().signal)).state,
    "closed",
  );
  assert.equal(mock.mock.callCount(), 2);
});

test("checks downstream stable branches using the merge commit as head", async (t) => {
  const statuses = {
    "nixos-26.05-small": "identical",
    "nixos-26.05": "diverged",
    "nixpkgs-26.05-darwin": "behind",
  };
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.credentials, "omit");
    if (url.endsWith("/pulls/3"))
      return Response.json({ ...merged, base: { ref: "release-26.05" } });
    const name = url.split("/compare/")[1].split("...")[0];
    assert.equal(
      url,
      `https://api.github.com/repos/NixOS/nixpkgs/compare/${name}...${sha}?per_page=1`,
    );
    return Response.json({ status: statuses[name] });
  });
  const result = await track("3", new AbortController().signal);
  assert.deepEqual(result.branches, [
    { name: "nixos-26.05-small", state: "included" },
    { name: "nixos-26.05", state: "pending" },
    { name: "nixpkgs-26.05-darwin", state: "included" },
  ]);
});

test("keeps successful comparisons when a branch is rate limited", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => {
    if (url.endsWith("/pulls/4")) return Response.json(merged);
    if (url.includes("/nixpkgs-unstable..."))
      return new Response(null, { status: 429 });
    return Response.json({ status: "ahead" });
  });
  const result = await track("4", new AbortController().signal);
  assert.match(result.warning, /rate limit/i);
  assert.deepEqual(
    result.branches.map((b) => b.state),
    ["pending", "pending", "unknown"],
  );
});

test("sends a saved token to GitHub only for the direct backend", async (t) => {
  const githubToken = "github_pat_test";
  const settingsByBackend = {
    github: {
      origin: "https://api.github.com",
      authorization: `Bearer ${githubToken}`,
    },
    proxy: {
      origin: "https://nixpkgs-tracker-api.guanranwang.workers.dev",
      authorization: null,
    },
  };
  for (const [backend, { origin, authorization }] of Object.entries(
    settingsByBackend,
  )) {
    await t.test(backend, async (t) => {
      const fetch = t.mock.method(globalThis, "fetch", async (url, options) => {
        assert.equal(new URL(url).origin, origin);
        assert.equal(
          new Headers(options.headers).get("authorization"),
          authorization,
        );
        assert.equal(options.redirect, "error");
        return Response.json(
          url.includes("/pulls/") ? merged : { status: "behind" },
        );
      });
      const result = await track("42", new AbortController().signal, {
        backend,
        githubToken,
      });
      assert.equal(result.warning, undefined);
      assert.equal(fetch.mock.callCount(), 4);
    });
  }
});

test("uses a saved token only while Firefox grants authentication permission", async (t) => {
  let onConnect;
  let onMessage;
  let dataCollection;
  globalThis.chrome = {
    permissions: {
      getAll: async () => ({ data_collection: dataCollection }),
    },
    runtime: {
      getURL: () => "moz-extension://tracker/",
      onConnect: { addListener: (listener) => (onConnect = listener) },
    },
    storage: {
      local: {
        get: async () => ({
          backend: "github",
          githubToken: "github_pat_test",
        }),
      },
    },
  };
  t.after(() => delete globalThis.chrome);
  await import("./src/background.ts");

  const fetch = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ ...merged, state: "open", merged: false }),
  );
  const postMessage = t.mock.fn();
  for (const [permissions, authorization] of [
    [["browsingActivity"], null],
    [["browsingActivity", "authenticationInfo"], "Bearer github_pat_test"],
    [["browsingActivity"], null],
  ]) {
    dataCollection = permissions;
    onConnect({
      name: "nixpkgs-track",
      sender: { url: "https://github.com/NixOS/nixpkgs/pull/42" },
      onDisconnect: { addListener() {} },
      onMessage: {
        addListener: (listener) => (onMessage = listener),
        removeListener() {},
      },
      postMessage,
    });
    await onMessage("42");
    assert.equal(
      postMessage.mock.calls.at(-1).arguments[0].report.state,
      "open",
    );
    const [, options] = fetch.mock.calls.at(-1).arguments;
    assert.equal(
      new Headers(options.headers).get("authorization"),
      authorization,
    );
  }
  assert.equal(fetch.mock.callCount(), 3);
});

test("aborting a navigation cancels pending comparisons", async (t) => {
  const controller = new AbortController();
  t.mock.method(globalThis, "fetch", async (url, { signal }) => {
    if (url.endsWith("/pulls/5")) return Response.json(merged);
    controller.abort();
    signal.throwIfAborted();
  });
  await assert.rejects(track("5", controller.signal), { name: "AbortError" });
});
