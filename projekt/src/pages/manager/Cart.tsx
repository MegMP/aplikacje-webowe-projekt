import { useEffect, useState } from "react";
import { Navigate } from "react-router";
import { request } from "../../api/request";
import EventCard from "../../components/EventCard";
import { type Event } from "../../types/Event";
import { type Hall } from "../../types/Hall";
import { getUser } from "../../lib/session";

function Cart() {
    const user = getUser();
    const [events, setEvents] = useState<Event[]>([]);
    const [halls, setHalls] = useState<Hall[]>([]);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState("");

    useEffect(() => {
        Promise.all([request<Event[]>("events"), request<Hall[]>("halls")])
            .then(([e, h]) => {
                setEvents(e);
                setHalls(h);
            })
            .catch(() => setError("Wystąpił błąd podczas ładowania danych."));
    }, []);

    if (user?.role !== "manager") {
        return <Navigate to="/login" replace />;
    }

    const items = events
        .filter((event) => event.managerId === user.id && (event.status === "cart" || event.status === "paid"))
        .sort((a, b) => (a.date + a.from).localeCompare(b.date + b.from));

    async function pay(id: string) {
        setError("");
        setBusy(id);
        try {
            const paid = await request<Event>(`events/${id}`, "PATCH", { status: "paid" });
            setEvents((list) => list.map((e) => (e.id === id ? paid : e)));
        } catch {
            setError("Płatność się nie powiodła.");
        }
        setBusy("");
    }

    async function remove(id: string) {
        setError("");
        setBusy(id);
        try {
            await request(`events/${id}`, "DELETE");
            setEvents((list) => list.filter((e) => e.id !== id));
        } catch {
            setError("Nie udało się usunąć rezerwacji.");
        }
        setBusy("");
    }

    return (
        <main className="max-w-7xl text-left">
            <h1>Koszyk</h1>

            {error && <p className="text-danger">{error}</p>}
            {!error && items.length === 0 && <p>Koszyk jest pusty.</p>}

            <div className="flex flex-col gap-4">
                {items.map((event) => (
                    <div key={event.id} className="rounded-lg bg-surface px-4 sm:px-6">
                        <EventCard event={event} hall={halls.find((h) => h.id === event.hallId)}>
                            {event.status === "cart" ? (
                                <>
                                    <button onClick={() => pay(event.id)} disabled={busy === event.id}>
                                        Zapłać
                                    </button>
                                    <button onClick={() => remove(event.id)} disabled={busy === event.id}>
                                        Usuń
                                    </button>
                                </>
                            ) : (
                                <p className="rounded-md bg-soft py-4 text-center">
                                    Opłacone, czeka na zatwierdzenie
                                </p>
                            )}
                        </EventCard>
                    </div>
                ))}
            </div>
        </main>
    );
}

export default Cart;
