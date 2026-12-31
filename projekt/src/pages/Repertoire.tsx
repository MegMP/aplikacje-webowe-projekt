import { useEffect, useState, type SubmitEvent } from "react";
import { EVENT_TYPES, isApproved, type Event } from "../types/Event";
import { type Hall } from "../types/Hall";
import { type Reservation } from "../types/Reservation";
import { useNavigate } from "react-router";
import EventCard from "../components/EventCard";
import { isBlocked } from "../lib/pricing";
import { request } from "../api/request";

function Repertoire() {
    const [events, setEvents] = useState<Event[]>([]);
    const [halls, setHalls] = useState<Hall[]>([]);
    const [reservations, setReservations] = useState<Reservation[]>([]);
    const [filters, setFilters] = useState({ search: "", type: "all", month: "" });
    const [error, setError] = useState("");
    const navigate = useNavigate();
    

    useEffect(() => {
        async function loadData() {
            try {
                const [e, h, r] = await Promise.all([
                    request<Event[]>("events"),
                    request<Hall[]>("halls"),
                    request<Reservation[]>("reservations"),
                ]);
                setEvents(e);
                setHalls(h);
                setReservations(r);
            } catch (err) {
                setError(err instanceof Error ? err.message : "Nieznany błąd");
            }
        }
        loadData();
    }, []);

    const items = events
        .filter(
            (event) =>
                isApproved(event) &&
                event.name.toLowerCase().includes(filters.search.trim().toLowerCase()) &&
                (filters.type === "all" || event.type === filters.type) &&
                event.date.startsWith(filters.month) &&
                new Date(`${event.date}T${event.from}`).getTime() > Date.now()
        )
        .sort((a, b) => (a.date + a.from).localeCompare(b.date + b.from));

    function applyFilters(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        setFilters({
            search: String(form.get("search")),
            type: String(form.get("type")),
            month: String(form.get("month")),
        });
    }

    return (
        <main className="max-w-7xl text-left">
            <h1>Repertuar</h1>

            <form className="mb-6 flex flex-wrap items-center gap-3 rounded-lg bg-soft p-4 sm:gap-4 sm:p-6" onSubmit={applyFilters}>
                <input className="min-w-48 flex-1" name="search" placeholder="Szukaj" aria-label="Szukaj" />
                <select className="min-w-48 flex-1" name="type" aria-label="Rodzaj wydarzenia">
                    <option value="all">Rodzaj wydarzenia</option>
                    {Object.entries(EVENT_TYPES).map(([value, label]) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </select>
                <input className="min-w-48 flex-1" type="month" name="month" aria-label="Miesiąc" />
                <button className="h-11 w-full sm:w-auto" type="submit">Filtruj</button>
            </form>

            {error && <p className="text-danger">{error}</p>}
            {!error && items.length === 0 && <p>Brak wydarzeń.</p>}

            <div className={items.length > 0 ? "divide-y divide-soft-strong rounded-lg bg-surface px-4 sm:px-6" : ""}>
                {items.map((event) => {
                    const hall = halls.find((h) => h.id === event.hallId);
                    const sold = reservations.filter((r) => r.eventId === event.id).length;
                    const soldOut = hall !== undefined && sold >= hall.rows * hall.seatsPerRow;

                    return (
                        <EventCard key={event.id} event={event} hall={hall}>
                            <button
                                className="rounded-md! py-4! uppercase"
                                disabled={soldOut || isBlocked(event)}
                                onClick={() => navigate(`/hall/${event.id}`)}
                            >
                                Kup bilet
                            </button>
                            {isBlocked(event) && <p className="text-center text-danger">Sprzedaż wstrzymana</p>}
                        </EventCard>
                    );
                })}
            </div>
        </main>
    );
}

export default Repertoire;
