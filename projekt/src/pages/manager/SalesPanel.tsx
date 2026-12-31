import { useEffect, useState, type SubmitEvent } from "react";
import SeatPlan from "../../components/SeatPlan";
import { Navigate, useParams } from "react-router";
import { request } from "../../api/request";
import { activePromo, isBlocked, startsAt } from "../../lib/pricing";
import { today } from "../../lib/dates";
import { type Event } from "../../types/Event";
import { type Hall } from "../../types/Hall";
import { type Reservation } from "../../types/Reservation";
import { getUser } from "../../lib/session";

function SalesPanel() {
    const user = getUser();
    const { eventId } = useParams();
    const [event, setEvent] = useState<Event | null>(null);
    const [hall, setHall] = useState<Hall | null>(null);
    const [reservations, setReservations] = useState<Reservation[]>([]);
    const [error, setError] = useState("");
    const [promoSeats, setPromoSeats] = useState<number[]>([]);

    useEffect(() => {
        async function loadData() {
            try {
                const e = await request<Event>(`events/${eventId}`);
                const [h, r] = await Promise.all([
                    request<Hall>(`halls/${e.hallId}`),
                    request<Reservation[]>("reservations"),
                ]);
                setEvent(e);
                setHall(h);
                setReservations(r.filter((reservation) => reservation.eventId === e.id));
            } catch {
                setError("Wystąpił błąd podczas ładowania danych.");
            }
        }
        loadData();
    }, [eventId]);

    if (user?.role !== "manager") {
        return <Navigate to="/login" replace />;
    }
    if (!event || !hall) {
        return <main className={error ? "text-danger" : ""}>{error || "Ładowanie..."}</main>;
    }
    if (event.managerId !== user.id) {
        return <main className="text-danger">To nie jest Twoje wydarzenie.</main>;
    }

    if (event.status === "cancelled") {
        return <main className="text-danger">To wydarzenie zostało odwołane.</main>;
    }

    const seats = Array.from({ length: hall.rows * hall.seatsPerRow }, (_, i) => i + 1);
    const sold = new Set(reservations.map((r) => r.seat));
    const revenue = reservations.reduce((sum, r) => sum + (r.price ?? event.ticketPrice), 0);

    async function save(changes: Partial<Event>) {
        setError("");
        try {
            setEvent(await request<Event>(`events/${eventId}`, "PATCH", changes));
        } catch {
            setError("Nie udało się zapisać zmian.");
        }
    }

    function cancel() {
        if (window.confirm(`Odwołać wydarzenie „${event!.name}”? Tego nie da się cofnąć.`)) {
            save({ status: "cancelled" });
        }
    }

    function togglePromoSeats(group: number[]) {
        const all = group.every((seat) => promoSeats.includes(seat));
        const rest = promoSeats.filter((seat) => !group.includes(seat));
        setPromoSeats(all ? rest : [...rest, ...group]);
    }

    function setPromo(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        save({
            promo: {
                percent: Number(form.get("percent")),
                until: String(form.get("until")),
                seats: [...promoSeats].sort((a, b) => a - b),
            },
        });
        setPromoSeats([]);
    }

    function block(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        save({ blockedUntil: String(new FormData(e.currentTarget).get("blockedUntil")) });
    }

    const promo = activePromo(event);

    return (
        <main className="flex flex-col gap-4 text-left">
            <div>
                <h1>{event.name}</h1>
                <p>{event.date}, {event.from}-{event.to}, sala {hall.number}</p>
                {error && <p className="text-danger">{error}</p>}
            </div>

            <section className="card">
                <h2>Stan sprzedaży</h2>
                <p>Sprzedane: {sold.size} z {seats.length}</p>
                <p>Wolne: {seats.length - sold.size}</p>
                <p>Przychód: {revenue.toFixed(2)} zł</p>

                <div
                    className="mt-4 grid justify-center gap-2"
                    style={{ gridTemplateColumns: `repeat(${hall.seatsPerRow}, 2.5rem)` }}
                >
                    {seats.map((seat) => (
                        <span
                            key={seat}
                            className={`flex h-10 items-center justify-center rounded-md ${
                                sold.has(seat) ? "bg-primary text-on-primary" : "bg-soft"
                            }`}
                            title={sold.has(seat) ? "Zarezerwowane" : "Wolne"}
                        >
                            {seat}
                        </span>
                    ))}
                </div>
                <div className="mt-4 flex justify-center gap-6 text-sm">
                    <span className="flex items-center gap-2">
                        <span className="size-4 rounded bg-primary" /> Zarezerwowane
                    </span>
                    <span className="flex items-center gap-2">
                        <span className="size-4 rounded bg-soft" /> Wolne
                    </span>
                </div>
            </section>

            <section className="card">
                <h2>Promocja</h2>
                <p>
                    {promo
                        ? `Trwa: -${promo.percent}% do ${promo.until}, miejsca: ${promo.seats?.join(", ") ?? "wszystkie"}.`
                        : "Brak aktywnej promocji."}
                </p>
                <p className="mt-3">Zaznacz miejsca objęte promocją.</p>
                <SeatPlan
                    hall={hall}
                    selected={promoSeats}
                    onToggle={togglePromoSeats}
                    priceOf={(seat) => event.seatPrices?.[seat] ?? event.ticketPrice}
                />
                <div className="flex justify-center">
                    <button type="button" onClick={() => togglePromoSeats(seats)}>Wszystkie miejsca</button>
                </div>
                <form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={setPromo}>
                    <label className="flex flex-col gap-1">
                        Zniżka w %
                        <input name="percent" type="number" min={1} max={100} required />
                    </label>
                    <label className="flex flex-col gap-1">
                        Obowiązuje do
                        <input name="until" type="date" min={today()} required />
                    </label>
                    <button type="submit" className="h-11" disabled={promoSeats.length === 0}>Włącz promocję</button>
                    {promo && (
                        <button type="button" className="h-11" onClick={() => save({ promo: null })}>
                            Zakończ
                        </button>
                    )}
                </form>
            </section>

            <section className="card">
                <h2>Blokada sprzedaży</h2>
                <p className={isBlocked(event) ? "text-danger" : ""}>
                    {isBlocked(event)
                        ? `Sprzedaż wstrzymana do ${event.blockedUntil!.replace("T", " ")}.`
                        : "Sprzedaż jest włączona."}
                </p>
                <form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={block}>
                    <label className="flex flex-col gap-1">
                        Zablokuj do
                        <input name="blockedUntil" type="datetime-local" min={`${today()}T00:00`} required />
                    </label>
                    <button type="submit" className="h-11">Zablokuj</button>
                    {isBlocked(event) && (
                        <button type="button" className="h-11" onClick={() => save({ blockedUntil: null })}>
                            Odblokuj
                        </button>
                    )}
                </form>
            </section>

            {startsAt(event) > Date.now() && (
                <button type="button" className="self-end" onClick={cancel}>Odwołaj wydarzenie</button>
            )}
        </main>
    );
}

export default SalesPanel;
