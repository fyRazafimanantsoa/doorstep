import type { ReactNode } from "react";

export type ReceiptRow = { label: string; value: ReactNode };

// A paper-style receipt panel. Flat cream paper, dashed rules, mono figures.
export function Receipt({
  label = "Receipt",
  code,
  rows,
  total,
  totalLabel = "Total",
  stamp,
  stampTone = "unpaid",
  children,
}: {
  label?: string;
  code?: string | null;
  rows: ReceiptRow[];
  total?: string;
  totalLabel?: string;
  stamp?: string;
  stampTone?: "paid" | "unpaid" | "free";
  children?: ReactNode;
}) {
  return (
    <div className="receipt">
      <div className="receipt-head">
        <span className="receipt-brand">Doorstep</span>
        <span className="receipt-label">{label}</span>
      </div>
      {code ? <p className="receipt-code">{code}</p> : null}
      <div className="receipt-rule" />
      <dl className="receipt-rows">
        {rows.map((row) => (
          <div key={row.label} className="receipt-row">
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
      {total !== undefined ? (
        <>
          <div className="receipt-rule dashed" />
          <div className="receipt-total">
            <span>{totalLabel}</span>
            <strong>{total}</strong>
          </div>
        </>
      ) : null}
      {stamp ? (
        <div className="receipt-stamp-row">
          <span className={`receipt-stamp ${stampTone}`}>{stamp}</span>
        </div>
      ) : null}
      {children ? <div className="receipt-foot">{children}</div> : null}
    </div>
  );
}
