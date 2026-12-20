"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import type { BookingResult, PublicBusiness, PublicService } from "@/lib/types";
import { addDaysISO, bookingCode, daysInMonth, formatDay, formatDuration, formatLongDay, formatMoney, formatMonthISO, formatPrice, shiftMonth, subtractMinutesFromTime, todayInTimeZone, weekdayOfISO, zonedDateTimeToUTC } from "@/lib/format";
import { downloadIcs, googleCalendarUrl, icsContent, shareOrCopy } from "@/lib/calendar";
import { BrandMark } from "@/components/Logo";
import { Receipt } from "@/components/Receipt";
import { Icon } from "@/components/icons";
import { Illustration } from "@/components/graphics";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function BookingFlow({ business }: { business: PublicBusiness }) {
  const services = business.services ?? [];
  const timezone = business.timezone || "UTC";
  const todayISO = todayInTimeZone(timezone);
  const horizonDays = business.booking_horizon_days ?? 365;
  const horizonISO = addDaysISO(todayISO, horizonDays);
  const openWeekdays = new Set<number>();
  for (const hour of business.hours ?? []) {
    if (!hour.is_closed && hour.open_time && hour.close_time) openWeekdays.add(Number(hour.weekday));
  }
  const closedDates = new Set<string>((business.closed_days ?? []).map((d: {date:string}) => d.date.slice(0,10)));
  const minNotice = business.min_notice_minutes ?? 0;
  const [serviceId, setServiceId] = useState("");
  const [dayISO, setDayISO] = useState("");
  const [time, setTime] = useState("");
  const [slots, setSlots] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<BookingResult | null>(null);
  const [viewMonth, setViewMonth] = useState(todayISO.slice(0,7));
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [slotNotice, setSlotNotice] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(Date.now());
  useEffect(() => { const id = window.setInterval(() => setNowMs(Date.now()), 30000); return () => window.clearInterval(id); }, []);
  const cutoffMs = nowMs + minNotice * 60000;
  const selectedService = services.find((s) => String(s.id) === serviceId);
  const serviceDuration = selectedService ? Number(selectedService.duration_minutes) || 0 : 0;
  const isBookable = useCallback((iso: string) => {
    if (iso < todayISO || iso > horizonISO) return false;
    const wd = weekdayOfISO(iso);
    if (!openWeekdays.has(wd)) return false;
    if (closedDates.has(iso)) return false;
    return true;
  }, [todayISO, horizonISO, openWeekdays, closedDates]);
  const loadSlots = useCallback(async () => {
    if (!serviceId || !dayISO) return;
    setSlotsLoading(true); setSlotsError(null); setSlotNotice(null);
    const supabase = createPublicClient();
    const { data, error } = await supabase.rpc("available_slots", { p_slug: business.slug, p_service_id: serviceId, p_date: dayISO });
    if (error) { setSlots([]); setSlotsError("We could not load the times. Please try again."); setSlotsLoading(false); return; }
    const list = Array.isArray(data) ? data.map((i:any) => (typeof i === "string" ? i : String(i.start_time ?? "")).slice(0,5)) : [];
    setSlots(list); setSlotsLoading(false);
    if (time && !list.includes(time)) { setTime(""); setSlotNotice("That time was just taken. Please choose another one."); }
  }, [business.slug, serviceId, dayISO, time]);
  useEffect(() => { if (!serviceId || !dayISO) { setSlots([]); setSlotsError(null); setSlotsLoading(false); return; } loadSlots(); }, [serviceId, dayISO, loadSlots]);
  useEffect(() => { if (!serviceId || !dayISO) return; const tick = () => { if (document.visibilityState === "visible") loadSlots(); }; const id = window.setInterval(tick, 15000); document.addEventListener("visibilitychange", tick); return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", tick); }; }, [serviceId, dayISO, loadSlots]);
  function chooseService(id: string) { setServiceId(id); setTime(""); setSubmitError(null); setSlotNotice(null); }
  function chooseDay(iso: string) { setDayISO(iso); setViewMonth(iso.slice(0,7)); setTime(""); setSubmitError(null); setSlotNotice(null); }
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedService || !dayISO || !time) { setSubmitError("Choose a service, a day and a time first."); return; }
    const cleanName = name.trim(); const cleanEmail = email.trim(); const cleanPhone = phone.trim();
    if (!cleanName) { setSubmitError("Enter your name."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) { setSubmitError("Enter a valid email address."); return; }
    if (!cleanPhone) { setSubmitError("Enter your phone number."); return; }
    if (!/^[+\d\s().-]+$/.test(cleanPhone) || cleanPhone.replace(/\D/g, "").length < 6) { setSubmitError("Enter a valid phone number."); return; }
    setSubmitting(true); setSubmitError(null);
    const supabase = createPublicClient();
    const { data, error } = await supabase.rpc("create_booking", { p_slug: business.slug, p_service_id: selectedService.id, p_date: dayISO, p_start_time: time, p_name: cleanName, p_email: cleanEmail, p_phone: cleanPhone, p_notes: notes.trim() || null });
    if (error) { setSubmitError("We could not make your booking. Please try again."); setSubmitting(false); loadSlots(); return; }
    const payload = (data ?? {}) as BookingResult;
    if (payload.ok === false) { setSubmitError(payload.message || "We could not make your booking. Please try again."); setSubmitting(false); loadSlots(); return; }
    const saved: BookingResult = { ok: true, booking_id: payload.booking_id, business_name: payload.business_name ?? business.name, service_name: payload.service_name ?? selectedService.name, price: payload.price ?? selectedService.price, booking_date: payload.booking_date ?? dayISO, start_time: payload.start_time ?? time, end_time: payload.end_time };
    setResult(saved);
    try { window.sessionStorage.setItem(`doorstep:last-booking:${business.slug}`, JSON.stringify(saved)); } catch {}
    setSubmitting(false);
  }
  function bookAgain() { try { window.sessionStorage.removeItem(`doorstep:last-booking:${business.slug}`); } catch {} setResult(null); setServiceId(""); setDayISO(""); setViewMonth(todayISO.slice(0,7)); setTime(""); setSlots([]); setSlotNotice(null); setName(""); setEmail(""); setPhone(""); setNotes(""); setSubmitError(null); }
  if (result) {
    return <main className="public-shell"><div className="public-wrap"><header className="public-head"><p className="t-13 mt-3 text-cream/64">Booking confirmed</p><h1 className="font-display t-24 mt-1 font-semibold text-cream">{result.business_name ?? business.name}</h1></header><section className="card flex flex-col items-center gap-4 px-5 py-6 text-center"><h2 className="page-title">You are booked.</h2><p className="t-14 mt-1 text-ink/64">{business.name} will see you on {formatDay(result.booking_date ?? dayISO)} at {result.start_time ?? time}.</p><button type="button" className="btn btn-secondary" onClick={bookAgain}>Book another time</button></section></div></main>;
  }
  const canConfirm = Boolean(selectedService && dayISO && time);
  return <main className="public-shell"><div className="public-wrap"><header className="public-head"><h1 className="font-display t-24 mt-4 font-semibold text-cream">{business.name}</h1></header><section className="card card-pad flex flex-col gap-4"><h2 className="t-16 font-semibold text-ink">1. Choose a service</h2>{services.map((s:any) => <button key={String(s.id)} type="button" className={`choice${serviceId === String(s.id) ? " selected" : ""}`} onClick={() => chooseService(String(s.id))}><span className="t-14 block font-semibold">{s.name}</span><span className="t-12 block text-ink/46">{formatDuration(Number(s.duration_minutes))}</span><span className="t-14 font-semibold">{formatPrice(Number(s.price))}</span></button>)}</section><section className="card card-pad flex flex-col gap-4"><h2 className="t-16 font-semibold text-ink">2. Choose a day</h2><p className="t-13 text-ink/46">Open days available.</p></section><section className="card card-pad" id="your-details"><h2 className="t-16 font-semibold text-ink">3. Your details</h2><form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4"><input id="cust-name" type="text" value={name} onChange={(e:any) => setName(e.target.value)} className="input" placeholder="Your name" /><input id="cust-phone" type="tel" value={phone} onChange={(e:any) => setPhone(e.target.value)} className="input" placeholder="Your phone number" /><input id="cust-email" type="email" value={email} onChange={(e:any) => setEmail(e.target.value)} className="input" placeholder="you@example.com" /><textarea id="cust-notes" rows={3} value={notes} onChange={(e:any) => setNotes(e.target.value)} className="input" placeholder="Anything the business should know." /><button type="submit" disabled={!canConfirm || submitting} className="btn btn-primary w-full">{submitting ? "Booking…" : "Confirm booking"}</button></form></section></div></main>;
}
