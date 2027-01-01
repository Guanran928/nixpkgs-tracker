import { browser } from "./browser.ts";
import { canSendToken, readSettings, validToken } from "./settings.ts";
import { track, TRACK_PORT, type TrackReply } from "./tracker.ts";

void browser.storage.local
  .setAccessLevel?.({ accessLevel: "TRUSTED_CONTEXTS" })
  .catch(() => {});

browser.runtime.onConnect.addListener((port) => {
  if (
    port.name !== TRACK_PORT ||
    !/^https:\/\/github\.com\/nixos\/nixpkgs(?:[/?#]|$)/i.test(
      port.sender?.url ?? "",
    )
  ) {
    return;
  }

  const controller = new AbortController();
  const { signal } = controller;
  port.onDisconnect.addListener(() => controller.abort());
  port.onMessage.addListener(handleRequest);

  async function handleRequest(number: unknown) {
    port.onMessage.removeListener(handleRequest);
    if (typeof number !== "string" || !/^[1-9]\d*$/.test(number)) {
      port.disconnect();
      return;
    }

    let reply: TrackReply;
    try {
      const { backend, githubToken } = await readSettings();
      signal.throwIfAborted();
      const token =
        backend === "github" && githubToken && (await canSendToken())
          ? githubToken
          : "";
      signal.throwIfAborted();
      if (token && !validToken.test(token)) {
        throw new Error(
          "The saved token is invalid. Update it in the tracker popup.",
        );
      }
      reply = {
        report: await track(number, signal, { backend, githubToken: token }),
      };
    } catch (error) {
      reply = {
        error:
          error instanceof Error ? error.message : "Could not check branches.",
      };
    }
    if (!signal.aborted) port.postMessage(reply);
  }
});
