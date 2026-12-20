import { cache } from "react";
import { headers } from "next/headers";
import { createClient } from "./server";
import { USER_ID_HEADER, USER_EMAIL_HEADER } from "./auth-headers";
import { BOOKING_COLUMNS, CLIENT_COLUMNS } from "./columns";
import { bookingWindowStart, sortBookings } from "@/lib/booking-window";
import type { Business, Booking, Client } from "@/lib/types";

// The middleware verifies the session once per request and passes the
// user along in request headers. No second auth call is needed here.
export const getCurrentUser = cache(async () => {
  const list = await headers();
  const id = list.get(USER_ID_HEADER);
  if (!id) return null;
  return { id, email: list.get(USER_EMAIL_HEADER) ?? "" };
});

export type SetupCounts = {
  services: number;
  openDays: number;
};

export type OwnerData = {
  business: Business | null;
  bookings: Booking[];
  clients: Client[];
  hasOlder: boolean;
  setup: SetupCounts;
  clientsError: string | null;
  error: string | null;
};

const EMPTY_SETUP: SetupCounts = { services: 0, openDays: 0 };

// Loads the owner's business, recent bookings (last 12 months and all
// future ones) and clients. The result is cached for the request, so the
// layout and the page share it.
export const getOwnerData = cache(async (userId: string): Promise<OwnerData> => {
  const supabase = await createClient();
  const biz = await supabase
    .from("businesses")
    .select("*")
    .eq("owner_id", userId)
    .maybeSingle();

  if (biz.error) {
    return {
      business: null,
      bookings: [],
      clients: [],
      hasOlder: false,
      setup: EMPTY_SETUP,
      clientsError: null,
      error: biz.error.message,
    };
  }
  if (!biz.data) {
    return {
      business: null,
      bookings: [],
      clients: [],
      hasOlder: false,
      setup: EMPTY_SETUP,
      clientsError: null,
      error: null,
    };
  }

  const business = biz.data as Business;
  const since = bookingWindowStart();

  const [list, older, clients, services, hours] = await Promise.all([
    supabase
      .from("bookings")
      .select(BOOKING_COLUMNS)
      .eq("business_id", business.id)
      .gte("booking_date", since),
    supabase
      .from("bookings")
      .select("id")
      .eq("business_id", business.id)
      .lt("booking_date", since)
      .limit(1),
    supabase
      .from("clients")
      .select(CLIENT_COLUMNS)
      .eq("business_id", business.id)
      .order("name", { ascending: true }),
    supabase.from("services").select("id").eq("business_id", business.id),
    supabase
      .from("opening_hours")
      .select("weekday, is_closed, open_time, close_time")
      .eq("business_id", business.id),
  ]);

  const openDays = ((hours.data ?? []) as {
    is_closed: boolean;
    open_time: string | null;
    close_time: string | null;
  }[]).filter((row) => !row.is_closed && row.open_time && row.close_time).length;

  const setup: SetupCounts = {
    services: (services.data ?? []).length,
    openDays,
  };

  if (list.error) {
    return {
      business,
      bookings: [],
      clients: clients.error ? [] : ((clients.data ?? []) as Client[]),
      hasOlder: false,
      setup,
      clientsError: clients.error ? clients.error.message : null,
      error: list.error.message,
    };
  }

  return {
    business,
    bookings: sortBookings((list.data ?? []) as Booking[]),
    clients: clients.error ? [] : ((clients.data ?? []) as Client[]),
    hasOlder: !older.error && (older.data ?? []).length > 0,
    setup,
    clientsError: clients.error ? clients.error.message : null,
    error: null,
  };
});
