// Columns the dashboard shows for each booking and client.
// This asks the database for less data than "select(*)".
export const BOOKING_COLUMNS =
  "id, service_name, duration_minutes, price, customer_name, customer_email, customer_phone, notes, booking_date, start_time, end_time, status, payment_status";

export const CLIENT_COLUMNS = "id, name, email, phone, notes";