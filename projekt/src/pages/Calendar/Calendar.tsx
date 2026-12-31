import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import AdminPanel from "../admin/AdminPanel";
import { type Hall } from "../../types/Hall";
import { type Slot } from "../../types/Slot";
import { EVENT_TYPES, isApproved, type Event } from "../../types/Event";
import { type User } from "../../types/User";
import { bufferRanges, freeRanges, toMinutes, toTime, type Range } from "../../lib/availability";
import { addDays, formatDate, getMonday } from "../../lib/dates";
import { request } from "../../api/request";
import { getUser } from "../../lib/session";
import "./Calendar.css";

const CELL = 24;
const FIRST_VISIBLE_HOUR = 8;

function position({ start, end }: Range) {
  return { top: (start / 30) * CELL, height: ((end - start) / 30) * CELL };
}

interface Props {
  version?: number;
  onPick?: (hallId: string, date: string, from: string) => void;
}

function Calendar({ version = 0, onPick }: Props) {
  const user = getUser();
  const isAdmin = user?.role === "admin";
  const isManager = user?.role === "manager";
  const seesAvailability = isAdmin || isManager;
  const navigate = useNavigate();

  const [halls, setHalls] = useState<Hall[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [hallId, setHallId] = useState("0");
  const [weekStart, setWeekStart] = useState(() => getMonday(new Date()));
  const [newSlot, setNewSlot] = useState<{
    date: string;
    from: string;
    to: string;
  } | null>(null);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => new Date());
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = FIRST_VISIBLE_HOUR * 2 * CELL;
    }
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  async function loadData() {
    try {
      const [h, s, e, u] = await Promise.all([
        request<Hall[]>("halls"),
        request<Slot[]>("slots"),
        request<Event[]>("events"),
        isAdmin ? request<User[]>("users") : Promise.resolve([]),
      ]);
      setHalls(h);
      setSlots(s);
      setEvents(e.filter((event) => event.status !== "cancelled"));
      setUsers(u);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nieznany błąd");
    }
  }

  useEffect(() => {
    loadData();
  }, [version]);

  async function deleteSlot(slot: Slot) {
    const used = events.some(
      (e) =>
        e.hallId === slot.hallId &&
        e.date === slot.date &&
        toMinutes(e.from) < toMinutes(slot.to) &&
        toMinutes(slot.from) < toMinutes(e.to),
    );
    if (used) {
      setError("Nie można usunąć terminu, w którym jest wydarzenie.");
      return;
    }
    if (!confirm("Usunąć ten termin?")) {
      return;
    }
    setError("");
    try {
      await request(`slots/${slot.id}`, "DELETE");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nieznany błąd");
    }
  }

  async function handleSaved(firstDate: string) {
    setNewSlot(null);
    setWeekStart(getMonday(new Date(`${firstDate}T00:00`)));
    await loadData();
  }

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const hallSlots = slots.filter((s) => s.hallId === hallId);
  const hallEvents = events.filter((e) => e.hallId === hallId);
  const visibleEvents = isManager
    ? hallEvents.filter((e) => e.managerId === user?.id)
    : hallEvents.filter((e) => isAdmin || isApproved(e));
  const today = formatDate(now);
  const selectedHall = halls.find((h) => h.id === hallId);
  const currentSlot = Math.floor((now.getHours() * 60 + now.getMinutes()) / 30);

  function openEvent(event: Event) {
    if (!isManager) {
      navigate(`/hall/${event.id}`);
    } else if (isApproved(event)) {
      navigate(`/manager/events/${event.id}`);
    } else {
      navigate("/manager/cart");
    }
  }

  return (
    <main className="max-w-7xl text-left">
      <h1>{seesAvailability ? "Dostępność sal" : "Kalendarz wydarzeń"}</h1>

      <div className="toolbar card bg-soft!">
        <div className="hall-picker">
          <label>
            Sala:{" "}
            <select
              value={hallId}
              onChange={(e) => setHallId(e.target.value)}
            >
              {halls.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.number}
                </option>
              ))}
            </select>
          </label>
          {selectedHall && (
            <div>
              <div>
                <b>{selectedHall.name}</b>
              </div>
              <div>Liczba miejsc: {selectedHall.capacity}</div>
            </div>
          )}
        </div>
        <div className="week-nav">
          <button onClick={() => setWeekStart(addDays(weekStart, -7))}>
            ‹ Poprzedni
          </button>
          <strong>
            {days[0].toLocaleDateString("pl-PL")} –{" "}
            {days[6].toLocaleDateString("pl-PL")}
          </strong>
          <button onClick={() => setWeekStart(addDays(weekStart, 7))}>
            Następny ›
          </button>
        </div>
        {isAdmin && (
          <button
            className="add-slot"
            onClick={() =>
              setNewSlot({
                date: formatDate(weekStart),
                from: "18:00",
                to: "20:00",
              })
            }
          >
            + Dodaj termin
          </button>
        )}
      </div>

      {error && <p className="error">{error}</p>}

      {isAdmin && newSlot && (
        <AdminPanel
          key={newSlot.date + newSlot.from}
          newSlot={newSlot}
          hallId={hallId}
          onSaved={handleSaved}
          onCancel={() => setNewSlot(null)}
        />
      )}

      <div className="legend">
        {Object.entries(EVENT_TYPES).map(([type, label]) => (
          <span key={type}>
            <i className={`type-${type}`} />
            {label}
          </span>
        ))}
        {seesAvailability && (
          <>
            <span>
              <i className="available-key" />
              Wolne
            </span>
            <span>
              <i className="buffer-key" />
              Przerwa na sprzątanie
            </span>
          </>
        )}
      </div>

      <div className="card">
        <div className="calendar" ref={scrollRef}>
          <div className="day-name" />
          {days.map((d) => {
            const dayText = formatDate(d);
            const count = visibleEvents.filter((e) => e.date === dayText).length;
            return (
              <div
                key={dayText}
                className={dayText === today ? "day-name today" : "day-name"}
              >
                {d.toLocaleDateString("pl-PL", {
                  weekday: "short",
                  day: "numeric",
                  month: "numeric",
                })}
                <small>Wydarzenia: {count}</small>
              </div>
            );
          })}

          <div>
            {[...Array(24).keys()].map((g) => (
              <div key={g} className="hour">
                {toTime(g * 60)}
              </div>
            ))}
          </div>

          {days.map((d) => {
            const dayText = formatDate(d);
            const green = isAdmin
              ? []
              : freeRanges(slots, events, hallId, dayText);
            return (
              <div key={dayText} className={dayText === today ? "day today" : "day"}>
                {[...Array(48).keys()].map((i) => {
                  const start = i * 30;
                  const pickable =
                    isManager &&
                    onPick !== undefined &&
                    green.some((r) => r.start <= start && start + 30 <= r.end);
                  return (
                    <button
                      key={i}
                      className="cell"
                      disabled={!isAdmin && !pickable}
                      aria-label={`${isAdmin ? "Dodaj" : "Wybierz"} termin ${dayText} ${toTime(start)}`}
                      onClick={() => {
                        if (pickable) {
                          onPick(hallId, dayText, toTime(start));
                          return;
                        }
                        setNewSlot({
                          date: dayText,
                          from: toTime(start),
                          to: toTime((start + 120) % (24 * 60)),
                        });
                      }}
                    />
                  );
                })}

                {isAdmin &&
                  hallSlots
                    .filter((s) => s.date === dayText)
                    .map((s) => (
                      <div
                        key={s.id}
                        className="available"
                        style={position({ start: toMinutes(s.from), end: toMinutes(s.to) })}
                      >
                        <button
                          aria-label="Usuń termin"
                          title={`Usuń termin ${s.from}-${s.to}`}
                          onClick={() => deleteSlot(s)}
                        >
                          ✕
                        </button>
                      </div>
                    ))}

                {isManager &&
                  green.map((r) => (
                    <div key={r.start} className="available" style={position(r)} />
                  ))}

                {seesAvailability &&
                  bufferRanges(events, hallId, dayText).map((r) => (
                    <div
                      key={`${r.start}-${r.end}`}
                      className="buffer"
                      style={position(r)}
                    />
                  ))}

                {visibleEvents
                  .filter((e) => e.date === dayText)
                  .map((e) => {
                    const past = new Date(`${e.date}T00:00`).setMinutes(toMinutes(e.to)) < now.getTime();
                    const owner = users.find((u) => u.id === e.managerId)?.username;
                    const details = [
                      e.name,
                      EVENT_TYPES[e.type],
                      `${e.date}, ${e.from}-${e.to}`,
                      selectedHall && `${selectedHall.name}, sala ${selectedHall.number}`,
                      `Cena biletu: ${e.ticketPrice} zł`,
                      isAdmin && `Rezerwujący: ${owner}`,
                    ]
                      .filter(Boolean)
                      .join("\n");
                    return (
                      <div
                        key={e.id}
                        className={`slot type-${e.type}${past ? " past" : ""}${isAdmin ? "" : " clickable"}`}
                        role={isAdmin ? undefined : "button"}
                        tabIndex={isAdmin ? undefined : 0}
                        onClick={isAdmin ? undefined : () => openEvent(e)}
                        onKeyDown={isAdmin ? undefined : (key) => key.key === "Enter" && openEvent(e)}
                        style={position({ start: toMinutes(e.from), end: toMinutes(e.to) })}
                        title={details}
                      >
                        {e.from}-{e.to}
                        <br />
                        {isAdmin ? `${e.name} (${owner})` : e.name}
                      </div>
                    );
                  })}

                {dayText === today && (
                  <div className="now" style={{ top: currentSlot * CELL, height: CELL }} title="Teraz" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}

export default Calendar;
