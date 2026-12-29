import { useEffect, useState } from "react";
import { Navigate } from "react-router";
import AdminPanel from "./admin/AdminPanel";
import { type Hall } from "./types/Hall";
import { type Slot } from "./types/Slot";
import { type Event } from "./types/Event";
import { type User } from "./types/User";
import "./Calendar.css";

const DB_URL = import.meta.env.VITE_DB_URL as string;

export function toMinutes(time: string) {
  const [g, m] = time.split(":").map(Number);
  return g * 60 + m;
}

export function formatDate(day: Date) {
  const m = String(day.getMonth() + 1).padStart(2, "0");
  const d = String(day.getDate()).padStart(2, "0");
  return `${day.getFullYear()}-${m}-${d}`;
}

function toTime(hour: number) {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function addDays(day: Date, days: number) {
  const result = new Date(day);
  result.setDate(result.getDate() + days);
  return result;
}

function getMonday(day: Date) {
  return addDays(day, -((day.getDay() + 6) % 7));
}

function Calendar({ readOnly = false, version = 0 }: { readOnly?: boolean; version?: number }) {
  const user: Omit<User, "password"> | null = JSON.parse(
    localStorage.getItem("user") ?? "null",
  );
  const isAdmin = !readOnly && user?.role === "admin";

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

  async function fetchData<T>(path: string): Promise<T> {
    const response = await fetch(`${DB_URL}/${path}`);
    if (!response.ok) {
      throw new Error(`Błąd HTTP: ${response.status} (${path})`);
    }
    return response.json();
  }

  async function loadData() {
    try {
      const [h, s, e, u] = await Promise.all([
        fetchData<Hall[]>("halls"),
        fetchData<Slot[]>("slots"),
        fetchData<Event[]>("events"),
        fetchData<User[]>("users"),
      ]);
      setHalls(h);
      setSlots(s);
      setEvents(e);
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
      const response = await fetch(`${DB_URL}/slots/${slot.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error(`Usuwanie nie powiodło się (HTTP ${response.status})`);
      }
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
  const selectedHall = halls.find((h) => h.id === hallId);

  if (!readOnly && !isAdmin) {
    return <Navigate to="/login" replace />;
  }

  return (
    <main className="max-w-7xl text-left">
      <h1>Dostępność sal</h1>

      <div className="toolbar card bg-indigo-100!">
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
        {isAdmin && (
          <button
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

      <div className="calendar card">
        <div />
        {days.map((d) => (
          <div key={formatDate(d)} className="day-name">
            {d.toLocaleDateString("pl-PL", {
              weekday: "short",
              day: "numeric",
              month: "numeric",
            })}
          </div>
        ))}

        <div>
          {[...Array(24).keys()].map((g) => (
            <div key={g} className="hour">
              {toTime(g)}
            </div>
          ))}
        </div>

        {days.map((d) => {
          const dayText = formatDate(d);
          return (
            <div key={dayText} className="day">
              {[...Array(24).keys()].map((g) => (
                <button
                  key={g}
                  className="cell"
                  disabled={!isAdmin}
                  aria-label={`Dodaj termin ${dayText} ${toTime(g)}`}
                  onClick={() =>
                    setNewSlot({
                      date: dayText,
                      from: toTime(g),
                      to: toTime(g + 2 < 24 ? g + 2 : 0),
                    })
                  }
                />
              ))}

              {hallSlots
                .filter((s) => s.date === dayText)
                .map((s) => (
                  <div
                    key={s.id}
                    className="available"
                    style={{
                      top: (toMinutes(s.from) / 60) * 40,
                      height: ((toMinutes(s.to) - toMinutes(s.from)) / 60) * 40,
                    }}
                  >
                    {isAdmin && (
                      <button
                        aria-label="Usuń termin"
                        title={`Usuń termin ${s.from}-${s.to}`}
                        onClick={() => deleteSlot(s)}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}

              {events
                .filter(
                  (e) => e.hallId === hallId && e.date === dayText,
                )
                .map((e) => (
                  <div
                    key={e.id}
                    className="slot event"
                    style={{
                      top: (toMinutes(e.from) / 60) * 40,
                      height: ((toMinutes(e.to) - toMinutes(e.from)) / 60) * 40,
                    }}
                  >
                    {e.from}-{e.to}
                    <br />
                    {isAdmin
                      ? `${e.name} (${users.find((u) => u.id === e.managerId)?.username})`
                      : e.managerId === user?.id
                        ? e.name
                        : "zajęte"}
                  </div>
                ))}
            </div>
          );
        })}
      </div>
    </main>
  );
}

export default Calendar;
