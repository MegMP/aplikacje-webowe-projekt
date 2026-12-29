import { useEffect, useState, type SubmitEvent } from "react";
import { EVENT_TYPES, type Event } from "./types/Event";
import { type Hall } from "./types/Hall";
import { type Reservation } from "./types/Reservation";
import { useNavigate } from "react-router";

const DB_URL = import.meta.env.VITE_DB_URL as string;

async function fetchData<T>(path: string): Promise<T> {
    const response = await fetch(`${DB_URL}/${path}`);
    if (!response.ok) {
        throw new Error(`Błąd HTTP: ${response.status} (${path})`);
    }
    return response.json();
}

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
                    fetchData<Event[]>("events"),
                    fetchData<Hall[]>("halls"),
                    fetchData<Reservation[]>("reservations"),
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
                event.name.toLowerCase().includes(filters.search.trim().toLowerCase()) &&
                (filters.type === "all" || event.type === filters.type) &&
                event.date.startsWith(filters.month)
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
            <h1 className="mb-3! text-2xl!"> Repertuar</h1>

            <form className="mb-8 flex flex-wrap items-center gap-6 rounded-lg bg-indigo-100 p-6" onSubmit={applyFilters}>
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
                <button type="submit">Filtruj</button>
            </form>

            {error && <p className="text-red-600">{error}</p>}
            {!error && items.length === 0 && <p>Brak wydarzeń.</p>}

            <div className={items.length > 0 ? "divide-y divide-indigo-200 rounded-lg bg-white px-6" : ""}>
                {items.map((event) => {
                    const hall = halls.find((h) => h.id === event.hallId);
                    const [year, month, day] = event.date.split("-");
                    
                    const sold = reservations.filter((r) => r.eventId === event.id).length;
                    const soldOut = hall !== undefined && sold >= hall.rows * hall.seatsPerRow;

                    return (
                        <article className="flex flex-col gap-6 py-6 md:flex-row md:items-start" key={event.id}>
                            <div className="flex h-52 w-full shrink-0 flex-col items-center justify-center rounded-md bg-indigo-50 md:w-52">
                                <span className="text-5xl">{day}</span>
                                <span className="text-2xl">{month}-{year}</span>
                                <span>godz. {event.from}</span>
                            </div>

                            {event.image ? (
                                <img className="h-52 w-52 shrink-0 rounded-md object-cover" src={event.image} alt="" />
                            ) : (
                                <div className="flex h-52 w-full shrink-0 items-center justify-center rounded-md bg-indigo-200 text-indigo-700 md:w-52">
                                    {EVENT_TYPES[event.type]}
                                </div>
                            )}

                            <div className="flex-1">
                                <h2>{event.name}</h2>
                                <p className="mt-2 font-semibold">{EVENT_TYPES[event.type]}</p>
                                    <div className="mt-4">
                                        {hall && <p>{hall.name}, sala {hall.number}</p>}
                                        <p>Godziny: {event.from}-{event.to}</p>
                                        <p>Cena biletu: {event.ticketPrice} zł</p>
                                    </div>
                            </div>

                            <div className="flex w-full flex-col gap-3 md:w-56 md:self-center">
                                <button
                                    className="rounded-md! py-4! uppercase"
                                    disabled={soldOut}
                                    onClick={() => navigate(`/hall/${event.id}`)}
                                >
                                    Kup bilet
                                </button>
                            </div>
                        </article>
                    );
                })}
            </div>
        </main>
    );
}

export default Repertoire;
