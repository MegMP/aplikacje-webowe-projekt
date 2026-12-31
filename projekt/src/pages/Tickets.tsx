import { useEffect, useState } from "react";
import { Navigate } from "react-router";
import { type Event } from "../types/Event";
import { type Hall } from "../types/Hall";
import { type Reservation } from "../types/Reservation";
import EventCard from "../components/EventCard";
import { request } from "../api/request";
import { canReturn, startsAt } from "../lib/pricing";
import { getUser } from "../lib/session";

function Tickets() {
    const user = getUser();
    const userId = user?.id;

    const [reservations, setReservations] = useState<Reservation[]>([]);
    const [events, setEvents] = useState<Event[]>([]);
    const [halls, setHalls] = useState<Hall[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function loadData() {
            try {
                const [r, e, h] = await Promise.all([
                    request<Reservation[]>("reservations"),
                    request<Event[]>("events"),
                    request<Hall[]>("halls"),
                ]);
                setReservations(r.filter((reservation) => reservation.userId === userId));
                setEvents(e);
                setHalls(h);
            } catch (err) {
                setError(err instanceof Error ? err.message : "Nieznany błąd");
            }
            setLoading(false);
        }
        loadData();
    }, [userId]);

    if (!user || user.role !== "user") {
        return <Navigate to="/login" replace />;
    }

    const tickets = reservations
        .flatMap((reservation) => {
            const event = events.find((e) => e.id === reservation.eventId);
            return event ? [{ reservation, event }] : [];
        })
        .sort(
            (a, b) =>
                (a.event.date + a.event.from).localeCompare(b.event.date + b.event.from) ||
                a.reservation.seat - b.reservation.seat
        );

    async function giveBack(reservation: Reservation) {
        if (!window.confirm(`Zwrócić bilet na miejsce ${reservation.seat}?`)) return;
        setError("");
        try {
            await request(`reservations/${reservation.id}`, "DELETE");
            setReservations((list) => list.filter((r) => r.id !== reservation.id));
        } catch {
            setError("Nie udało się zwrócić biletu.");
        }
    }

    const upcoming = tickets.filter(({ event }) => startsAt(event) > Date.now());
    const past = tickets.filter(({ event }) => startsAt(event) <= Date.now()).reverse();

    function list(items: typeof tickets) {
        return (
            <div className="flex flex-col gap-4">
                {items.map(({ reservation, event }) => {
                    const hall = halls.find((h) => h.id === event.hallId);
                    const price = reservation.price ?? event.ticketPrice;
                    return (
                        <div className="rounded-lg bg-surface px-4 sm:px-6" key={reservation.id}>
                            <EventCard event={event} hall={hall}>
                                <div className="rounded-md bg-soft py-4 text-center">
                                    <p className="text-2xl font-bold">Sala {hall?.number}</p>
                                    <p>Miejsce {reservation.seat}</p>
                                    <p>Zapłacono: {price} zł</p>
                                    {event.status === "cancelled" && (
                                        <p className="mt-2 text-danger">
                                            Wydarzenie odwołane. Zwrot: {price} zł
                                        </p>
                                    )}
                                </div>
                                {event.status !== "cancelled" && startsAt(event) > Date.now() && (
                                    canReturn(event) ? (
                                        <button onClick={() => giveBack(reservation)}>Zwróć bilet</button>
                                    ) : (
                                        <p className="text-center text-sm">Zwrot już niemożliwy</p>
                                    )
                                )}
                            </EventCard>
                        </div>
                    );
                })}
            </div>
        );
    }

    return (
        <main className="max-w-7xl text-left">
            <h1>Moje bilety</h1>

            {loading && <p>Ładowanie...</p>}
            {error && <p className="text-danger">{error}</p>}
            {!loading && !error && tickets.length === 0 && <p>Nie masz jeszcze biletów.</p>}

            {upcoming.length > 0 && (
                <section className="mb-8">
                    <h2 className="mb-3">Nadchodzące</h2>
                    {list(upcoming)}
                </section>
            )}
            {past.length > 0 && (
                <section>
                    <h2 className="mb-3">Archiwum</h2>
                    {list(past)}
                </section>
            )}
        </main>
    );
}

export default Tickets;
