"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useApp } from "./AppShell";
import type { Booking, BookingStatus } from "@/lib/types";
import { isAwaitingPayment } from "@/lib/booking-money";
import {
  addDays,
  formatDay,
  formatDayTime,
  formatLongDay,
  formatMoney,
  formatTime,
  initials,
  startOfWeek,
  statusBadgeClass,
  statusLabel,
  toDateInput,
} from "@/lib/format";
import { EmptyState, ErrorNote, PageHeader, PanelSkeleton } from "@/components/ui";
import { Icon } from "@/components/icons";
import { Illustration } from "@/components/graphics";
import WeekChart, { TrendLine, type TrendPoint, type WeekDayBar } from "@/components/charts";

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function sumPrice(list: Booking[]) {
  return list.reduce((sum, item) => sum + Number(item.price || 0), 0);
}

export default function OverviewClient() {
  const {
    business,
    businessError,
    reloadBusiness,
    bookings,
    bookingsLoading,
    bookingsError,
    reloadBookings,
    hasOlder,
    updateBooking,
    clients,
    setup,
    notify,
  } = useApp();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function quickUpdate(
    id: string,
    patch: { status?: BookingStatus; payment_status?: "paid" | "unpaid" },
    undoPatch: { status?: BookingStatus; payment_status?: "paid" | "unpaid" },
    message: string,
  ) {
    setBusyId(id);
    setActionError(null);
    const error = await updateBooking(id, patch);
    if (error) {
      setActionError(error);
    } else {
      notify(message, async () => {
        const undoError = await updateBooking(id, undoPatch);
        if (undoError) setActionError(undoError);
      });
    }
    setBusyId(null);
  }

  const today = toDateInput(new Date());
  const weekStartDate = startOfWeek(new Date());
  const weekStart = toDateInput(weekStartDate);
  const weekEnd = toDateInput(addDays(weekStartDate, 6));

  const active = useMemo(
    () => bookings.filter((item) => item.status !== "cancelled"),
    [bookings],
  );
  const todayCount = active.filter((item) => item.booking_date === today).length;
  const weekCount = active.filter(
    (item) => item.booking_date >= weekStart && item.booking_date <= weekEnd,
  ).length;

  const unpaidList = active.filter(isAwaitingPayment);
  const paidList = active.filter(
    (item) => item.payment_status === "paid" && Number(item.price) > 0,
  );
  const unpaidTotal = sumPrice(unpaidList);
  const paidTotal = sumPrice(paidList);

  const todayList = active
    .filter((item) => item.booking_date === today)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));

  const upcoming = active
    .filter((item) => item.status === "new" && item.booking_date >= today)
    .sort((a, b) =>
      a.booking_date === b.booking_date
        ? a.start_time.localeCompare(b.start_time)
        : a.booking_date.localeCompare(b.booking_date),
    )
    .slice(0, 5);

  const recentPaid = [...paidList]
    .sort((a, b) =>
      a.booking_date === b.booking_date
        ? b.start_time.localeCompare(a.start_time)
        : b.booking_date.localeCompare(a.booking_date),
    )
    .slice(0, 5);

  const weekDays: WeekDayBar[] = DAY_LABELS.map((label, index) => {
    const date = addDays(weekStartDate, index);
    const key = toDateInput(date);
    const dayList = active.filter(
      (item) => item.booking_date === key && Number(item.price) > 0,
    );
    return {
      label,
      paid: sumPrice(dayList.filter((item) => item.payment_status === "paid")),
      unpaid: sumPrice(dayList.filter((item) => item.payment_status !== "paid")),
      isToday: key === today,
    };
  });
  const weekPaid = weekDays.reduce((sum, day) => sum + day.paid, 0);
  const weekUnpaid = weekDays.reduce((sum, day) => sum + day.unpaid, 0);

  // Paid income for each of the last 30 days, for the trend line.
  const trendPoints: TrendPoint[] = (() => {
    const points: TrendPoint[] = [];
    const now = new Date();
    for (let i = 29; i >= 0; i -= 1) {
      const key = toDateInput(addDays(now, -i));
      const value = paidList
        .filter((item) => item.booking_date === key)
        .reduce((sum, item) => sum + Number(item.price || 0), 0);
      points.push({ label: formatDay(key), value });
    }
    return points;
  })();

  const checklist = [
    {
      key: "profile",
      label: "Add your business details and booking link",
      done: Boolean(business?.name && business?.slug),
      href: "/app/settings",
      cta: "Open Settings",
    },
    {
      key: "services",
      label: "Add at least one service",
      done: setup.services > 0,
      href: "/app/services",
      cta: "Services",
    },
    {
      key: "hours",
      label: "Set your opening times",
      done: setup.openDays > 0,
      href: "/app/hours",
      cta: "Opening times",
    },
    {
      key: "share",
      label: "Share your booking link with customers",
      done: clients.length > 0 || bookings.length > 0,
      href: "/app/settings",
      cta: "Get link",
    },
  ];
  const doneSteps = checklist.filter((step) => step.done).length;
  const setupComplete = doneSteps === checklist.length;

  const openBookingPage = business?.slug ? (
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
  );

  return (
    <>
      <PageHeader
        eyebrow={formatLongDay(today)}
        title="Overview"
        subtitle={
          business?.name
            ? `Today at ${business.name}`
            : "Your bookings and income at a glance"
        }
        action={openBookingPage}
      />

      {businessError ? (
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
            title="Set up your business first"
            text="Add your business details, then your bookings and income show here."
            action={
              <Link href="/app/settings" className="btn btn-primary">
                Open Settings
              </Link>
            }
          />
        </div>
      ) : bookingsLoading ? (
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
      ) : (
        <>
          {!setupComplete ? (
            <section className="card setup-card" aria-label="Setup checklist">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Finish setting up</h2>
                  <p className="card-desc">
                    {doneSteps} of {checklist.length} steps done. Each step takes a minute.
                  </p>
                </div>
                <div className="setup-progress" aria-hidden="true">
                  <span style={{ width: `${(doneSteps / checklist.length) * 100}%` }} />
                </div>
              </div>
              <ul className="setup-list">
                {checklist.map((step) => (
                  <li key={step.key} className={`setup-item${step.done ? " is-done" : ""}`}>
                    <span className="setup-check" aria-hidden="true">
                      {step.done ? <Icon name="check" className="h-3.5 w-3.5" /> : null}
                    </span>
                    <span className="setup-label">
                      {step.label}
                      <span className="sr-only">{step.done ? " (done)" : " (not done)"}</span>
                    </span>
                    {!step.done ? (
                      <Link href={step.href} className="btn btn-secondary btn-sm">
                        {step.cta}
                      </Link>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <div className="overview-kpis">
            <div className="card kpi">
              <p className="kpi-label">Today&apos;s bookings</p>
              <p className="kpi-value">{todayCount}</p>
              <p className="kpi-note">{formatDay(today)}</p>
            </div>

            <div className="card kpi">
              <p className="kpi-label">This week</p>
              <p className="kpi-value">{weekCount}</p>
              <p className="kpi-note">
                {formatDay(weekStart)} to {formatDay(weekEnd)}
              </p>
            </div>

            <div className="card kpi">
              <p className="kpi-label">Unpaid total</p>
              <p className="kpi-value">{formatMoney(unpaidTotal)}</p>
              <p className="kpi-note">
                {hasOlder ? "Last 12 months · " : ""}
                {unpaidList.length} unpaid {unpaidList.length === 1 ? "booking" : "bookings"}
              </p>
            </div>

            <div className="card kpi">
              <p className="kpi-label">Paid total</p>
              <p className="kpi-value">{formatMoney(paidTotal)}</p>
              <p className="kpi-note">
                {hasOlder ? "Paid in last 12 months" : "All time"} · {paidList.length} paid
              </p>
            </div>
          </div>

          <div className="overview-row">
            <section className="card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Income this week</h2>
                  <p className="card-desc">
                    {formatDay(weekStart)} to {formatDay(weekEnd)} · cancelled bookings do not
                    count
                  </p>
                </div>
                <div className="chart-legend">
                  <span className="chart-legend-item">
                    <span className="chart-dot paid" />
                    Paid <strong>{formatMoney(weekPaid)}</strong>
                  </span>
                  <span className="chart-legend-item">
                    <span className="chart-dot unpaid" />
                    Unpaid <strong>{formatMoney(weekUnpaid)}</strong>
                  </span>
                </div>
              </div>
              <div className="card-body">
                <WeekChart days={weekDays} />
                <div className="trend-wrap">
                  <TrendLine points={trendPoints} />
                </div>
              </div>
            </section>

            <section className="card flex flex-col">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Today</h2>
                  <p className="card-desc">{formatDay(today)}</p>
                </div>
                <span className="badge-count">{todayList.length}</span>
              </div>
              {todayList.length === 0 ? (
                <EmptyState
                  small
                  illustration="bookings"
                  title="No bookings today"
                  text="Bookings for today show here with their time and status."
                />
              ) : (
                <div className="timeline">
                  {todayList.slice(0, 6).map((item) => {
                    const unpaid = isAwaitingPayment(item);
                    const isNew = item.status === "new";
                    const donePays = isNew && unpaid;
                    const busy = busyId === item.id;
                    return (
                      <div key={item.id} className="tl-item">
                        <span
                          className={`tl-dot${unpaid ? " is-unpaid" : " is-paid"}`}
                          aria-hidden="true"
                        />
                        <Link
                          href={`/app/bookings?booking=${item.id}`}
                          className="tl-main"
                        >
                          <span className="tl-time">{formatTime(item.start_time)}</span>
                          <span className="tl-body">
                            <span className="tl-name">
                              {item.customer_name}
                              <span className={statusBadgeClass(item.status)}>
                                {statusLabel(item.status)}
                              </span>
                            </span>
                            <span className="tl-service">
                              {item.service_name ?? "Service"} · {formatMoney(item.price)}
                            </span>
                          </span>
                        </Link>
                        {unpaid || isNew ? (
                          <div className="today-actions">
                            {donePays ? (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={busy}
                                onClick={() =>
                                  quickUpdate(
                                    item.id,
                                    { status: "done", payment_status: "paid" },
                                    {
                                      status: item.status,
                                      payment_status: item.payment_status,
                                    },
                                    "Marked done and paid.",
                                  )
                                }
                              >
                                Done &amp; paid
                              </button>
                            ) : null}
                            {!isNew && unpaid ? (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={busy}
                                onClick={() =>
                                  quickUpdate(
                                    item.id,
                                    { payment_status: "paid" },
                                    { payment_status: "unpaid" },
                                    "Payment saved.",
                                  )
                                }
                              >
                                Mark paid
                              </button>
                            ) : null}
                            {isNew && !unpaid ? (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={busy}
                                onClick={() =>
                                  quickUpdate(
                                    item.id,
                                    { status: "done" },
                                    { status: item.status },
                                    "Booking marked done.",
                                  )
                                }
                              >
                                Done
                              </button>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                  {todayList.length > 6 ? (
                    <div className="px-5 py-3">
                      <Link href="/app/bookings" className="section-link">
                        View all {todayList.length} bookings
                        <Icon name="arrowRight" className="h-4 w-4" />
                      </Link>
                    </div>
                  ) : null}
                </div>
              )}
              {actionError ? (
                <div className="px-5 py-3">
                  <ErrorNote>{actionError}</ErrorNote>
                </div>
              ) : null}
            </section>
          </div>

          <div className="overview-row">
            <section className="card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Next bookings</h2>
                  <p className="card-desc">The next 5 new bookings that are coming up.</p>
                </div>
                <Link href="/app/bookings" className="section-link">
                  View all bookings
                  <Icon name="arrowRight" className="h-4 w-4" />
                </Link>
              </div>

              {upcoming.length === 0 ? (
                <EmptyState
                  illustration="bookings"
                  title={bookings.length === 0 ? "No bookings yet" : "No upcoming bookings"}
                  text={
                    bookings.length === 0
                      ? "Share your booking page to get your first booking."
                      : "New bookings that are coming up show here."
                  }
                  action={
                    bookings.length === 0 && business.slug ? (
                      <a
                        href={`/book/${business.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        <Icon name="external" className="h-4 w-4" />
                        Open booking page
                      </a>
                    ) : null
                  }
                />
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>When</th>
                        <th>Customer</th>
                        <th>Service</th>
                        <th className="num">Price</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {upcoming.map((item) => (
                        <tr key={item.id}>
                          <td className="nowrap strong">{formatDayTime(item.booking_date, item.start_time)}</td>
                          <td>
                            <Link
                              href={`/app/bookings?booking=${item.id}`}
                              className="cell-user no-underline text-ink"
                            >
                              <span className="avatar">{initials(item.customer_name)}</span>
                              <span className="cell-user-name">{item.customer_name}</span>
                            </Link>
                          </td>
                          <td className="muted">{item.service_name ?? "—"}</td>
                          <td className="num nowrap money">{formatMoney(item.price)}</td>
                          <td>
                            <span className={statusBadgeClass(item.status)}>
                              {statusLabel(item.status)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="card flex flex-col">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Paid invoices</h2>
                  <p className="card-desc">Recent paid bookings.</p>
                </div>
                <Link href="/app/income" className="section-link">
                  Income
                  <Icon name="arrowRight" className="h-4 w-4" />
                </Link>
              </div>

              {recentPaid.length === 0 ? (
                <EmptyState
                  small
                  illustration="income"
                  title="No paid invoices yet"
                  text="When you mark a booking as paid, it shows here."
                />
              ) : (
                <div className="invoice-list">
                  {recentPaid.map((item) => (
                    <div key={item.id} className="invoice-row">
                      <span className="avatar">{initials(item.customer_name)}</span>
                      <span className="invoice-main">
                        <span className="invoice-name block">{item.customer_name}</span>
                        <span className="invoice-meta block">
                          {item.service_name ?? "Service"} · {formatDay(item.booking_date)}
                        </span>
                      </span>
                      <span className="invoice-amount money">{formatMoney(item.price)}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="card-foot mt-auto">
                <span className="t-13 text-ink/64">
                  {hasOlder ? "Paid in last 12 months" : "Paid all time"}
                </span>
                <span className="t-14 font-semibold text-ink money">{formatMoney(paidTotal)}</span>
              </div>
            </section>
          </div>

          {bookings.length === 0 ? (
            <section className="card">
              <div className="flex flex-col items-center gap-6 px-6 py-8 text-center sm:flex-row sm:text-left">
                <div className="h-[110px] w-[160px] flex-none">
                  <Illustration kind="settings" />
                </div>
                <div className="flex flex-col items-center gap-2 sm:items-start">
                  <h2 className="card-title">Your booking page is ready to share</h2>
                  <p className="empty-text">
                    Send your link to customers. New bookings, clients and income show on
                    this page.
                  </p>
                  <div className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start">
                    {business.slug ? (
                      <a
                        href={`/book/${business.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary btn-sm"
                      >
                        <Icon name="external" className="h-4 w-4" />
                        Open booking page
                      </a>
                    ) : null}
                    <Link href="/app/settings" className="btn btn-secondary btn-sm">
                      Share link and widget
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          ) : null}
        </>
      )}
    </>
  );
}
