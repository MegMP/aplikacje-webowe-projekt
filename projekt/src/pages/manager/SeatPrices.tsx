import { useEffect, useState, type SubmitEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { request } from "../../api/request";
import { bookingError } from "../../lib/availability";
import { type Event } from "../../types/Event";
import { type Hall } from "../../types/Hall";
import { type Slot } from "../../types/Slot";
import SeatPlan from "../../components/SeatPlan";

function SeatPrices() {
    const draft: Omit<Event, "id" | "status"> | undefined = useLocation().state?.draft;
    const navigate = useNavigate();
    const [hall, setHall] = useState<Hall | null>(null);
    const [selected, setSelected] = useState<number[]>([]);
    const [seatPrices, setSeatPrices] = useState<Record<string, number>>({});
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!draft) return;
        request<Hall>(`halls/${draft.hallId}`)
            .then(setHall)
            .catch(() => setError("Wystąpił błąd podczas ładowania danych."));
    }, [draft]);

    if (!draft) {
        return <Navigate to="/manager" replace />;
    }
    if (!hall) {
        return <main className={error ? "text-danger" : ""}>{error || "Ładowanie..."}</main>;
    }

    function toggle(group: number[]) {
        const all = group.every((seat) => selected.includes(seat));
        const rest = selected.filter((seat) => !group.includes(seat));
        setSelected(all ? rest : [...rest, ...group]);
    }

    function setPrice(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        const price = Number(new FormData(e.currentTarget).get("price"));
        const next = { ...seatPrices };
        selected.forEach((seat) => (next[seat] = price));
        setSeatPrices(next);
        setSelected([]);
    }

    function resetPrice() {
        const next = { ...seatPrices };
        selected.forEach((seat) => delete next[seat]);
        setSeatPrices(next);
        setSelected([]);
    }

    async function save() {
        setError("");
        setSaving(true);
        try {
            const [slots, events] = await Promise.all([
                request<Slot[]>("slots"),
                request<Event[]>("events"),
            ]);
            const problem = bookingError(slots, events, draft!.hallId, draft!.date, draft!.from, draft!.to);
            if (problem) throw new Error(problem);

            await request("events", "POST", { ...draft, seatPrices, status: "cart" });
            navigate("/manager", { replace: true, state: { saved: true } });
        } catch (err) {
            setError(err instanceof Error ? err.message : "Nieznany błąd");
            setSaving(false);
        }
    }

    return (
        <main className="text-left">
            <h1>Ceny miejsc</h1>
            <p>{draft.name}, {draft.date}, {draft.from}-{draft.to}, sala {hall.number}</p>

            <section className="card mt-4">
                <p>Cena podstawowa: {draft.ticketPrice} zł. Kliknij miejsca albo cały rząd, potem ustaw cenę.</p>
                <SeatPlan
                    hall={hall}
                    selected={selected}
                    onToggle={toggle}
                    priceOf={(seat) => seatPrices[seat] ?? draft.ticketPrice}
                />
                <form className="flex flex-wrap items-end gap-3" onSubmit={setPrice}>
                    <label className="flex flex-col gap-1">
                        Cena dla zaznaczonych: {selected.length}
                        <input name="price" type="number" min={0} step="0.01" required />
                    </label>
                    <button type="submit" className="h-11" disabled={selected.length === 0}>Ustaw cenę</button>
                    <button type="button" className="h-11" disabled={selected.length === 0} onClick={resetPrice}>
                        Przywróć podstawową
                    </button>
                </form>
            </section>

            {error && <p className="mt-3 text-danger">{error}</p>}
            <div className="mt-4 flex justify-end gap-3">
                <button type="button" onClick={() => navigate("/manager", { replace: true })}>Anuluj</button>
                <button type="button" onClick={save} disabled={saving}>Dodaj do koszyka</button>
            </div>
        </main>
    );
}

export default SeatPrices;
