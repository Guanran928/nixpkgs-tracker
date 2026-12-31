import { SiCloudflare, SiGithub } from "@icons-pack/react-simple-icons";
import { KeyRound } from "lucide-react";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { browser } from "./browser";
import { readSettings, validToken, type TrackerSettings } from "./settings";
import "./popup.css";

export function TrackerPopup({
  initialBackend,
  initialHasToken,
}: {
  initialBackend: TrackerSettings["backend"];
  initialHasToken: boolean;
}) {
  const [backend, setBackend] = useState(initialBackend);
  const [hasToken, setHasToken] = useState(initialHasToken);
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
        await browser.storage.local.set<TrackerSettings>(
          newToken ? { backend, githubToken: newToken } : { backend },
        );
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
          <Label htmlFor="backend">API source</Label>
          <Select
            value={backend}
            disabled={busy}
            onValueChange={(value: TrackerSettings["backend"]) => {
              setBackend(value);
              setFeedback(undefined);
            }}
          >
            <SelectTrigger id="backend" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="motion-reduce:animate-none">
              <SelectItem value="github">
                <SiGithub title="" aria-hidden="true" />
                GitHub API
              </SelectItem>
              <SelectItem value="proxy">
                <SiCloudflare title="" color="default" aria-hidden="true" />
                Cloudflare proxy
              </SelectItem>
            </SelectContent>
          </Select>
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
void readSettings().then(
  ({ backend, githubToken }) =>
    root.render(
      <TrackerPopup initialBackend={backend} initialHasToken={!!githubToken} />,
    ),
  () =>
    root.render(
      <p role="alert" className="text-destructive w-80 max-w-full p-4 text-sm">
        Could not load settings. Reopen the popup to try again.
      </p>,
    ),
);
