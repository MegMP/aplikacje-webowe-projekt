import { useEffect, useState } from "react";
import { Navigate } from "react-router";
import { request } from "../../api/request";
import EventCard from "../../components/EventCard";
import { type Event } from "../../types/Event";
import { type Hall } from "../../types/Hall";
import { type User } from "../../types/User";
import { getUser } from "../../lib/session";

function Approvals() {
    const user = getUser();
    const [events, setEvents] = useState<Event[]>([]);
    const [halls, setHalls] = useState<Hall[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [error, setError] = useState("");

    useEffect(() => {
        Promise.all([request<Event[]>("events"), request<Hall[]>("halls"), request<User[]>("users")])
            .then(([e, h, u]) => {
                setEvents(e);
                setHalls(h);
                setUsers(u);
            })
            .catch(() => setError("Wystąpił błąd podczas ładowania danych."));
    }, []);

    if (user?.role !== "admin") {
        return <Navigate to="/login" replace />;
    }

    async function approve(id: string) {
        setError("");
        try {
            await request(`events/${id}`, "PATCH", { status: "approved" });
            setEvents((list) => list.filter((e) => e.id !== id));
        } catch {
            setError("Nie udało się zatwierdzić wydarzenia.");
        }
    }

    const items = events
        .filter((event) => event.status === "paid")
        .sort((a, b) => (a.date + a.from).localeCompare(b.date + b.from));

    return (
        <main className="max-w-7xl text-left">
            <h1>Zatwierdzenia</h1>

            {error && <p className="text-danger">{error}</p>}
            {!error && items.length === 0 && <p>Nic nie czeka na zatwierdzenie.</p>}

            <div className="flex flex-col gap-4">
                {items.map((event) => (
                    <div key={event.id} className="rounded-lg bg-surface px-4 sm:px-6">
                        <EventCard event={event} hall={halls.find((h) => h.id === event.hallId)}>
                            <p className="text-center">
                                Rezerwuje: <b>{users.find((u) => u.id === event.managerId)?.username}</b>
                            </p>
                            <button onClick={() => approve(event.id)}>Zatwierdź</button>
                        </EventCard>
                    </div>
                ))}
            </div>
        </main>
    );
}

export default Approvals;
