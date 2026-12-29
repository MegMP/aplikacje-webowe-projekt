import { useEffect, useState, type SubmitEvent } from "react";
import { Navigate } from "react-router";
import Calendar, { toMinutes } from "../Calendar";
import { EVENT_TYPES, type Event } from "../types/Event";
import { type Hall } from "../types/Hall";
import { type Slot } from "../types/Slot";
import { type User } from "../types/User";

const DB_URL = import.meta.env.VITE_DB_URL as string;

async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
    const response = await fetch(`${DB_URL}/${path}`, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) {
        throw new Error(`Błąd HTTP: ${response.status} (${path})`);
    }
    return response.json();
}

function ManagerPanel() {
    const user: Omit<User, "password"> | null = JSON.parse(
        localStorage.getItem("user") ?? "null"
    );

    const [slots, setSlots] = useState<Slot[]>([]);
    const [halls, setHalls] = useState<Hall[]>([]);
    const [hallId, setHallId] = useState("0");
    const [date, setDate] = useState("");
    const [message, setMessage] = useState("");
    const [saving, setSaving] = useState(false);
    const [version, setVersion] = useState(0);

    async function loadData() {
        try {
            const [s, h] = await Promise.all([
                request<Slot[]>("slots"),
                request<Hall[]>("halls"),
            ]);
            setSlots(s);
            setHalls(h);
        } catch (err) {
            setMessage(err instanceof Error ? err.message : "Nieznany błąd");
        }
    }

    useEffect(() => {
        loadData();
    }, []);

    if (user?.role !== "manager") {
        return <Navigate to="/login" replace />;
    }

    const available = slots
        .filter((s) => s.hallId === hallId && s.date === date)
        .sort((a, b) => a.from.localeCompare(b.from));

    async function addEvent(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        const formElement = e.currentTarget;
        const form = new FormData(formElement);
        const from = String(form.get("from"));
        const endInput = String(form.get("to"));
        const to = endInput === "00:00" ? "24:00" : endInput;
        setMessage("");

        if (toMinutes(from) >= toMinutes(to)) {
            setMessage("Koniec musi być później niż początek.");
            return;
        }

        let covered = toMinutes(from);
        for (const slot of available) {
            if (toMinutes(slot.from) <= covered) {
                covered = Math.max(covered, toMinutes(slot.to));
            }
        }
        if (covered < toMinutes(to)) {
            setMessage("Sala nie jest dostępna w tych godzinach.");
            return;
        }

        setSaving(true);
        try {
            const events = await request<Event[]>("events");
            const busy = events.some(
                (ev) =>
                    ev.hallId === hallId &&
                    ev.date === date &&
                    toMinutes(from) < toMinutes(ev.to) &&
                    toMinutes(ev.from) < toMinutes(to)
            );
            if (busy) {
                throw new Error("W tym czasie jest już inne wydarzenie.");
            }

            await request("events", "POST", {
                name: String(form.get("name")),
                type: String(form.get("type")),
                ticketPrice: Number(form.get("ticketPrice")),
                hallId,
                date,
                from,
                to,
                managerId: user?.id,
                description: String(form.get("description")),
                image: String(form.get("image")),
            });

            formElement.reset();
            setVersion((v) => v + 1);
            setMessage("Wydarzenie zapisane.");
        } catch (err) {
            setMessage(err instanceof Error ? err.message : "Nieznany błąd");
        }
        await loadData();
        setSaving(false);
    }

    return (
        <>
            <main className="max-w-7xl pb-0 text-left">
                <h1>Nowe wydarzenie</h1>

                <form className="card grid grid-cols-2 items-end gap-4 md:grid-cols-4" onSubmit={addEvent}>
                    <label className="col-span-2 flex flex-col gap-1">
                        Nazwa wydarzenia
                        <input name="name" required />
                    </label>

                    <label className="flex flex-col gap-1">
                        Rodzaj
                        <select name="type">
                            {Object.entries(EVENT_TYPES).map(([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="flex flex-col gap-1">
                        Cena biletu
                        <input name="ticketPrice" type="number" min={0} step="0.01" required />
                    </label>

                    <label className="flex flex-col gap-1">
                        Sala
                        <select value={hallId} onChange={(e) => setHallId(e.target.value)}>
                            {halls.map((h) => (
                                <option key={h.id} value={h.id}>
                                    {h.number} - {h.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="flex flex-col gap-1">
                        Data
                        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
                    </label>

                    <label className="flex flex-col gap-1">
                        Od
                        <input name="from" type="time" required />
                    </label>

                    <label className="flex flex-col gap-1">
                        Do
                        <input name="to" type="time" required />
                    </label>

                    {date && (
                        <p className="col-span-full">
                            {available.length > 0
                                ? `Dostępne: ${available.map((s) => `${s.from}-${s.to}`).join(", ")}`
                                : "Sala nie jest dostępna w tym dniu."}
                        </p>
                    )}

                    <button type="submit" className="col-span-full justify-self-end" disabled={saving}>
                        Zarezerwuj
                    </button>

                    {message && <p className="col-span-full">{message}</p>}
                </form>
            </main>

            <Calendar readOnly version={version} />
        </>
    );
}

export default ManagerPanel;
