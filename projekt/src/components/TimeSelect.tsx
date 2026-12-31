import { toTime } from "../lib/availability";

const TIMES = Array.from({ length: 48 }, (_, i) => toTime(i * 30));

function TimeSelect({ name, defaultValue = "" }: { name: string; defaultValue?: string }) {
    return (
        <select name={name} defaultValue={defaultValue} required>
            <option value="" disabled>
                --:--
            </option>
            {TIMES.map((time) => (
                <option key={time} value={time}>
                    {time}
                </option>
            ))}
        </select>
    );
}

export default TimeSelect;
