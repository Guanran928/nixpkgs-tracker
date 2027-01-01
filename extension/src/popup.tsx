import { SiCloudflare, SiGithub } from "@icons-pack/react-simple-icons";
import { KeyRound } from "lucide-react";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { browser } from "./browser";
import {
  canSendToken,
  readSettings,
  requestTokenPermission,
  validToken,
  type TrackerSettings,
} from "./settings";
import "./popup.css";

const apiSources = [
  { value: "github", label: "GitHub API", Icon: SiGithub },
  { value: "proxy", label: "Cloudflare proxy", Icon: SiCloudflare },
] as const;

export function TrackerPopup({
  initialBackend,
  initialHasToken,
  initialTokenAllowed,
}: {
  initialBackend: TrackerSettings["backend"];
  initialHasToken: boolean;
  initialTokenAllowed: boolean;
}) {
  const [backend, setBackend] = useState(initialBackend);
  const [hasToken, setHasToken] = useState(initialHasToken);
  const [tokenAllowed, setTokenAllowed] = useState(initialTokenAllowed);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error?: true }>();

  async function save(removeToken = false) {
    const newToken = backend === "github" ? token.trim() : "";
    if (!removeToken && newToken && !validToken.test(newToken)) {
      setFeedback({ text: "Enter a valid GitHub access token.", error: true });
      return;
    }

    setBusy(true);
    try {
      if (removeToken) {
        await browser.storage.local.remove("githubToken");
        setHasToken(false);
      } else {
        const saving = browser.storage.local.set<TrackerSettings>(
          newToken ? { backend, githubToken: newToken } : { backend },
        );
        // Start the request during the submit gesture. Firefox's prompt can
        // close the popup, so the token must already be on its way to storage.
        const permission =
          backend === "github" && (newToken || hasToken) && !tokenAllowed
            ? requestTokenPermission().catch(() => false)
            : tokenAllowed;
        const [, allowed] = await Promise.all([saving, permission]);
        setTokenAllowed(allowed);
        if (newToken) setHasToken(true);
      }
      setToken("");
      setFeedback({
        text: removeToken
          ? "Token removed. Refresh any open PR to apply."
          : "Settings saved. Refresh any open PR to apply.",
      });
    } catch {
      setFeedback({ text: "Could not save settings. Try again.", error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid w-80 max-w-full gap-4 p-4">
      <h1 className="text-base font-semibold">Settings</h1>
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <div className="grid gap-2">
          <p id="api-source-label" className="text-sm leading-none font-medium">
            API source
          </p>
          <RadioGroup
            aria-labelledby="api-source-label"
            name="backend"
            orientation="vertical"
            className="group gap-1.5 data-disabled:opacity-50"
            value={backend}
            disabled={busy}
            onValueChange={(value: TrackerSettings["backend"]) => {
              setBackend(value);
              setFeedback(undefined);
            }}
          >
            {apiSources.map(({ value, label, Icon }) => (
              <div
                key={value}
                className="border-input has-aria-checked:border-ring has-aria-checked:bg-accent has-aria-checked:text-accent-foreground flex items-center gap-2 rounded-md border pl-3"
              >
                <RadioGroupItem id={`backend-${value}`} value={value} />
                <Label
                  htmlFor={`backend-${value}`}
                  className="min-h-9 flex-1 cursor-pointer py-2 pr-3 leading-normal font-normal group-data-disabled:cursor-not-allowed"
                >
                  <Icon
                    className="size-4 shrink-0"
                    color={value === "proxy" ? "default" : undefined}
                    title=""
                    aria-hidden="true"
                  />
                  {label}
                </Label>
              </div>
            ))}
          </RadioGroup>
        </div>
        {backend === "github" && (
          <div className="grid gap-2">
            <Label htmlFor="token">Personal access token (optional)</Label>
            <Input
              id="token"
              type="password"
              className="text-sm"
              autoComplete="off"
              spellCheck={false}
              placeholder={hasToken ? "A token is saved" : "github_pat_…"}
              value={token}
              disabled={busy}
              onChange={(event) => {
                setToken(event.target.value);
                setFeedback(undefined);
              }}
            />
            {hasToken && !tokenAllowed && (
              <p className="text-muted-foreground text-xs">
                To use your saved token, select Save settings and allow
                authentication information in Firefox.
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <a
                href="https://github.com/settings/personal-access-tokens/new"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs underline underline-offset-4"
              >
                <KeyRound className="size-3" aria-hidden="true" />
                Create a token
              </a>
              {hasToken && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  disabled={busy}
                  onClick={() => void save(true)}
                >
                  Remove token
                </Button>
              )}
            </div>
          </div>
        )}
        <Button type="submit" size="sm" disabled={busy}>
          Save settings
        </Button>
        {feedback && (
          <p
            role="status"
            className={
              feedback.error
                ? "text-destructive text-xs"
                : "text-muted-foreground text-xs"
            }
          >
            {feedback.text}
          </p>
        )}
      </form>
    </main>
  );
}

const root = createRoot(document.getElementById("root")!);
void Promise.all([readSettings(), canSendToken()]).then(
  ([{ backend, githubToken }, tokenAllowed]) =>
    root.render(
      <TrackerPopup
        initialBackend={backend}
        initialHasToken={!!githubToken}
        initialTokenAllowed={tokenAllowed}
      />,
    ),
  () =>
    root.render(
      <p role="alert" className="text-destructive w-80 max-w-full p-4 text-sm">
        Could not load settings. Reopen the popup to try again.
      </p>,
    ),
);
