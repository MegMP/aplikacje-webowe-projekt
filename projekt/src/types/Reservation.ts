export interface Reservation {
    id: string;
    eventId: string;
    userId: string;
    seat: number;
    price?: number;
}
