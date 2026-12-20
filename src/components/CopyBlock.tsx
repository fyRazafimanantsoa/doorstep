"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

/** Shared code panel for Settings and the install guide. */
export default function CodeBlock({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  async function copy() {
    setCopyError(false);
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const area = document.createElement("textarea");
        area.value = value;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(area);
        if (!ok) throw new Error("copy failed");
      }
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyError(true);
    }
  }

  return (
    <div className="codeblock">
      <div className="code-head">
        <span className="code-label">{label}</span>
        <button
          type="button"
          className="code-copy"
          onClick={copy}
          aria-label={`Copy ${label.toLowerCase()}`}
        >
          <Icon name={copied ? "check" : "copy"} className="h-3.5 w-3.5" />
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="code-panel">
        <code>{value}</code>
      </pre>
      {hint ? <p className="code-hint">{hint}</p> : null}
      {copyError ? (
        <p className="t-12 text-danger">
          Copy failed. Select the text and copy it by hand.
        </p>
      ) : null}
    </div>
  );
}
