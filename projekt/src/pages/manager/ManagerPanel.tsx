import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import Calendar from "../Calendar/Calendar";
import { bookingError, freeRanges, toMinutes, toTime } from "../../lib/availability";
import { EVENT_TYPES, type Event } from "../../types/Event";
import { type Hall } from "../../types/Hall";
import { type Slot } from "../../types/Slot";
import TimeSelect from "../../components/TimeSelect";
import { fileToDataUrl } from "../../lib/files";
import { request } from "../../api/request";
import { getUser } from "../../lib/session";

function ManagerPanel() {
    const user = getUser();

    const [slots, setSlots] = useState<Slot[]>([]);
    const [events, setEvents] = useState<Event[]>([]);
    const [halls, setHalls] = useState<Hall[]>([]);
    const [hallId, setHallId] = useState("0");
    const [date, setDate] = useState("");
    const navigate = useNavigate();
    const justSaved = !!useLocation().state?.saved;
    const [message, setMessage] = useState(justSaved ? "Wydarzenie dodane do koszyka." : "");
    const [saved, setSaved] = useState(justSaved);
    const [saving, setSaving] = useState(false);


    const [picked, setPicked] = useState({ from: "", n: 0 });
    const formRef = useRef<HTMLFormElement>(null);

    async function loadData() {
        try {
            const [s, h, ev] = await Promise.all([
                request<Slot[]>("slots"),
                request<Hall[]>("halls"),
                request<Event[]>("events"),
            ]);
            setSlots(s);
            setHalls(h);
            setEvents(ev);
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

    const available = freeRanges(slots, events, hallId, date);

    function pickTerm(pickedHall: string, pickedDate: string, from: string) {
        setHallId(pickedHall);
        setDate(pickedDate);
        setPicked((p) => ({ from, n: p.n + 1 }));
        setMessage("");
        formRef.current?.scrollIntoView({ behavior: "smooth" });
    }

    async function addEvent(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        const formElement = e.currentTarget;
        const form = new FormData(formElement);
        const from = String(form.get("from"));
        const endInput = String(form.get("to"));
        const to = endInput === "00:00" ? "24:00" : endInput;
        setMessage("");
        setSaved(false);

        if (toMinutes(from) >= toMinutes(to)) {
            setMessage("Koniec musi być później niż początek.");
            return;
        }

        setSaving(true);
        try {
            const [s, ev] = await Promise.all([
                request<Slot[]>("slots"),
                request<Event[]>("events"),
            ]);
            const problem = bookingError(s, ev, hallId, date, from, to);
            if (problem) {
                throw new Error(problem);
            }

            const poster = form.get("poster") as File;
            const image = poster.size > 0 ? await fileToDataUrl(poster) : undefined;

            const draft = {
                name: String(form.get("name")),
                type: String(form.get("type")),
                ticketPrice: Number(form.get("ticketPrice")),
                hallId,
                date,
                from,
                to,
                managerId: user?.id,
                image,
                description: String(form.get("description")).trim() || undefined,
            };
            navigate("/manager/prices", { state: { draft } });
            return;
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

                <form className="card grid grid-cols-2 items-end gap-4 md:grid-cols-4" onSubmit={addEvent} ref={formRef}>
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
                        <TimeSelect key={picked.n} name="from" defaultValue={picked.from} />
                    </label>

                    <label className="flex flex-col gap-1">
                        Do
                        <TimeSelect name="to" />
                    </label>

                    <label className="col-span-2 flex flex-col gap-1">
                        Plakat
                        <input name="poster" type="file" accept="image/*" />
                    </label>

                    <label className="col-span-full flex flex-col gap-1">
                        Opis
                        <textarea name="description" rows={3} maxLength={1000} />
                    </label>

                    {date && (
                        <p className={available.length > 0 ? "col-span-full" : "col-span-full text-danger"}>
                            {available.length > 0
                                ? `Dostępne: ${available.map((r) => `${toTime(r.start)}-${toTime(r.end)}`).join(", ")}`
                                : "Brak wolnych godzin w tym dniu."}
                        </p>
                    )}

                    <button type="submit" className="col-span-full justify-self-end" disabled={saving}>
                        Dalej: ceny miejsc
                    </button>

                    {message && <p className={saved ? "col-span-full" : "col-span-full text-danger"}>{message}</p>}
                </form>
            </main>

            <Calendar onPick={pickTerm} />
        </>
    );
}

export default ManagerPanel;
