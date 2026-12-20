"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { BOOKING_COLUMNS, CLIENT_COLUMNS } from "@/lib/supabase/columns";
import { bookingWindowStart, sortBookings } from "@/lib/booking-window";
import { isAwaitingPayment } from "@/lib/booking-money";
import type { SetupCounts } from "@/lib/supabase/queries";
import type { Booking, BookingStatus, Business, Client } from "@/lib/types";
import {
  formatDayTime,
  formatMoney,
  initials,
  toDateInput,
} from "@/lib/format";
import { DoorIcon } from "@/components/Logo";
import { Icon, type IconName } from "@/components/icons";
import CommandPalette, { type PalettePage } from "@/components/CommandPalette";
import SignOutButton from "./SignOutButton";

type BookingPatch = {
  status?: BookingStatus;
  payment_status?: "paid" | "unpaid";
};

type AppContextValue = {
  userId: string;
  email: string;
  business: Business | null;
  businessLoading: boolean;
  businessError: string | null;
  setBusiness: (business: Business) => void;
  reloadBusiness: () => Promise<void>;
  bookings: Booking[];
  setBookings: (update: Booking[] | ((current: Booking[]) => Booking[])) => void;
  bookingsLoading: boolean;
  bookingsError: string | null;
  reloadBookings: () => Promise<void>;
  hasOlder: boolean;
  olderLoading: boolean;
  loadOlderBookings: () => Promise<void>;
  ensureAllBookings: () => Promise<void>;
  updateBooking: (id: string, patch: BookingPatch) => Promise<string | null>;
  clients: Client[];
  setClients: (update: Client[] | ((current: Client[]) => Client[])) => void;
  clientsLoading: boolean;
  clientsError: string | null;
  reloadClients: () => Promise<void>;
  setup: SetupCounts;
  notify: (message: string, undo?: () => void | Promise<void>) => void;
};

const AppContext = createContext<AppContextValue | null>(null);

export function useApp() {
  const value = useContext(AppContext);
  if (!value) {
    throw new Error("useApp must be used inside AppShell.");
  }
  return value;
}

const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/app", label: "Overview", icon: "home" },
  { href: "/app/bookings", label: "Bookings", icon: "calendar" },
  { href: "/app/clients", label: "Clients", icon: "users" },
  { href: "/app/services", label: "Services", icon: "tag" },
  { href: "/app/hours", label: "Opening times", icon: "clock" },
  { href: "/app/income", label: "Income", icon: "wallet" },
  { href: "/app/settings", label: "Settings", icon: "settings" },
];

const LOAD_FAILED =
  "We could not load your bookings. Check your connection and try again.";

const TOAST_MS = 6000;
const SYNC_AFTER_MS = 30000;

type ToastState = {
  id: number;
  message: string;
  undo?: () => void | Promise<void>;
} | null;

export default function AppShell({
  userId,
  email,
  initialBusiness,
  initialBookings,
  initialHasOlder,
  initialClients,
  initialSetup,
  initialClientsError,
  initialBusinessError,
  children,
}: {
  userId: string;
  email: string;
  initialBusiness: Business | null;
  initialBookings: Booking[];
  initialHasOlder: boolean;
  initialClients: Client[];
  initialSetup: SetupCounts;
  initialClientsError: string | null;
  initialBusinessError: string | null;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [business, setBusiness] = useState<Business | null>(initialBusiness);
  const [businessLoading, setBusinessLoading] = useState(false);
  const [businessError, setBusinessError] = useState<string | null>(initialBusinessError);
  const [bookings, setBookings] = useState<Booking[]>(initialBookings);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsError, setBookingsError] = useState<string | null>(null);
  const [hasOlder, setHasOlder] = useState(initialHasOlder);
  const [olderLoading, setOlderLoading] = useState(false);
  const [clients, setClients] = useState<Client[]>(initialClients);
  const [clientsLoading, setClientsLoading] = useState(false);
  const [clientsError, setClientsError] = useState<string | null>(initialClientsError);
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastSeq = useRef(0);
  const lastSync = useRef(Date.now());
  const loadedAll = useRef(!initialHasOlder);
  const businessId = business?.id ?? null;

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const notify = useCallback((message: string, undo?: () => void | Promise<void>) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastSeq.current += 1;
    setToast({ id: toastSeq.current, message, undo });
    toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  async function handleUndo() {
    const current = toast;
    if (!current?.undo) return;
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(null);
    await current.undo();
    notify("Change undone.");
  }

  // Ctrl+K or Cmd+K opens search from any page.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((value) => !value);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const reloadBusiness = useCallback(async () => {
    setBusinessLoading(true);
    setBusinessError(null);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("businesses")
      .select("*")
      .eq("owner_id", userId)
      .maybeSingle();

    if (error) {
      setBusinessError("We could not load your business. Check your connection and try again.");
    } else {
      setBusiness((data as Business | null) ?? null);
    }
    setBusinessLoading(false);
  }, [userId]);

  const reloadBookings = useCallback(async () => {
    if (!businessId) return;
    setBookingsLoading(true);
    setBookingsError(null);
    const supabase = createClient();
    const since = bookingWindowStart();
    const [list, older] = await Promise.all([
      supabase
        .from("bookings")
        .select(BOOKING_COLUMNS)
        .eq("business_id", businessId)
        .gte("booking_date", since)
        .order("booking_date", { ascending: false })
        .order("start_time", { ascending: false }),
      supabase
        .from("bookings")
        .select("id")
        .eq("business_id", businessId)
        .lt("booking_date", since)
        .limit(1),
    ]);

    if (list.error) {
      setBookingsError(LOAD_FAILED);
    } else {
      loadedAll.current = false;
      setBookings((list.data ?? []) as Booking[]);
      setHasOlder(!older.error && (older.data ?? []).length > 0);
      lastSync.current = Date.now();
    }
    setBookingsLoading(false);
  }, [businessId]);

  const loadOlderBookings = useCallback(async () => {
    if (!businessId || olderLoading) return;
    setOlderLoading(true);
    setBookingsError(null);
    const supabase = createClient();
    const since = bookingWindowStart();
    const { data, error } = await supabase
      .from("bookings")
      .select(BOOKING_COLUMNS)
      .eq("business_id", businessId)
      .lt("booking_date", since)
      .order("booking_date", { ascending: false })
      .order("start_time", { ascending: false });

    if (error) {
      setBookingsError(LOAD_FAILED);
    } else {
      loadedAll.current = true;
      setBookings((current) => {
        const have = new Set(current.map((item) => item.id));
        const extra = ((data ?? []) as Booking[]).filter((item) => !have.has(item.id));
        return sortBookings([...current, ...extra]);
      });
      setHasOlder(false);
    }
    setOlderLoading(false);
  }, [businessId, olderLoading]);

  const ensureAllBookings = useCallback(async () => {
    if (hasOlder) await loadOlderBookings();
  }, [hasOlder, loadOlderBookings]);

  const updateBooking = useCallback(async (id: string, patch: BookingPatch) => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("bookings")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select(BOOKING_COLUMNS)
      .single();

    if (error) {
      return "We could not save this booking. Check your connection and try again.";
    }
    const updated = data as Booking;
    setBookings((current) =>
      current.map((item) => (item.id === updated.id ? updated : item)),
    );
    return null;
  }, []);

  const reloadClients = useCallback(async () => {
    if (!businessId) return;
    setClientsLoading(true);
    setClientsError(null);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("clients")
      .select(CLIENT_COLUMNS)
      .eq("business_id", businessId)
      .order("name", { ascending: true });

    if (error) {
      setClientsError("We could not load your clients. Check your connection and try again.");
    } else {
      setClients((data ?? []) as Client[]);
      lastSync.current = Date.now();
    }
    setClientsLoading(false);
  }, [businessId]);

  // Quiet refresh: load fresh data without a loading skeleton. Runs when the
  // tab becomes active again after some time away.
  const syncAll = useCallback(async () => {
    if (!businessId) return;
    const supabase = createClient();
    const since = bookingWindowStart();
    const bookingsQuery = supabase
      .from("bookings")
      .select(BOOKING_COLUMNS)
      .eq("business_id", businessId);
    const list = await (loadedAll.current
      ? bookingsQuery
      : bookingsQuery.gte("booking_date", since)
    )
      .order("booking_date", { ascending: false })
      .order("start_time", { ascending: false });

    const [biz, older, cl] = await Promise.all([
      supabase.from("businesses").select("*").eq("owner_id", userId).maybeSingle(),
      loadedAll.current
        ? Promise.resolve({ data: [], error: null })
        : supabase
            .from("bookings")
            .select("id")
            .eq("business_id", businessId)
            .lt("booking_date", since)
            .limit(1),
      supabase
        .from("clients")
        .select(CLIENT_COLUMNS)
        .eq("business_id", businessId)
        .order("name", { ascending: true }),
    ]);

    if (!biz.error) setBusiness((biz.data as Business | null) ?? null);
    if (!list.error) {
      setBookings(sortBookings((list.data ?? []) as Booking[]));
      if (!loadedAll.current) {
        setHasOlder(!older.error && ((older.data ?? []) as unknown[]).length > 0);
      }
    }
    if (!cl.error) setClients((cl.data ?? []) as Client[]);
    lastSync.current = Date.now();
  }, [businessId, userId]);

  useEffect(() => {
    function onActive() {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastSync.current < SYNC_AFTER_MS) return;
      lastSync.current = Date.now();
      syncAll();
    }
    document.addEventListener("visibilitychange", onActive);
    window.addEventListener("focus", onActive);
    return () => {
      document.removeEventListener("visibilitychange", onActive);
      window.removeEventListener("focus", onActive);
    };
  }, [syncAll]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Small summary for the sidebar: today, unpaid total and next booking.
  const summary = useMemo(() => {
    const today = toDateInput(new Date());
    const active = bookings.filter((item) => item.status !== "cancelled");
    const todayCount = active.filter((item) => item.booking_date === today).length;
    const unpaid = active
      .filter(isAwaitingPayment)
      .reduce((sum, item) => sum + Number(item.price || 0), 0);
    const next = active
      .filter((item) => item.status === "new" && item.booking_date >= today)
      .sort((a, b) =>
        a.booking_date === b.booking_date
          ? a.start_time.localeCompare(b.start_time)
          : a.booking_date.localeCompare(b.booking_date),
      )[0];
    return { todayCount, unpaid, next };
  }, [bookings]);

  function isActive(href: string) {
    if (href === "/app") return pathname === "/app";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const slug = business?.slug ?? null;
  const palettePages: PalettePage[] = NAV.map((item) => ({
    href: item.href,
    label: item.label,
    icon: item.icon,
  }));

  const sidebar = (
    <aside
      className={`app-sidebar${menuOpen ? " is-open" : ""}`}
      aria-label="Dashboard menu"
    >
      <Link href="/app" className="flex items-center gap-3 px-2">
        <DoorIcon className="h-5 w-5 flex-none text-amber" />
        <span className="font-display t-20 font-semibold tracking-tight text-cream">
          Doorstep
        </span>
      </Link>

      <nav className="flex flex-col gap-1" aria-label="Dashboard pages">
        <p className="t-12 mb-2 px-3 font-medium text-cream/45">Menu</p>
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`nav-item${isActive(item.href) ? " active" : ""}`}
            aria-current={isActive(item.href) ? "page" : undefined}
          >
            <Icon name={item.icon} className="h-4 w-4 flex-none" />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-3">
        <div className="sidebar-card">
          <p className="t-12 font-medium text-cream/64">At a glance</p>
          <dl className="sidebar-summary">
            <div className="sidebar-sum-row">
              <dt>Today</dt>
              <dd>{summary.todayCount}</dd>
            </div>
            <div className="sidebar-sum-row">
              <dt>Unpaid</dt>
              <dd>{formatMoney(summary.unpaid)}</dd>
            </div>
            <div className="sidebar-sum-row">
              <dt>Next</dt>
              <dd>
                {summary.next
                  ? formatDayTime(summary.next.booking_date, summary.next.start_time)
                  : "None"}
              </dd>
            </div>
          </dl>
          {slug ? (
            <a
              href={`/book/${slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="sidebar-link mt-1"
            >
              Open booking page
              <Icon name="arrowRight" className="h-3.5 w-3.5" />
            </a>
          ) : (
            <Link href="/app/settings" className="sidebar-link mt-1">
              Open Settings
              <Icon name="arrowRight" className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        <div className="flex flex-col gap-2 border-t border-cream/12 pt-3">
          <a
            href="mailto:ntsoafirst@gmail.com?subject=Doorstep%20help"
            className="sidebar-link px-1"
          >
            Need help? Email support
            <Icon name="mail" className="h-3.5 w-3.5" />
          </a>
          <p className="t-12 break-all px-1 text-cream/55" title={email}>
            {email}
          </p>
          <SignOutButton variant="sidebar" />
        </div>
      </div>
    </aside>
  );

  return (
    <AppContext.Provider
      value={{
        userId,
        email,
        business,
        businessLoading,
        businessError,
        setBusiness,
        reloadBusiness,
        bookings,
        setBookings,
        bookingsLoading,
        bookingsError,
        reloadBookings,
        hasOlder,
        olderLoading,
        loadOlderBookings,
        ensureAllBookings,
        updateBooking,
        clients,
        setClients,
        clientsLoading,
        clientsError,
        reloadClients,
        setup: initialSetup,
        notify,
      }}
    >
      <div className="min-h-screen bg-paper">
        {menuOpen ? (
          <div
            className="nav-backdrop"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
        ) : null}
        {sidebar}

        <div className="app-main">
          <header className="app-topbar">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                className="btn btn-secondary btn-sm mobile-only"
                onClick={() => setMenuOpen(true)}
                aria-label="Open menu"
              >
                <Icon name="menu" className="h-4 w-4" />
                Menu
              </button>
              <span className="font-display t-16 truncate font-semibold text-ink">
                {business?.name || "Doorstep"}
              </span>
              <span className="t-12 hidden text-ink/40 lg:inline">· Owner dashboard</span>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                className="topbar-search"
                onClick={() => setPaletteOpen(true)}
                aria-label="Search bookings, clients and pages"
              >
                <Icon name="search" className="h-4 w-4 flex-none" />
                <span className="desktop-only">Search…</span>
                <kbd className="desktop-only">Ctrl K</kbd>
              </button>
              {slug ? (
                <a
                  href={`/book/${slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  <Icon name="external" className="h-4 w-4" />
                  <span className="desktop-only">View booking page</span>
                  <span className="mobile-only">Booking page</span>
                </a>
              ) : null}
              <span className="avatar" title={email} aria-hidden="true">
                {initials(business?.name || email || "D")}
              </span>
            </div>
          </header>

          <main className="app-content">{children}</main>
        </div>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        pages={palettePages}
        bookings={bookings}
        clients={clients}
      />

      {toast ? (
        <div className="toast" role="status" aria-live="polite">
          <Icon name="check" className="h-4 w-4 flex-none text-ok" />
          <span className="toast-text">{toast.message}</span>
          {toast.undo ? (
            <button type="button" className="toast-undo" onClick={handleUndo}>
              Undo
            </button>
          ) : null}
          <button
            type="button"
            className="toast-close"
            onClick={() => setToast(null)}
            aria-label="Dismiss message"
          >
            <Icon name="close" className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}
    </AppContext.Provider>
  );
}
