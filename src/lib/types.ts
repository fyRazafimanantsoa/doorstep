export type Business = {
  id: string;
  owner_id: string;
  name: string | null;
  description: string | null;
  phone: string | null;
  address: string | null;
  slug: string | null;
  booking_horizon_days?: number | null;
  min_notice_minutes?: number | null;
  timezone?: string | null;
  created_at: string;
  updated_at: string;
};

export type Service = {
  id: string;
  business_id: string;
  name: string;
  duration_minutes: number;
  price: number;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type OpeningHour = {
  id: string;
  business_id: string;
  weekday: number;
  is_closed: boolean;
  open_time: string | null;
  close_time: string | null;
};

export type BookingStatus = "new" | "done" | "cancelled" | "no_show";
export type PaymentStatus = "unpaid" | "paid";

export type Booking = {
  id: string;
  business_id?: string;
  service_id?: string | null;
  service_name: string | null;
  duration_minutes: number | null;
  price: number;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  notes: string | null;
  booking_date: string;
  start_time: string;
  end_time: string | null;
  status: BookingStatus;
  payment_status: PaymentStatus;
  created_at?: string;
  updated_at?: string;
};

export type Client = {
  id: string;
  business_id?: string;
  name: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
  created_at?: string;
  updated_at?: string;
};

export type PublicService = {
  id: string;
  name: string;
  duration_minutes: number;
  price: number;
};

export type PublicHour = {
  weekday: number;
  is_closed: boolean;
  open_time: string | null;
  close_time: string | null;
};

export type PublicClosedDay = {
  date: string;
  reason?: string;
};

export type PublicBusiness = {
  id: string;
  name: string;
  description: string | null;
  phone: string | null;
  address: string | null;
  slug: string;
  timezone?: string | null;
  min_notice_minutes?: number | null;
  booking_horizon_days?: number | null;
  services: PublicService[];
  hours: PublicHour[];
  closed_days?: PublicClosedDay[];
};

export type BookingResult = {
  ok: boolean;
  booking_id?: string;
  business_name?: string;
  service_name?: string;
  price?: number;
  booking_date?: string;
  start_time?: string;
  end_time?: string;
  message?: string;
}
