import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { request } from "../../api/request";
import EventCard from "../../components/EventCard";
import { isApproved, type Event } from "../../types/Event";
import { type Hall } from "../../types/Hall";
import { getUser } from "../../lib/session";

function MyEvents() {
    const user = getUser();
    const navigate = useNavigate();
    const [events, setEvents] = useState<Event[]>([]);
    const [halls, setHalls] = useState<Hall[]>([]);
    const [error, setError] = useState("");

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
        .filter((event) => event.managerId === user.id && (isApproved(event) || event.status === "cancelled"))
        .sort((a, b) => (a.date + a.from).localeCompare(b.date + b.from));

    async function cancel(event: Event) {
        if (!window.confirm(`Odwołać wydarzenie „${event.name}”? Tego nie da się cofnąć.`)) return;
        setError("");
        try {
            const cancelled = await request<Event>(`events/${event.id}`, "PATCH", { status: "cancelled" });
            setEvents((list) => list.map((e) => (e.id === event.id ? cancelled : e)));
        } catch {
            setError("Nie udało się odwołać wydarzenia.");
        }
    }

    return (
        <main className="max-w-7xl text-left">
            <h1>Sprzedaż biletów</h1>

            {error && <p className="text-danger">{error}</p>}
            {!error && items.length === 0 && <p>Nie masz jeszcze wydarzeń.</p>}

            <div className="flex flex-col gap-4">
                {items.map((event) => (
                    <div key={event.id} className="rounded-lg bg-surface px-4 sm:px-6">
                        <EventCard event={event} hall={halls.find((h) => h.id === event.hallId)}>
                            {event.status === "cancelled" ? (
                                <p className="rounded-md bg-soft py-4 text-center text-danger">Odwołane</p>
                            ) : (
                                <>
                                    <button onClick={() => navigate(`/manager/events/${event.id}`)}>
                                        Zarządzaj sprzedażą
                                    </button>
                                    {new Date(`${event.date}T${event.from}`).getTime() > Date.now() && (
                                        <button onClick={() => cancel(event)}>Odwołaj</button>
                                    )}
                                </>
                            )}
                        </EventCard>
                    </div>
                ))}
            </div>
        </main>
    );
}

export default MyEvents;
