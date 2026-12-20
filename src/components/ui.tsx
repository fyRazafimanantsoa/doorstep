"use client";

import { useEffect, type ReactNode } from "react";
import { Icon } from "./icons";
import { Illustration, type IllustrationKind } from "./graphics";

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div className="min-w-0">
        {eyebrow ? <p className="page-eyebrow">{eyebrow}</p> : null}
        <h1 className="page-title">{title}</h1>
        <p className="page-subtitle">{subtitle}</p>
      </div>
      {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
    </header>
  );
}

export function PanelSkeleton({ rows = 3 }: { rows?: number }) {
  const widths = ["w-full", "w-5/6", "w-2/3", "w-1/2"];
  return (
    <div className="card card-pad skeleton-card" aria-busy="true" aria-label="Loading">
      <div className="skeleton-line skeleton-title w-40" />
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className={`skeleton-line ${widths[index % widths.length]}`} />
      ))}
    </div>
  );
}

export function SavedNote({ children }: { children?: ReactNode }) {
  return (
    <span role="status" className="alert-ok">
      <Icon name="check" className="h-4 w-4" />
      {children ?? "Saved"}
    </span>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="alert alert-error">
      {children}
    </p>
  );
}

export function EmptyState({
  illustration,
  title,
  text,
  action,
  small,
}: {
  illustration?: IllustrationKind;
  title: string;
  text?: string;
  action?: ReactNode;
  small?: boolean;
}) {
  return (
    <div className={`empty${small ? " empty-sm" : ""}`}>
      {illustration ? (
        <div className="empty-art" aria-hidden="true">
          <Illustration kind={illustration} />
        </div>
      ) : null}
      <p className="empty-title">{title}</p>
      {text ? <p className="empty-text">{text}</p> : null}
      {action ? <div className="empty-action">{action}</div> : null}
    </div>
  );
}

export function Drawer({
  eyebrow,
  title,
  subtitle,
  onClose,
  footer,
  children,
}: {
  eyebrow?: ReactNode;
  title: string;
  subtitle?: string;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} aria-hidden="true" />
      <aside className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet-head">
          <div className="min-w-0">
            {eyebrow ? <p className="sheet-eyebrow">{eyebrow}</p> : null}
            <h2 className="sheet-title">{title}</h2>
            {subtitle ? <p className="sheet-sub">{subtitle}</p> : null}
          </div>
          <button type="button" onClick={onClose} className="sheet-close" aria-label="Close panel">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
        {footer ? <div className="sheet-foot">{footer}</div> : null}
      </aside>
    </>
  );
}
