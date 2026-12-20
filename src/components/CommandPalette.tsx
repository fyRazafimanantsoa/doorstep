"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Booking, Client } from "@/lib/types";
import { formatDayTime, formatMoney } from "@/lib/format";
import { Icon, type IconName } from "@/components/icons";

export type PalettePage = { href: string; label: string; icon: IconName };

type Item = {
  key: string;
  group: string;
  title: string;
  meta: string;
  icon: IconName;
  run: () => void;
};

// Quick search over pages, bookings and clients. Opens with Ctrl+K or Cmd+K.
export default function CommandPalette({
  open,
  onClose,
  pages,
  bookings,
  clients,
}: {
  open: boolean;
  onClose: () => void;
  pages: PalettePage[];
  bookings: Booking[];
  clients: Client[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActive(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => window.clearTimeout(timer);
  }, [open]);

  const items = useMemo<Item[]>(() => {
    const q = query.trim().toLowerCase();
    const go = (href: string) => {
      onClose();
      router.push(href);
    };

    const pageItems: Item[] = pages
      .filter((page) => !q || page.label.toLowerCase().includes(q))
      .map((page) => ({
        key: `page-${page.href}`,
        group: "Pages",
        title: page.label,
        meta: "Open page",
        icon: page.icon,
        run: () => go(page.href),
      }));

    if (!q) return pageItems;

    const bookingItems: Item[] = bookings
      .filter((booking) => {
        const hay = [
          booking.customer_name,
          booking.service_name ?? "",
          booking.booking_date,
          booking.customer_email ?? "",
          booking.customer_phone ?? "",
          booking.id.slice(0, 6),
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 6)
      .map((booking) => ({
        key: `booking-${booking.id}`,
        group: "Bookings",
        title: `${booking.customer_name} · ${booking.service_name ?? "Service"}`,
        meta: `${formatDayTime(booking.booking_date, booking.start_time)} · ${formatMoney(booking.price)}`,
        icon: "calendar" as IconName,
        run: () => go(`/app/bookings?booking=${booking.id}`),
      }));

    const clientItems: Item[] = clients
      .filter((client) => {
        const hay = [client.name, client.email ?? "", client.phone ?? ""]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 6)
      .map((client) => ({
        key: `client-${client.id}`,
        group: "Clients",
        title: client.name,
        meta: client.email || client.phone || "Client",
        icon: "users" as IconName,
        run: () => go(`/app/clients?client=${client.id}`),
      }));

    return [...pageItems, ...bookingItems, ...clientItems];
  }, [bookings, clients, onClose, pages, query, router]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActive((value) => (items.length ? (value + 1) % items.length : 0));
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setActive((value) => (items.length ? (value - 1 + items.length) % items.length : 0));
      } else if (event.key === "Enter") {
        const item = items[active];
        if (item) {
          event.preventDefault();
          item.run();
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, items, onClose, open]);

  useEffect(() => {
    if (!open) return;
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    node?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  if (!open) return null;

  let lastGroup = "";

  return (
    <div className="palette-layer">
      <div className="palette-backdrop" onClick={onClose} aria-hidden="true" />
      <div
        className="palette"
        role="dialog"
        aria-modal="true"
        aria-label="Search Doorstep"
      >
        <div className="palette-head">
          <Icon name="search" className="h-4 w-4 text-ink/46" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search bookings, clients and pages…"
            className="palette-input"
            aria-label="Search bookings, clients and pages"
          />
          <kbd className="palette-kbd">Esc</kbd>
        </div>
        <div className="palette-list" ref={listRef} role="listbox" aria-label="Results">
          {items.length === 0 ? (
            <p className="palette-empty">
              No matches. Try a customer name, a service or a date.
            </p>
          ) : (
            items.map((item, index) => {
              const showGroup = item.group !== lastGroup;
              lastGroup = item.group;
              return (
                <div key={item.key}>
                  {showGroup ? <p className="palette-group">{item.group}</p> : null}
                  <button
                    type="button"
                    role="option"
                    aria-selected={index === active}
                    data-index={index}
                    className={`palette-item${index === active ? " active" : ""}`}
                    onMouseEnter={() => setActive(index)}
                    onClick={item.run}
                  >
                    <Icon name={item.icon} className="h-4 w-4 flex-none text-ink/46" />
                    <span className="palette-main">
                      <span className="palette-title">{item.title}</span>
                      <span className="palette-meta">{item.meta}</span>
                    </span>
                    <Icon name="arrowRight" className="h-3.5 w-3.5 flex-none text-ink/30" />
                  </button>
                </div>
              );
            })
          )}
        </div>
        <div className="palette-foot">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> move
          </span>
          <span>
            <kbd>Enter</kbd> open
          </span>
          <span>
            <kbd>Ctrl K</kbd> search
          </span>
        </div>
      </div>
    </div>
  );
}
