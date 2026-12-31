import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { pause, request } from "../api/request";
import { isApproved, type Event } from "../types/Event";
import { type Hall } from "../types/Hall";
import { type Reservation } from "../types/Reservation";
import { isBlocked, seatPrice, startsAt } from "../lib/pricing";
import { getUser } from "../lib/session";

function HallPage() {
    const { eventId } = useParams();
    const navigate = useNavigate();
    const user = getUser();

    const [event, setEvent] = useState<Event | null>(null);
    const [hall, setHall] = useState<Hall | null>(null);
    const [reservations, setReservations] = useState<Reservation[]>([]);
    const [selected, setSelected] = useState<number[]>([]);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [buying, setBuying] = useState(false);

    async function fetchSales() {
        const e = await request<Event>(`events/${eventId}`);
        const all = await request<Reservation[]>("reservations");
        return { e, taken: all.filter((r) => r.eventId === e.id) };
    }

    useEffect(() => {
        async function loadData() {
            try {
                const { e, taken } = await fetchSales();
                setHall(await request<Hall>(`halls/${e.hallId}`));
                setEvent(e);
                setReservations(taken);
            } catch (err) {
                setError("Wystąpił błąd podczas ładowania danych.");
                console.error(err);
            }
        }
        loadData();
    }, [eventId]);

    if (error) {
        return <main className="text-danger">{error}</main>;
    }
    if (!event || !hall) {
        return <main>Ładowanie...</main>;
    }
    if (event.status === "cancelled") {
        return <main className="text-danger">To wydarzenie zostało odwołane.</main>;
    }
    if (!isApproved(event)) {
        return <main>Sprzedaż biletów na to wydarzenie jeszcze nie ruszyła.</main>;
    }

    const started = startsAt(event) <= Date.now();
    const closed = started || isBlocked(event);
    const seats = Array.from({ length: hall.rows * hall.seatsPerRow }, (_, i) => i + 1);
    const isTaken = (seat: number) => reservations.some((r) => r.seat === seat);
    const total = selected.reduce((sum, seat) => sum + seatPrice(event, seat), 0);

    function toggle(seat: number) {
        setMessage("");
        setSelected(selected.includes(seat) ? selected.filter((s) => s !== seat) : [...selected, seat]);
    }

    async function buy() {
        setMessage("");
        setBuying(true);
        try {
            const { e, taken } = await fetchSales();
            setEvent(e);
            setReservations(taken);
            if (!isApproved(e) || isBlocked(e) || startsAt(e) <= Date.now()) {
                throw new Error("Sprzedaż biletów na to wydarzenie jest zamknięta.");
            }
            if (selected.some((seat) => taken.some((r) => r.seat === seat))) {
                setSelected(selected.filter((seat) => !taken.some((r) => r.seat === seat)));
                throw new Error("Ktoś właśnie zajął jedno z miejsc. Sprawdź wybór.");
            }
            const sum = selected.reduce((s, seat) => s + seatPrice(e, seat), 0);
            if (window.confirm(`Zapłacić ${sum.toFixed(2)} zł?`)) {
                for (const seat of selected) {
                    await request("reservations", "POST", {
                        eventId: e.id,
                        userId: user!.id,
                        seat,
                        price: seatPrice(e, seat),
                    });
                    await pause();
                }
                const saved = (await fetchSales()).taken;
                const lost = selected.filter((seat) => !saved.some((r) => r.seat === seat));
                if (lost.length > 0) {
                    setReservations(saved);
                    setSelected(lost);
                    throw new Error(`Nie zapisały się miejsca: ${lost.join(", ")}. Spróbuj jeszcze raz.`);
                }
                navigate("/tickets");
                return;
            }
        } catch (err) {
            setMessage(err instanceof Error ? err.message : "Nieznany błąd");
        }
        setBuying(false);
    }

    return (
        <main>
            <h1>{event.name}</h1>
            <p>{hall.name}, sala {hall.number}</p>
            <p>{event.date}, {event.from}-{event.to}</p>
            {started && <p className="text-danger">Wydarzenie już się zaczęło.</p>}
            {isBlocked(event) && <p className="text-danger">Sprzedaż biletów jest wstrzymana.</p>}

            <div
                className="mt-6 grid justify-center gap-2"
                style={{ gridTemplateColumns: `repeat(${hall.seatsPerRow}, 2.5rem)` }}
            >
                {seats.map((seat) => (
                    <button
                        key={seat}
                        type="button"
                        disabled={closed || isTaken(seat)}
                        aria-pressed={selected.includes(seat)}
                        title={`${seatPrice(event, seat)} zł`}
                        className={`h-10 px-0! disabled:opacity-100! ${
                            isTaken(seat)
                                ? "bg-past! text-white!"
                                : selected.includes(seat)
                                  ? "bg-primary!"
                                  : "bg-soft! text-ink!"
                        }`}
                        onClick={() => toggle(seat)}
                    >
                        {seat}
                    </button>
                ))}
            </div>

            <div className="mt-4 flex justify-center gap-6 text-sm">
                <span className="flex items-center gap-2">
                    <span className="size-4 rounded bg-soft" /> Wolne
                </span>
                <span className="flex items-center gap-2">
                    <span className="size-4 rounded bg-past" /> Zajęte
                </span>
                <span className="flex items-center gap-2">
                    <span className="size-4 rounded bg-primary" /> Wybrane
                </span>
            </div>

            {!closed && (
                <div className="card mt-6 flex flex-col items-center gap-3">
                    <p>
                        {selected.length === 0
                            ? "Wybierz miejsca na planie."
                            : `Miejsca: ${[...selected].sort((a, b) => a - b).join(", ")}. Razem: ${total.toFixed(2)} zł`}
                    </p>
                    {!user && <Link to="/login">Zaloguj się, żeby kupić</Link>}
                    {user && user.role !== "user" && <p>Bilety kupuje się z konta użytkownika.</p>}
                    {user?.role === "user" && (
                        <button type="button" onClick={buy} disabled={buying || selected.length === 0}>
                            Kup bilety
                        </button>
                    )}
                    {message && <p className="text-danger">{message}</p>}
                </div>
            )}
        </main>
    );
}

export default HallPage;
