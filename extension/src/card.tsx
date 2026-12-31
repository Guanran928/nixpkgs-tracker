import { Check, CircleHelp, Clock, RefreshCw } from "lucide-react";
import type { Report } from "./tracker";

const branchStatus = {
  included: { label: "Included", Icon: Check },
  pending: { label: "Pending", Icon: Clock },
  unknown: { label: "Unknown", Icon: CircleHelp },
};

function Branches({ branches, warning }: Report) {
  return (
    <>
      {branches.length ? (
        <ul className="branches" aria-label="Downstream branches">
          {branches.map(({ name, state }) => {
            const { label, Icon } = branchStatus[state];
            return (
              <li key={name} className="branch">
                <a
                  className="branch-link"
                  href={`/NixOS/nixpkgs/tree/${encodeURIComponent(name)}`}
                >
                  {name}
                </a>
                <span className="branch-status" data-state={state}>
                  <Icon size={16} aria-hidden="true" />
                  {label}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="message">No downstream branches tracked.</p>
      )}
      {warning && <p className="message warning">{warning}</p>}
    </>
  );
}

type Props = {
  result?: Report | string;
  busy: boolean;
  refresh: () => void;
};

export function BranchTracker({ result, busy, refresh }: Props) {
  return (
    <>
      <header className="heading">
        <h3>Downstream branches</h3>
        <button
          className="refresh"
          type="button"
          title={busy ? "Checking branches…" : "Refresh branch status"}
          aria-label={busy ? "Checking branches" : "Refresh branch status"}
          aria-disabled={busy}
          onClick={() => {
            if (!busy) refresh();
          }}
        >
          <RefreshCw size={16} aria-hidden="true" />
        </button>
      </header>
      <div role="status" aria-busy={busy}>
        {!result ? (
          <p className="message">Checking branches…</p>
        ) : typeof result === "string" ? (
          <p className="message warning">{result}</p>
        ) : (
          <Branches {...result} />
        )}
      </div>
    </>
  );
}
