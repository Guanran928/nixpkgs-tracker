import { Check, CircleAlert, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import type { Report } from "./tracker";

const branchUrl = (name: string) =>
  "https://github.com/NixOS/nixpkgs/tree/" + encodeURIComponent(name);

function Branches({ base, state, branches, warning }: Report) {
  return (
    <>
      <div className="flex flex-wrap gap-1">
        <Badge>
          {state === "merged" ? "Merged" : state === "open" ? "Open" : "Closed"}
        </Badge>
        <Badge variant="secondary" asChild className="max-w-full">
          <a href={branchUrl(base)} title={base}>
            <span className="truncate">{base}</span>
          </a>
        </Badge>
      </div>
      <Separator className="my-3" />
      {branches.length ? (
        <ul className="space-y-1.5" aria-label="Downstream branches">
          {branches.map(({ name, state }) => (
            <li key={name} className="flex items-center justify-between gap-1">
              <a
                href={branchUrl(name)}
                className="bg-muted rounded px-[0.3rem] py-[0.2rem] font-mono text-[13px] font-semibold wrap-anywhere hover:underline"
              >
                {name}
              </a>
              {state === "included" ? (
                <Badge>
                  <Check aria-hidden />
                  Merged
                </Badge>
              ) : state === "pending" ? (
                <Badge variant="secondary">Not merged</Badge>
              ) : (
                <Badge variant="destructive">
                  <CircleAlert aria-hidden />
                  Fetch error
                </Badge>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground text-sm">
          {state === "open" && "Branch tracking starts after merge."}
          {state === "closed" && "Closed without merging."}
          {state === "merged" && "No downstream branches tracked."}
        </p>
      )}
      {warning && <p className="text-destructive mt-2 text-sm">{warning}</p>}
    </>
  );
}

type Props = {
  result?: Report | string;
  busy: boolean;
  refresh: () => void;
};

export function TrackerCard({ result, busy, refresh }: Props) {
  return (
    <Card className="gap-2 py-4">
      <CardHeader className="items-center gap-y-0 px-4">
        <CardTitle role="heading" aria-level={3} className="leading-snug">
          <span className="bg-muted rounded px-[0.3rem] py-[0.2rem] font-mono text-sm">
            nixpkgs
          </span>{" "}
          Pull Request Tracker
        </CardTitle>
        <CardAction>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            title="Refresh branch status"
            aria-label="Refresh branch status"
            onClick={refresh}
            disabled={busy}
          >
            {busy ? <Spinner /> : <RefreshCw aria-hidden />}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent role="status" aria-busy={busy} className="px-4">
        {!result ? (
          <div className="space-y-2">
            <span className="sr-only">Checking branches…</span>
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-6 w-full" />
          </div>
        ) : typeof result === "string" ? (
          <p className="text-destructive text-sm">{result}</p>
        ) : (
          <Branches {...result} />
        )}
      </CardContent>
    </Card>
  );
}
