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
}
