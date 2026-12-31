import { type ReactNode } from "react";
import { EVENT_TYPES, type Event } from "../types/Event";
import { type Hall } from "../types/Hall";
import Description from "./Description";
import { activePromo } from "../lib/pricing";

interface Props {
    event: Event;
    hall?: Hall;
    children: ReactNode;
}

function EventCard({ event, hall, children }: Props) {
    const [year, month, day] = event.date.split("-");

    return (
        <article className="flex flex-col gap-6 py-6 md:flex-row md:items-start">
            <div className="flex h-52 w-full shrink-0 flex-col items-center justify-center rounded-md bg-soft-light md:w-52">
                <span className="text-5xl">{day}</span>
                <span className="text-2xl">{month}-{year}</span>
                <span>godz. {event.from}</span>
            </div>

            {event.image ? (
                <img className="h-52 w-full shrink-0 rounded-md object-cover md:w-52" src={event.image} alt="" />
            ) : (
                <div className="flex h-52 w-full shrink-0 items-center justify-center rounded-md bg-soft-strong text-soft-text md:w-52">
                    {EVENT_TYPES[event.type]}
                </div>
            )}

            <div className="min-w-0 flex-1 wrap-break-word">
                <h2>{event.name}</h2>
                <p className="mt-2 font-semibold">{EVENT_TYPES[event.type]}</p>
                <div className="mt-2">
                    <b>{hall && <p>{hall.name}, sala {hall.number}</p>}</b>
                    <p><b>Godzina:</b> {event.from}-{event.to}</p>
                    <p>
                        <b>Cena biletu:</b> {event.ticketPrice} zł
                        {activePromo(event) && <span className="text-danger">, promocja -{activePromo(event)!.percent}%{activePromo(event)!.seats && " na wybrane miejsca"}</span>}
                    </p>
                    {event.description && <Description text={event.description} />}
                </div>
            </div>

            <div className="flex w-full flex-col gap-3 md:w-56 md:self-center">{children}</div>
        </article>
    );
}

export default EventCard;
