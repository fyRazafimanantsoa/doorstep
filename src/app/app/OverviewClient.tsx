"use client";

import { useMemo } from "react";
import { useApp } from "./AppShell";
import { useQueryParams } from "@/lib/use-query-state";
import type { Booking, BookingStatus } from "@/lib/types";
import {
  formatDay,
  formatDayTime,
  formatMoney,
  initials,
  paymentBadgeClass,
  paymentLabel,
  statusBadgeClass,
  statusLabel,
} from "@/lib/format";
import { isAwaitingPayment } from "@/lib/booking-money";
import { Drawer, EmptyState, ErrorNote, PageHeader, PanelSkeleton } from "@/components/ui";
import { Icon } from "@/components/icons";
import { Receipt } from "@/components/Receipt";
import Link from "next/link";

export default function OverviewClient() {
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
  const selectedId = searchParams.get("booking");

  const selected = bookings.find((item) => item.id === selectedId) ?? null;

  const today = new Date();
  const todayISO =
    today.getFullYear() +
    "-" +
    String(today.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(today.getDate()).padStart(2, "0");

  const todayBookings = useMemo(() => {
    return bookings
      .filter((item) => item.booking_date === todayISO && item.status !== "cancelled")
      .sort((a, b) => a.start_time.localeCompare(b.start_time));
  }, [bookings, todayISO]);

  const unpaidTotal = useMemo(() => {
    return bookings
      .filter(isAwaitingPayment)
      .reduce((sum, item) => sum + Number(item.price || 0), 0);
  }, [bookings]);

  const upcomingCount = useMemo(() => {
    return bookings.filter(
      (item) => item.status === "new" && item.booking_date >= todayISO,
    ).length;
  }, [bookings, todayISO]);

  const recentBookings = useMemo(() => {
    return [...bookings]
      .filter((item) => item.status !== "cancelled")
      .sort((a, b) =>
        a.booking_date === b.booking_date
          ? a.start_time.localeCompare(b.start_time)
          : b.booking_date.localeCompare(a.booking_date),
      )
      .slice(0, 5);
  }, [bookings]);

  async function markDone(booking: Booking) {
    const payNow =
      booking.payment_status !== "paid" && Number(booking.price) > 0;
    const { error } = await updateBooking(booking.id, {
      status: "done",
      ...(payNow ? { payment_status: "paid" } : {}),
    });
    if (error) {
      notify("We could not save this booking.");
    } else {
      notify(payNow ? "Marked done and paid." : "Status saved.");
    }
  }

  async function markPaid(booking: Booking) {
    const { error } = await updateBooking(booking.id, { payment_status: "paid" });
    if (error) {
      notify("We could not save this booking.");
    } else {
      notify("Payment saved.");
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Overview"
        subtitle="Today at a glance."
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
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="card card-pad">
              <p className="t-12 font-medium text-ink/46">Today</p>
              <p className="t-24 font-semibold text-ink">{todayBookings.length}</p>
            </div>
            <div className="card card-pad">
              <p className="t-12 font-medium text-ink/46">Unpaid</p>
              <p className="t-24 font-semibold text-ink">{formatMoney(unpaidTotal)}</p>
            </div>
            <div className="card card-pad">
              <p className="t-12 font-medium text-ink/46">Upcoming</p>
              <p className="t-24 font-semibold text-ink">{upcomingCount}</p>
            </div>
          </div>

          <div className="card card-pad stack">
            <h2 className="card-title">Today's bookings</h2>
            {todayBookings.length === 0 ? (
              <p className="t-14 text-ink/64">No bookings today.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {todayBookings.map((booking) => (
                  <li key={booking.id} className="detail-panel px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="t-14 font-semibold text-ink">
                        {booking.customer_name} · {formatDayTime(booking.booking_date, booking.start_time)}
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
                    <div className="mt-2 flex flex-wrap gap-2">
                      {booking.status === "new" ? (
                        booking.payment_status !== "paid" &&
                        Number(booking.price) > 0 ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => markDone(booking)}
                          >
                            Done & paid
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => markDone(booking)}
                          >
                            Done
                          </button>
                        )
                      ) : booking.status === "done" &&
                        booking.payment_status !== "paid" &&
                        Number(booking.price) > 0 ? (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => markPaid(booking)}
                        >
                          Mark paid
                        </button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </>
  );
}
