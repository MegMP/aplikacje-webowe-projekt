export type EventType = "concert" | "theater" | "exhibition" | "recital" | "other";

export const EVENT_TYPES: Record<EventType, string> = {
    concert: "Koncert",
    theater: "Spektakl",
    exhibition: "Wystawa",
    recital: "Recital",
    other: "Inne",
};

export interface Event {
    id: string;
    name: string;
    type: EventType;
    ticketPrice: number;
    hallId: string;
    date: string;
    from: string;
    to: string;
    managerId: string;
    image?: string;
    description?: string;
    status: "cart" | "paid" | "approved" | "cancelled";
    seatPrices?: Record<string, number>;
    promo?: { percent: number; until: string; seats?: number[] } | null;
    blockedUntil?: string | null;
}

export const isApproved = (event: Event) => event.status === "approved";
