import type { Booking } from "./types";

/**
 * True when money is still expected for this booking: it has a price, it is
 * not paid, and the visit was not cancelled or missed. A missed visit does
 * not count as unpaid income. If the owner charges a no-show fee, marking it
 * paid still counts as income.
 */
export function isAwaitingPayment(booking: Booking) {
  return (
    booking.payment_status !== "paid" &&
    Number(booking.price) > 0 &&
    booking.status !== "cancelled" &&
    booking.status !== "no_show"
  );
}
