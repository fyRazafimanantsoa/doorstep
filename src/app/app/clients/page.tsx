"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useApp } from "../AppShell";
import { useQueryParams } from "@/lib/use-query-state";
import { useUnsavedChanges } from "@/lib/use-unsaved";
import { createClient } from "@/lib/supabase/client";
import { phoneKey } from "@/lib/phone";
import type { Booking, Client } from "@/lib/types";
import {
  formatDayTime,
  formatMoney,
  initials,
  paymentBadgeClass,
  paymentLabel,
  statusBadgeClass,
  statusLabel,
} from "@/lib/format";
import { Drawer, EmptyState, ErrorNote, PageHeader, PanelSkeleton } from "@/components/ui";
import { Icon } from "@/components/icons";

function bookingMatchesClient(booking: Booking, client: Client) {
  const bEmail = (booking.customer_email ?? "").trim().toLowerCase();
  const cEmail = (client.email ?? "").trim().toLowerCase();
  if (bEmail && cEmail && bEmail === cEmail) return true;
  const bPhone = phoneKey(booking.customer_phone);
  const cPhone = phoneKey(client.phone);
  if (bPhone && cPhone && bPhone === cPhone) return true;
  if (!bEmail && !bPhone) {
    return booking.customer_name.trim().toLowerCase() === client.name.trim().toLowerCase();
  }
  return false;
}

export default function ClientsPage() {
  const {
    business,
    businessLoading,
    businessError,
    reloadBusiness,
    bookings,
    bookingsLoading,
    bookingsError,
    reloadBookings,
    hasOlder,
    ensureAllBookings,
    clients,
    setClients,
    clientsLoading,
    clientsError,
    reloadClients,
    notify,
  } = useApp();
  const { searchParams, update } = useQueryParams();
  const [notes, setNotes] = useState("");
  const [notesDirty, setNotesDirty] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [mergeError, setMergeError] = useState<string | null>(null);
  const [mergingKey, setMergingKey] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const search = searchParams.get("q") ?? "";
  const selectedId = searchParams.get("client");

  const businessId = business?.id ?? null;

  useUnsavedChanges(notesDirty);

  // Visit counts look at the full booking history.
  useEffect(() => {
    if (business && hasOlder) {
      ensureAllBookings();
    }
  }, [business, hasOlder, ensureAllBookings]);

  // "/" jumps to the search box.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) {
        return;
      }
      event.preventDefault();
      searchRef.current?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Count visits and last visit once for all clients, not once per row.
  const visitsByClient = useMemo(() => {
    const map = new Map<string, { count: number; last: string }>();
    const list = bookings
      .filter((booking) => booking.status !== "cancelled")
      .map((booking) => ({
        email: (booking.customer_email ?? "").trim().toLowerCase(),
        phone: phoneKey(booking.customer_phone),
        name: booking.customer_name.trim().toLowerCase(),
        date: booking.booking_date,
      }));

    for (const client of clients) {
      const cEmail = (client.email ?? "").trim().toLowerCase();
      const cPhone = phoneKey(client.phone);
      const cName = client.name.trim().toLowerCase();
      let count = 0;
      let last = "";
      for (const item of list) {
        let match = false;
        if (cEmail && item.email && cEmail === item.email) match = true;
        else if (cPhone && item.phone && cPhone === item.phone) match = true;
        else if (!item.email && !item.phone && item.name === cName) match = true;
        if (match) {
          count += 1;
          if (item.date > last) last = item.date;
        }
      }
      map.set(client.id, { count, last });
    }
    return map;
  }, [bookings, clients]);

  const selected = clients.find((item) => item.id === selectedId) ?? null;

  // Clients that share an email or phone number are probably the same person.
  // This can happen when a phone number is typed in two ways or left out.
  const duplicateGroups = useMemo(() => {
    const parent = clients.map((_, index) => index);
    const find = (index: number): number => {
      let root = index;
      while (parent[root] !== root) root = parent[root];
      let step = index;
      while (parent[step] !== step) {
        const next = parent[step];
        parent[step] = root;
        step = next;
      }
      return root;
    };
    const union = (a: number, b: number) => {
      const ra = find(a);
      const rb = find(b);
      if (ra !== rb) parent[rb] = ra;
    };
    const byEmail = new Map<string, number>();
    const byPhone = new Map<string, number>();
    clients.forEach((client, index) => {
      const email = (client.email ?? "").trim().toLowerCase();
      if (email) {
        if (byEmail.has(email)) union(byEmail.get(email)!, index);
        else byEmail.set(email, index);
      }
      const phone = phoneKey(client.phone);
      if (phone) {
        if (byPhone.has(phone)) union(byPhone.get(phone)!, index);
        else byPhone.set(phone, index);
      }
    });
    const groups = new Map<number, Client[]>();
    clients.forEach((client, index) => {
      const root = find(index);
      const list = groups.get(root) ?? [];
      list.push(client);
      groups.set(root, list);
    });
    return [...groups.values()]
      .filter((list) => list.length > 1)
      .map((list) =>
        [...list].sort((a, b) => (a.created_at ?? "").localeCompare(b.created_at ?? "")),
      );
  }, [clients]);

  async function mergeClients(group: Client[]) {
    const [primary, ...others] = group;
    if (!primary || others.length === 0) return;
    const question = `Merge these clients into ${primary.name}? Their notes and contact details stay in one place.`;
    if (!window.confirm(question)) return;
    setMergingKey(primary.id);
    setMergeError(null);
    const supabase = createClient();
    // These columns are text with an empty default, not null. Send "" to clear.
    const merged = {
      email: primary.email || others.find((item) => item.email)?.email || "",
      phone: primary.phone || others.find((item) => item.phone)?.phone || "",
      notes: [primary.notes, ...others.map((item) => item.notes)]
        .map((value) => (value ?? "").trim())
        .filter(Boolean)
        .join("\n"),
      updated_at: new Date().toISOString(),
    };
    const { data, error: updateError } = await supabase
      .from("clients")
      .update(merged)
      .eq("id", primary.id)
      .select("*")
      .single();
    if (updateError) {
      setMergeError("We could not merge these clients. Check your connection and try again.");
      setMergingKey(null);
      return;
    }
    const extraIds = others.map((item) => item.id);
    const { error: deleteError } = await supabase
      .from("clients")
      .delete()
      .in("id", extraIds);
    if (deleteError) {
      setMergeError(
        "We saved the details, but could not remove the extra client. Reload the page and try again.",
      );
      reloadClients();
      setMergingKey(null);
      return;
    }
    const updated = data as Client;
    setClients((current) =>
      current
        .filter((item) => !extraIds.includes(item.id))
        .map((item) => (item.id === updated.id ? updated : item)),
    );
    if (selectedId && extraIds.includes(selectedId)) update({ client: primary.id });
    notify("Clients merged.");
    setMergingKey(null);
  }

  // Fill the notes box when a client opens, for example from a shared link.
  useEffect(() => {
    if (!selectedId) {
      setNotes("");
      setNotesDirty(false);
      setSaveError(null);
      return;
    }
    const match = clients.find((item) => item.id === selectedId);
    if (match) {
      setNotes(match.notes ?? "");
      setNotesDirty(false);
      setSaveError(null);
    }
    // Only run when the open client changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const clientBookings = selected
    ? bookings.filter((booking) => bookingMatchesClient(booking, selected))
    : [];

  const query = search.trim().toLowerCase();
  const queryDigits = query.replace(/\D/g, "");
  const filtered = query
    ? clients.filter((client) => {
        if (client.name.toLowerCase().includes(query)) return true;
        if ((client.email ?? "").toLowerCase().includes(query)) return true;
        const phone = (client.phone ?? "").toLowerCase();
        if (phone.includes(query)) return true;
        if (queryDigits.length >= 3) {
          return phone.replace(/\D/g, "").includes(queryDigits);
        }
        return false;
      })
    : clients;

  function openClient(client: Client) {
    if (notesDirty && !window.confirm("You have unsaved notes. Open another client?")) {
      return;
    }
    setNotes(client.notes ?? "");
    setNotesDirty(false);
    setSaveError(null);
    update({ client: client.id }, { push: true });
  }

  function closeClient() {
    if (notesDirty && !window.confirm("You have unsaved notes. Close without saving?")) {
      return;
    }
    update({ client: null });
  }

  async function saveNotes() {
    if (!selected) return;
    setSavingNotes(true);
    setSaveError(null);
    const supabase = createClient();
    const { data, error: updateError } = await supabase
      .from("clients")
      .update({ notes: notes.trim(), updated_at: new Date().toISOString() })
      .eq("id", selected.id)
      .select("*")
      .single();

    if (updateError) {
      setSaveError("We could not save these notes. Check your connection and try again.");
    } else {
      const updated = data as Client;
      setClients((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setNotesDirty(false);
      notify("Notes saved.");
    }
    setSavingNotes(false);
  }

  const pageError = clientsError ?? bookingsError;

  return (
    <>
      <PageHeader
        eyebrow="Clients"
        title="Clients"
        subtitle="People who booked with you. Their details come from bookings."
      />

      {businessLoading ? (
        <PanelSkeleton rows={3} />
      ) : businessError ? (
        <div className="card card-pad stack">
          <ErrorNote>{businessError}</ErrorNote>
          <div>
            <button type="button" className="btn btn-primary" onClick={reloadBusiness}>
              Try again
            </button>
          </div>
        </div>
      ) : !business ? (
        <div className="card">
          <EmptyState
            illustration="settings"
            title="Set up your business first."
            text="Add your business details, then your clients show here."
            action={
              <Link href="/app/settings" className="btn btn-primary">
                Open Settings
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <div className="card card-pad toolbar">
            <div className="input-search w-full max-w-sm">
              <Icon name="search" className="h-4 w-4" />
              <input
                ref={searchRef}
                id="client-search"
                type="search"
                value={search}
                onChange={(event) => update({ q: event.target.value || null })}
                placeholder="Search name, email or phone"
                className="input"
                aria-label="Search clients by name, email or phone"
                aria-keyshortcuts="/"
              />
            </div>
            <p className="t-13 text-ink/64">
              {clients.length} {clients.length === 1 ? "client" : "clients"}
              <span className="desktop-only"> · Press / to search</span>
            </p>
          </div>

          {!pageError && !clientsLoading && !bookingsLoading && !hasOlder && duplicateGroups.length > 0 ? (
            <section className="card card-pad stack" aria-label="Possible duplicate clients">
              <div>
                <h2 className="card-title">Possible duplicate clients</h2>
                <p className="card-desc">
                  These clients share an email or phone number. Merge them so visits and notes
                  stay in one place.
                </p>
              </div>
              {mergeError ? <ErrorNote>{mergeError}</ErrorNote> : null}
              <div className="flex flex-col gap-2">
                {duplicateGroups.map((group) => (
                  <div
                    key={group.map((item) => item.id).join("-")}
                    className="detail-panel flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <ul className="flex min-w-0 flex-col gap-1">
                      {group.map((item) => (
                        <li key={item.id} className="t-13 text-ink/80">
                          <span className="font-semibold text-ink">{item.name}</span>
                          {" · "}
                          {[item.email, item.phone].filter(Boolean).join(" · ") ||
                            "No contact details"}
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={mergingKey !== null}
                      onClick={() => mergeClients(group)}
                    >
                      {mergingKey === group[0].id ? "Merging…" : "Merge as one client"}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {pageError ? (
            <div className="card card-pad stack">
              <ErrorNote>{pageError}</ErrorNote>
              <div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    reloadClients();
                    reloadBookings();
                  }}
                >
                  Try again
                </button>
              </div>
            </div>
          ) : clientsLoading || bookingsLoading || hasOlder ? (
            <PanelSkeleton rows={5} />
          ) : clients.length === 0 ? (
            <div className="card">
              <EmptyState
                illustration="clients"
                title="No clients yet."
                text="A client is added automatically when someone books with you."
                action={
                  business.slug ? (
                    <a
                      href={`/book/${business.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary"
                    >
                      <Icon name="external" className="h-4 w-4" />
                      Open booking page
                    </a>
                  ) : (
                    <Link href="/app/settings" className="btn btn-primary">
                      Set up booking link
                    </Link>
                  )
                }
              />
            </div>
          ) : filtered.length === 0 ? (
            <div className="card">
              <EmptyState
                illustration="search"
                title="No clients match that search."
                text="Try a shorter name, email or phone number."
                action={
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => update({ q: null })}
                  >
                    Clear search
                  </button>
                }
              />
            </div>
          ) : (
            <div className="card table-wrap mobile-cards">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Visits</th>
                    <th>Last visit</th>
                    <th>
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((client, index) => {
                    const visits = visitsByClient.get(client.id) ?? { count: 0, last: "" };
                    return (
                      <tr
                        key={client.id}
                        id={`client-row-${client.id}`}
                        className="clickable"
                        tabIndex={0}
                        onClick={() => openClient(client)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            openClient(client);
                            return;
                          }
                          if (
                            event.key === "ArrowDown" ||
                            event.key === "ArrowUp" ||
                            event.key === "Home" ||
                            event.key === "End"
                          ) {
                            event.preventDefault();
                            const next =
                              event.key === "ArrowDown"
                                ? filtered[index + 1]
                                : event.key === "ArrowUp"
                                  ? filtered[index - 1]
                                  : event.key === "Home"
                                    ? filtered[0]
                                    : filtered[filtered.length - 1];
                            if (next) {
                              document.getElementById(`client-row-${next.id}`)?.focus();
                            }
                          }
                        }}
                      >
                        <td>
                          <span className="cell-user">
                            <span className="avatar">{initials(client.name)}</span>
                            <span className="cell-user-name">{client.name}</span>
                          </span>
                        </td>
                        <td className="muted">{client.email || "—"}</td>
                        <td className="muted nowrap">{client.phone || "—"}</td>
                        <td>
                          <span className="badge-count">{visits.count}</span>
                        </td>
                        <td className="nowrap muted">
                          {visits.last ? formatDayTime(visits.last, null) : "—"}
                        </td>
                        <td className="hide-mobile">
                          <span className="row-chevron">
                            <Icon name="chevronRight" className="h-4 w-4" />
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {selected ? (
        <Drawer
          eyebrow="Client"
          title={selected.name}
          subtitle={
            [selected.email, selected.phone].filter(Boolean).join(" · ") ||
            "No contact details"
          }
          onClose={closeClient}
          footer={
            <>
              <button
                type="button"
                className="btn btn-primary"
                disabled={savingNotes || !notesDirty}
                onClick={saveNotes}
              >
                {savingNotes ? "Saving…" : "Save notes"}
              </button>
              {notesDirty ? (
                <span className="t-12 text-ink/64">Unsaved changes</span>
              ) : null}
            </>
          }
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge no-dot badge-muted">
              {clientBookings.length} {clientBookings.length === 1 ? "booking" : "bookings"}
            </span>
            {selected.email ? (
              <a href={`mailto:${selected.email}`} className="btn btn-secondary btn-sm">
                <Icon name="mail" className="h-3.5 w-3.5" />
                Email
              </a>
            ) : null}
            {selected.phone ? (
              <a href={`tel:${selected.phone}`} className="btn btn-secondary btn-sm">
                <Icon name="phone" className="h-3.5 w-3.5" />
                Call
              </a>
            ) : null}
          </div>

          <section className="flex flex-col gap-2">
            <label htmlFor="client-notes" className="section-label">
              Notes
            </label>
            <textarea
              id="client-notes"
              rows={4}
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value);
                setNotesDirty(true);
              }}
              placeholder="Add a note about this client."
              className="input"
            />
            {saveError ? <ErrorNote>{saveError}</ErrorNote> : null}
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="section-label">Bookings ({clientBookings.length})</h3>
            {clientBookings.length === 0 ? (
              <p className="t-14 text-ink/64">No bookings found for this client.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {clientBookings.map((booking) => (
                  <li key={booking.id} className="detail-panel px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="t-14 font-semibold text-ink">
                        {formatDayTime(booking.booking_date, booking.start_time)}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={statusBadgeClass(booking.status)}>
                          {statusLabel(booking.status)}
                        </span>
                        <span className={paymentBadgeClass(booking.payment_status)}>
                          {paymentLabel(booking.payment_status)}
                        </span>
                      </div>
                    </div>
                    <p className="t-13 mt-1 text-ink/64">
                      {booking.service_name ?? "Service"} ·{" "}
                      <span className="money">{formatMoney(booking.price)}</span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </Drawer>
      ) : null}
    </>
  );
}
