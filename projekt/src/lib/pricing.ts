import { type Event } from "../types/Event";
import { today } from "./dates";

export function activePromo(event: Event) {
    return event.promo && event.promo.until >= today() ? event.promo : null;
}

export function seatPrice(event: Event, seat: number) {
    const price = event.seatPrices?.[seat] ?? event.ticketPrice;
    const promo = activePromo(event);
    const discounted = promo && (promo.seats?.includes(seat) ?? true);
    return discounted ? Math.round(price * (100 - promo.percent)) / 100 : price;
}

export function isBlocked(event: Event) {
    return !!event.blockedUntil && new Date(event.blockedUntil).getTime() > Date.now();
}

export const startsAt = (event: Event) => new Date(`${event.date}T${event.from}`).getTime();

export const canReturn = (event: Event) => startsAt(event) - Date.now() > 3 * 24 * 60 * 60 * 1000;
