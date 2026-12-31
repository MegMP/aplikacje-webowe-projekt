import { type Event } from "../types/Event";
import { type Slot } from "../types/Slot";

export const BUFFER = 90;
const DAY = 24 * 60;


export interface Range {
    start: number;
    end: number;
}

export function toMinutes(time: string) {
    const [g, m] = time.split(":").map(Number);
    return g * 60 + m;
}

export function toTime(minutes: number) {
    const g = String(Math.floor(minutes / 60)).padStart(2, "0");
    const m = String(minutes % 60).padStart(2, "0");
    return `${g}:${m}`;
}

function eventRange(event: Event, date: string): Range {
    const offset = Math.round((Date.parse(event.date) - Date.parse(date)) / 86_400_000) * DAY;
    return { start: offset + toMinutes(event.from), end: offset + toMinutes(event.to) };
}

function clipToDay(ranges: Range[]) {
    return ranges
        .map((r) => ({ start: Math.max(r.start, 0), end: Math.min(r.end, DAY) }))
        .filter((r) => r.start < r.end);
}

export function bufferRanges(events: Event[], hallId: string, date: string) {
    return clipToDay(
        events
            .filter((e) => e.hallId === hallId && e.status !== "cancelled")
            .flatMap((e) => {
                const { start, end } = eventRange(e, date);
                return [
                    { start: start - BUFFER, end: start },
                    { start: end, end: end + BUFFER },
                ];
            })
    );
}

 export function freeRanges(slots: Slot[], events: Event[], hallId: string, date: string) {
    const open: Range[] = [];
    const daySlots = slots
        .filter((s) => s.hallId === hallId && s.date === date)
        .map((s) => ({ start: toMinutes(s.from), end: toMinutes(s.to) }))
        .sort((a, b) => a.start - b.start);

    for (const slot of daySlots) {
        const last = open[open.length - 1];
        if (last && slot.start <= last.end) {
            last.end = Math.max(last.end, slot.end);
        } else {
            open.push({ ...slot });
        }
    }

    return events
        .filter((e) => e.hallId === hallId && e.status !== "cancelled")
        .map((e) => eventRange(e, date))
        .reduce<Range[]>(
            (free, busy) =>
                clipToDay(
                    free.flatMap((r) => [
                        { start: r.start, end: Math.min(r.end, busy.start - BUFFER) },
                        { start: Math.max(r.start, busy.end + BUFFER), end: r.end },
                    ])
                ),
            open
        );
}

export function bookingError(slots: Slot[], events: Event[], hallId: string, date: string, from: string, to: string) {
    const fits = (list: Event[]) =>
        freeRanges(slots, list, hallId, date).some((r) => r.start <= toMinutes(from) && toMinutes(to) <= r.end);
    if (!fits([])) return "Sala nie jest udostępniona w tych godzinach.";
    if (!fits(events)) return "Za blisko innego wydarzenia: między wydarzeniami musi być 90 minut przerwy na sprzątanie.";
    return "";
}
