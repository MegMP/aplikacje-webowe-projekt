import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { type Event } from "./types/Event";
import { type Hall as HallData } from "./types/Hall";

const DB_URL = import.meta.env.VITE_DB_URL as string;

function Hall() {
    const { eventId } = useParams();

    const [event, setEvent] = useState<Event | null>(null);
    const [hall, setHall] = useState<HallData | null>(null);

    useEffect(() => {
        async function loadData() {
            const e: Event = await (await fetch(`${DB_URL}/events/${eventId}`)).json();
            const h: HallData = await (await fetch(`${DB_URL}/halls/${e.hallId}`)).json();
            setEvent(e);
            setHall(h);
        }
        loadData();
    }, [eventId]);

    if (!event || !hall) {
        return <main>Ładowanie...</main>;
    }

    return (
        <main>
            <h1>{event.name}</h1>
            <p>{hall.name}, sala {hall.number}</p>
            <p>Liczba miejsc: {hall.capacity}</p>

            <div
                className="mt-6 grid justify-center gap-2"
                style={{ gridTemplateColumns: `repeat(${hall.seatsPerRow}, 2.5rem)` }}
            >
                {Array.from({ length: hall.rows * hall.seatsPerRow }, (_, i) => (
                    <button key={i} className="h-10 px-0!">
                        {i + 1}
                    </button>
                ))}
            </div>
        </main>
    );
}

export default Hall;