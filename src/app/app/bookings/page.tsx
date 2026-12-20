"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "../AppShell";
import { useQueryParams } from "@/lib/use-query-state";
import type { BookingStatus } from "@/lib/types";
import {
  bookingCode,
  formatDay,
  formatDayTime,
  formatDuration,
  formatLongDay,
  formatMoney,
  formatTime,
  initials,
  paymentBadgeClass,
  paymentLabel,
  statusBadgeClass,
  statusLabel,
} from "@/lib/format";
import { downloadIcs, googleCalendarUrl, icsContent, shareOrCopy } from "@/lib/calendar";
import { Drawer, EmptyState, ErrorNote, PageHeader, PanelSkeleton } from "@/components/ui";
import { Receipt } from "@/components/Receipt";
import { Icon } from "@/components/icons";

const STATUS_TABS: { value: "all" | BookingStatus; label: string }[] = [
  { value: "all", label: "All" },
  { value: "new", label: "New" },
  { value: "done", label: "Done" },
  { value: "cancelled", label: "Cancelled" },
  { value: "no_show", label: "No show" },
];

const STATUS_OPTIONS: BookingStatus[] = ["new", "done", "cancelled", "no_show"];

export default function BookingsPage() {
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
    olderLoading,
    loadOlderBookings,
    updateBooking,
    notify,
  } = useApp();
  const { searchParams, update } = useQueryParams();
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const statusParam = searchParams.get("status") ?? "all";
  const statusFilter: "all" | BookingStatus = STATUS_TABS.some(
    (tab) => tab.value === statusParam,
  )
    ? (statusParam as "all" | BookingStatus)
    : "all";
  const dayFilter = searchParams.get("day") ?? "";
  const selectedId = searchParams.get("booking");

  const selected = bookings.find((item) => item.id === selectedId) ?? null;

  useEffect(() => {
    setSaveError(null);
    setShareNote(null);
  }, [selectedId]);

  function setStatusFilter(value: "all" | BookingStatus) {
    update({ status: value === "all" ? null : value });
  }

  function setDayFilter(value: string) {
    update({ day: value || null });
  }

  function openBooking(id: string) {
    update({ booking: id }, { push: true });
  }

  function closeBooking() {
    update({ booking: null });
  }

  const filtered = bookings.filter((item) => {
    if (statusFilter !== "all" && item.status !== statusFilter) return false;
    if (dayFilter && item.booking_date !== dayFilter) return false;
    return true;
  });

  function tabCount(value: "all" | BookingStatus) {
    if (value === "all") return bookings.length;
    return bookings.filter((item) => item.status === value).length;
  }

  async function saveBooking(
    id: string,
    patch: { status?: BookingStatus; payment_status?: "paid" | "unpaid" },
    undoPatch: { status?: BookingStatus; payment_status?: "paid" | "unpaid" },
    message: string,
  ) {
    setBusy(true);
    setSaveError(null);
    const error = await updateBooking(id, patch);
    if (error) {
      setSaveError(error);
    } else {
      notify(message, async () => {
        const undoError = await updateBooking(id, undoPatch);
        if (undoError) setSaveError(undoError);
      });
    }
    setBusy(false);
  }

  async function shareBooking() {
    if (!selected) return;
    const text = [
      `${selected.customer_name} · ${selected.service_name ?? "Service"}`,
      `${formatLongDay(selected.booking_date)} at ${formatTime(selected.start_time)}`,
      `${formatMoney(selected.price)} · ${paymentLabel(selected.payment_status)}`,
      `Reference ${bookingCode(selected.id)}`,
    ].join("\n");
    const outcome = await shareOrCopy(text, "Booking details");
    setShareNote(
      outcome === "copied"
        ? "Copied to clipboard."
        : outcome === "shared"
          ? "Shared."
          : "Could not share. Check your browser settings.",
    );
  }

  const hasFilters = statusFilter !== "all" || Boolean(dayFilter);

  return (
    <>
      <PageHeader
        eyebrow="Bookings"
        title="Bookings"
        subtitle="Every booking for your business, newest first. Click a row to open it."
        action={
          business?.slug ? (
            <a
              href={`/book/${business.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
            >
              <Icon name="external" className="h-4 w-4" />
              Open booking page
            </a>
          ) : undefined
        }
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
            text="Add your business details, then your bookings show here."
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
            <div className="tabs" role="group" aria-label="Filter by status">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  className={`tab${statusFilter === tab.value ? " active" : ""}`}
                  onClick={() => setStatusFilter(tab.value)}
                >
                  {tab.label}
                  <span className="tab-count">{tabCount(tab.value)}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="booking-day" className="label">
                Day
              </label>
              <input
                id="booking-day"
                type="date"
                value={dayFilter}
                onChange={(event) => setDayFilter(event.target.value)}
                className="input w-[160px]"
              />
              {dayFilter ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setDayFilter("")}
                >
                  Clear day
                </button>
              ) : null}
            </div>
          </div>

          {bookingsLoading ? (
            <PanelSkeleton rows={4} />
          ) : bookingsError ? (
            <div className="card card-pad stack">
              <ErrorNote>{bookingsError}</ErrorNote>
              <div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => reloadBookings()}
                >
                  Try again
                </button>
              </div>
            </div>
          ) : bookings.length === 0 ? (
            <div className="card">
              <EmptyState
                illustration="bookings"
                title="No bookings yet."
                text="Share your booking page. New bookings show here."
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
                title="No bookings match these filters."
                text="Try another status or day."
                action={
                  hasFilters ? (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => update({ status: null, day: null })}
                    >
                      Clear filters
                    </button>
                  ) : null
                }
              />
            </div>
          ) : (
            <div className="card table-wrap mobile-cards">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date and time</th>
                    <th>Customer</th>
                    <th>Service</th>
                    <th className="num">Price</th>
                    <th>Status</th>
                    <th>Payment</th>
                    <th>
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item, index) => (
                    <tr
                      key={item.id}
                      id={`booking-row-${item.id}`}
                      className="clickable"
                      tabIndex={0}
                      onClick={() => openBooking(item.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          openBooking(item.id);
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
                            document.getElementById(`booking-row-${next.id}`)?.focus();
                          }
                        }
                      }}
                    >
                      <td className="nowrap strong">
                        {formatDayTime(item.booking_date, item.start_time)}
                      </td>
                      <td>
                        <span className="cell-user">
                          <span className="avatar">{initials(item.customer_name)}</span>
                          <span className="cell-user-name">{item.customer_name}</span>
                        </span>
                      </td>
                      <td className="muted">{item.service_name ?? "—"}</td>
                      <td className="num nowrap money">{formatMoney(item.price)}</td>
                      <td>
                        <span className={statusBadgeClass(item.status)}>
                          {statusLabel(item.status)}
                        </span>
                      </td>
                      <td>
                        <span className={paymentBadgeClass(item.payment_status)}>
                          {paymentLabel(item.payment_status)}
                        </span>
                      </td>
                      <td className="hide-mobile">
                        <span className="row-chevron">
                          <Icon name="chevronRight" className="h-4 w-4" />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {hasOlder ? (
            <div className="card card-pad toolbar">
              <p className="t-13 text-ink/64">
                Older bookings are not loaded yet. Load them to see your full history.
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={olderLoading}
                onClick={() => loadOlderBookings()}
              >
                {olderLoading ? "Loading older bookings…" : "Show older bookings"}
              </button>
            </div>
          ) : null}
        </>
      )}

      {selected ? (
        <Drawer
          eyebrow={
            <>
              Booking {bookingCode(selected.id)}
              <span className="text-ink/30">·</span>
              <span className="text-ink/46 normal-case tracking-normal">
                {formatDay(selected.booking_date)}
              </span>
            </>
          }
          title={selected.customer_name}
          subtitle={`${formatLongDay(selected.booking_date)}${
            selected.start_time ? ` · ${formatTime(selected.start_time)}` : ""
          }`}
          onClose={closeBooking}
          footer={
            <>
              <div className="sheet-foot-field">
                <label htmlFor="booking-status" className="sheet-foot-label">
                  Status
                </label>
                <select
                  id="booking-status"
                  className="input"
                  value={selected.status}
                  disabled={busy}
                  onChange={(event) => {
                    const nextStatus = event.target.value as BookingStatus;
                    // A done booking is usually paid. Mark it paid in the same
                    // step. Use "Mark as unpaid" below when payment comes later.
                    const payNow =
                      nextStatus === "done" &&
                      selected.payment_status !== "paid" &&
                      Number(selected.price) > 0;
                    saveBooking(
                      selected.id,
                      payNow
                        ? { status: nextStatus, payment_status: "paid" }
                        : { status: nextStatus },
                      payNow
                        ? {
                            status: selected.status,
                            payment_status: selected.payment_status,
                          }
                        : { status: selected.status },
                      payNow ? "Marked done and paid." : "Status saved.",
                    );
                  }}
                >
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {statusLabel(status)}
                    </option>
                  ))}
                </select>
                {selected.status !== "done" &&
                selected.payment_status !== "paid" &&
                Number(selected.price) > 0 ? (
                  <p className="t-12 text-ink/46">
                    Done also marks it paid. Change it with Mark as unpaid if the customer pays
                    later.
                  </p>
                ) : null}
              </div>
              {selected.payment_status === "paid" ? (
                <button
                  type="button"
                  disabled={busy}
                  className="btn btn-secondary"
                  onClick={() =>
                    saveBooking(
                      selected.id,
                      { payment_status: "unpaid" },
                      { payment_status: "paid" },
                      "Payment saved.",
                    )
                  }
                >
                  Mark as unpaid
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  className="btn btn-primary"
                  onClick={() =>
                    saveBooking(
                      selected.id,
                      { payment_status: "paid" },
                      { payment_status: "unpaid" },
                      "Payment saved.",
                    )
                  }
                >
                  <Icon name="check" className="h-4 w-4" />
                  {busy ? "Saving…" : "Mark as paid"}
                </button>
              )}
            </>
          }
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className={statusBadgeClass(selected.status)}>
              {statusLabel(selected.status)}
            </span>
            <span className={paymentBadgeClass(selected.payment_status)}>
              {paymentLabel(selected.payment_status)}
            </span>
          </div>

          {saveError ? <ErrorNote>{saveError}</ErrorNote> : null}

          <Receipt
            label="Booking receipt"
            code={bookingCode(selected.id)}
            rows={[
              { label: "Customer", value: selected.customer_name },
              { label: "Service", value: selected.service_name ?? "—" },
              { label: "Date", value: formatLongDay(selected.booking_date) },
              {
                label: "Time",
                value: `${formatTime(selected.start_time)}${
                  selected.end_time ? ` to ${formatTime(selected.end_time)}` : ""
                }`,
              },
            ]}
            total={formatMoney(selected.price)}
            stamp={paymentLabel(selected.payment_status)}
            stampTone={selected.payment_status === "paid" ? "paid" : "unpaid"}
          >
            <div className="receipt-actions">
              <a
                href={googleCalendarUrl({
                  title: `${selected.service_name ?? "Booking"} · ${selected.customer_name}`,
                  dateISO: selected.booking_date,
                  startTime: selected.start_time,
                  endTime: selected.end_time,
                  durationMinutes: selected.duration_minutes,
                  timezone: business?.timezone,
                  location: business?.address,
                  details: `${selected.service_name ?? "Service"} · ${formatMoney(selected.price)} · ${bookingCode(selected.id)}`,
                  uid: selected.id,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                <Icon name="calendar" className="h-4 w-4" />
                Add to calendar
              </a>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  downloadIcs(
                    `booking-${bookingCode(selected.id).replace("#", "")}.ics`,
                    icsContent({
                      title: `${selected.service_name ?? "Booking"} · ${selected.customer_name}`,
                      dateISO: selected.booking_date,
                      startTime: selected.start_time,
                      endTime: selected.end_time,
                      durationMinutes: selected.duration_minutes,
                      timezone: business?.timezone,
                      location: business?.address,
                      details: `${selected.service_name ?? "Service"} · ${formatMoney(selected.price)}`,
                      uid: selected.id,
                    }),
                  )
                }
              >
                Download .ics
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={shareBooking}>
                Share
              </button>
              {selected.customer_email ? (
                <a
                  href={`mailto:${selected.customer_email}`}
                  className="btn btn-secondary btn-sm"
                >
                  <Icon name="mail" className="h-4 w-4" />
                  Email
                </a>
              ) : null}
            </div>
            {shareNote ? (
              <p role="status" className="t-12 text-ink/64">
                {shareNote}
              </p>
            ) : null}
          </Receipt>

          <section className="flex flex-col gap-2">
            <h3 className="section-label">Booking details</h3>
            <div className="detail-panel">
              <div className="detail-row">
                <span className="detail-label">When</span>
                <span className="detail-value">
                  {formatLongDay(selected.booking_date)}
                  <br />
                  {formatTime(selected.start_time)}
                  {selected.end_time ? ` to ${formatTime(selected.end_time)}` : ""}
                  {selected.duration_minutes
                    ? ` · ${formatDuration(Number(selected.duration_minutes))}`
                    : ""}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Service</span>
                <span className="detail-value">{selected.service_name ?? "—"}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Price</span>
                <span className="detail-value money">{formatMoney(selected.price)}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Email</span>
                <span className="detail-value">
                  {selected.customer_email ? (
                    <a href={`mailto:${selected.customer_email}`}>
                      {selected.customer_email}
                    </a>
                  ) : (
                    "—"
                  )}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Phone</span>
                <span className="detail-value">
                  {selected.customer_phone ? (
                    <a href={`tel:${selected.customer_phone}`}>
                      {selected.customer_phone}
                    </a>
                  ) : (
                    "—"
                  )}
                </span>
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="section-label">Customer note</h3>
            {selected.notes ? (
              <p className="note-box">{selected.notes}</p>
            ) : (
              <p className="t-14 text-ink/46">No note from the customer.</p>
            )}
          </section>
        </Drawer>
      ) : null}
    </>
  );
}
