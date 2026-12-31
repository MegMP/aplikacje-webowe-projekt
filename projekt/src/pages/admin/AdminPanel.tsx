import { useState, type SubmitEvent } from "react";
import { addDays, formatDate } from "../../lib/dates";
import { toMinutes } from "../../lib/availability";
import { type Slot } from "../../types/Slot";
import { WEEKDAYS, type Weekday } from "../../types/Weekday";
import "./AdminPanel.css";
import TimeSelect from "../../components/TimeSelect";
import { pause, request } from "../../api/request";

interface Props {
  newSlot: { date: string; from: string; to: string };
  hallId: string;
  onSaved: (firstDate: string) => void;
  onCancel: () => void;
}

function buildSlots(
  dateFrom: string,
  dateTo: string,
  weekdays: Weekday[],
  ranges: { from: string; to: string }[],
) {
  const result: { date: string; from: string; to: string }[] = [];
  const last = new Date(`${dateTo}T00:00`);

  for (
    let day = new Date(`${dateFrom}T00:00`);
    day <= last;
    day = addDays(day, 1)
  ) {
    if (!weekdays.includes(day.getDay() as Weekday)) {
      continue;
    }

    for (const { from, to } of ranges) {
      if (from < to) {
        result.push({ date: formatDate(day), from, to });
        continue;
      }

      result.push({ date: formatDate(day), from, to: "24:00" });
      if (to !== "00:00") {
        result.push({ date: formatDate(addDays(day, 1)), from: "00:00", to });
      }
    }
  }
  return result;
}

function AdminPanel({ newSlot, hallId, onSaved, onCancel }: Props) {
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [recurring, setRecurring] = useState(false);
  const [rangeIds, setRangeIds] = useState([0]);

  async function addSlot(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const form = new FormData(e.currentTarget);
    const recurring = form.get("mode") === "recurring";
    const dateFrom = String(form.get("dateFrom"));

    const dateTo = recurring ? String(form.get("dateTo")) : dateFrom;
    const weekdays = (
      recurring
        ? form.getAll("weekday").map(Number)
        : [new Date(`${dateFrom}T00:00`).getDay()]
    ) as Weekday[];
    const ends = form.getAll("to").map(String);
    const ranges = form
      .getAll("from")
      .map((from, i) => ({ from: String(from), to: ends[i] }));

    if (dateTo < dateFrom) {
      setError("Data końcowa jest wcześniejsza niż początkowa.");
      return;
    }
    if (ranges.some((r) => r.from === r.to)) {
      setError("Początek i koniec przedziału nie mogą być takie same.");
      return;
    }

    const added = buildSlots(dateFrom, dateTo, weekdays, ranges);
    if (added.length === 0) {
      setError("W tym okresie nie ma żadnego z wybranych dni.");
      return;
    }

    const overlap = (
      x: { date: string; from: string; to: string },
      y: typeof x,
    ) =>
      x.date === y.date &&
      toMinutes(x.from) < toMinutes(y.to) &&
      toMinutes(y.from) < toMinutes(x.to);

    if (added.some((x, i) => added.some((y, j) => i < j && overlap(x, y)))) {
      setError("Podane przedziały godzin nakładają się na siebie.");
      return;
    }

    setSaving(true);
    try {
      const current = await request<Slot[]>("slots");

      const conflict = current.find(
        (s) => s.hallId === hallId && added.some((x) => overlap(x, s)),
      );
      if (conflict) {
        throw new Error(
          `Kolizja z terminem ${conflict.date} ${conflict.from}-${conflict.to}.`,
        );
      }

      let missing = added;
      for (let attempt = 0; attempt < 3 && missing.length > 0; attempt++) {
        for (const [i, slot] of missing.entries()) {
          setProgress(`${i + 1} z ${missing.length}`);
          await request("slots", "POST", { hallId, ...slot });
          await pause();
        }
        const saved = await request<Slot[]>("slots");
        missing = missing.filter(
          (x) => !saved.some((s) => s.hallId === hallId && s.date === x.date && s.from === x.from && s.to === x.to),
        );
      }
      if (missing.length > 0) {
        throw new Error(`Nie udało się zapisać terminów: ${missing.length}.`);
      }
      onSaved(added[0].date);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nieznany błąd");
    }
    setSaving(false);
  }

  return (
    <form className="slot-form card items-center" onSubmit={addSlot}>
      {error && <p className="error">{error}</p>}

      <div className="form-row">
        <label>
          <input
            type="radio"
            name="mode"
            value="once"
            checked={!recurring}
            onChange={() => setRecurring(false)}
          />
          Jednorazowy
        </label>
        <label>
          <input
            type="radio"
            name="mode"
            value="recurring"
            checked={recurring}
            onChange={() => setRecurring(true)}
          />
          Cykliczny
        </label>
      </div>

      <div className="form-row">
        <label>
          {recurring ? "Od" : "Dzień"}
          <input
            type="date"
            name="dateFrom"
            defaultValue={newSlot.date}
            required
          />
        </label>
        {recurring && (
          <label>
            Do
            <input
              type="date"
              name="dateTo"
              defaultValue={newSlot.date}
              required
            />
          </label>
        )}
      </div>

      {recurring && (
        <div className="form-row">
          {WEEKDAYS.map((day) => (
            <label key={day.value}>
              <input type="checkbox" name="weekday" value={day.value} />
              {day.label}
            </label>
          ))}
        </div>
      )}

      {rangeIds.map((id, index) => (
        <div className="form-row" key={id}>
          <label>
            Od
            <TimeSelect name="from" defaultValue={index === 0 ? newSlot.from : ""} />
          </label>
          <label>
            Do
            <TimeSelect name="to" defaultValue={index === 0 ? newSlot.to : ""} />
          </label>
          {rangeIds.length > 1 && (
            <button
              type="button"
              onClick={() => setRangeIds(rangeIds.filter((r) => r !== id))}
            >
              Usuń przedział
            </button>
          )}
        </div>
      ))}

      <div className="form-row">
        <button
          type="button"
          onClick={() => setRangeIds([...rangeIds, Math.max(...rangeIds) + 1])}
        >
          + Przedział godzin
        </button>
        <button type="submit" disabled={saving}>
          {saving ? `Zapisywanie ${progress}` : "Zapisz"}
        </button>
        <button type="button" onClick={onCancel}>
          Anuluj
        </button>
      </div>
    </form>
  );
}

export default AdminPanel;
