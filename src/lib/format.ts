export function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (rest === 0) return `${hours} h`;
  return `${hours} h ${rest} min`;
}

export function formatMoney(price: number) {
  const value = Number(price) || 0;
  const fixed = value.toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1");
  return `$${fixed}`;
}

export function formatPrice(price: number) {
  if (Number(price) === 0) return "Free";
  return formatMoney(price);
}

export function toTimeInput(value: string | null | undefined, fallback: string) {
  if (!value) return fallback;
  return value.slice(0, 5);
}

export function formatTime(value: string | null | undefined) {
  if (!value) return "";
  return value.slice(0, 5);
}

export function toDateInput(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseISODate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

export function formatDay(value: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(parseISODate(value));
}

export function formatLongDay(value: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parseISODate(value));
}

/** Short weekday, day, short month and year, for example Fri 25 Dec 2026. */
export function formatDayYear(value: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(parseISODateUTC(value));
}

function parseISODateUTC(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, (month || 1) - 1, day || 1));
}

export function formatDayTime(dateValue: string, timeValue: string | null | undefined) {
  const day = formatDay(dateValue);
  const time = formatTime(timeValue);
  return time ? `${day} · ${time}` : day;
}

export function addDays(date: Date, amount: number) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + amount);
  return next;
}

/** Monday as the first day of the week. */
export function startOfWeek(date: Date) {
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(date, diff);
}

/** Today in the business time zone, as YYYY-MM-DD. */
export function todayInTimeZone(timeZone: string) {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timeZone || "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const map: Record<string, string> = {};
    for (const part of parts) map[part.type] = part.value;
    return `${map.year}-${map.month}-${map.day}`;
  } catch {
    return toDateInput(new Date());
  }
}

/** Add days to a YYYY-MM-DD date without using the browser time zone. */
export function addDaysISO(iso: string, amount: number) {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, (month || 1) - 1, day || 1));
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

/** Weekday of a YYYY-MM-DD date: 0 is Sunday, 6 is Saturday. */
export function weekdayOfISO(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, (month || 1) - 1, day || 1)).getUTCDay();
}

export function daysInMonth(monthKeyValue: string) {
  const [year, month] = monthKeyValue.split("-").map(Number);
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function shiftMonth(monthKeyValue: string, delta: number) {
  const [year, month] = monthKeyValue.split("-").map(Number);
  const date = new Date(Date.UTC(year, (month || 1) - 1 + delta, 1));
  return date.toISOString().slice(0, 7);
}

/** Offset of a time zone from UTC at a given instant, in milliseconds. */
function zoneOffsetMs(utcMs: number, timeZone: string) {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timeZone || "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(utcMs));
    const map: Record<string, string> = {};
    for (const part of parts) map[part.type] = part.value;
    const asUTC = Date.UTC(
      Number(map.year),
      Number(map.month) - 1,
      Number(map.day),
      Number(map.hour),
      Number(map.minute),
      Number(map.second),
    );
    return asUTC - Math.floor(utcMs / 1000) * 1000;
  } catch {
    return 0;
  }
}

/**
 * Convert a local date (YYYY-MM-DD) and time (HH:MM) in a time zone
 * to a UTC timestamp in milliseconds.
 */
export function zonedDateTimeToUTC(iso: string, time: string, timeZone: string) {
  const [year, month, day] = iso.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const guess = Date.UTC(year, (month || 1) - 1, day || 1, hour || 0, minute || 0);
  const first = zoneOffsetMs(guess, timeZone);
  let utc = guess - first;
  const second = zoneOffsetMs(utc, timeZone);
  if (second !== first) utc = guess - second;
  return utc;
}

/** Minutes since midnight of an HH:MM time, or null if it is not valid. */
export function timeToMinutes(value: string | null | undefined) {
  if (!value) return null;
  const [hour, minute] = value.slice(0, 5).split(":").map(Number);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return null;
  return hour * 60 + minute;
}

/** Subtract a number of minutes from an HH:MM time. Returns null before 00:00. */
export function subtractMinutesFromTime(value: string | null | undefined, amount: number) {
  const total = timeToMinutes(value);
  if (total === null) return null;
  const result = total - Math.max(0, amount);
  if (result < 0) return null;
  const hour = Math.floor(result / 60);
  const minute = result % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function formatMonthISO(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, (month || 1) - 1, day || 1)));
}

export function monthKey(value: string) {
  return value.slice(0, 7);
}

export function formatMonth(key: string) {
  const [year, month] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, (month || 1) - 1, 1));
}

/** Short reference code for a booking, for example #4F2A91. */
export function bookingCode(id: string) {
  const clean = id.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return `#${clean.slice(0, 6)}`;
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[parts.length - 1][0]}`;
}

export function statusLabel(status: string) {
  switch (status) {
    case "new":
      return "New";
    case "done":
      return "Done";
    case "cancelled":
      return "Cancelled";
    case "no_show":
      return "No show";
    default:
      return status;
  }
}

export function statusBadgeClass(status: string) {
  switch (status) {
    case "new":
      return "badge badge-new";
    case "done":
      return "badge badge-done";
    case "cancelled":
      return "badge badge-cancelled";
    case "no_show":
      return "badge badge-muted";
    default:
      return "badge badge-muted";
  }
}

export function paymentLabel(status: string) {
  return status === "paid" ? "Paid" : "Unpaid";
}

export function paymentBadgeClass(status: string) {
  return status === "paid" ? "badge badge-paid" : "badge badge-unpaid";
}
