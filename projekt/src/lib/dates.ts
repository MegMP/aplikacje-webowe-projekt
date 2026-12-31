export function formatDate(day: Date) {
    const m = String(day.getMonth() + 1).padStart(2, "0");
    const d = String(day.getDate()).padStart(2, "0");
    return `${day.getFullYear()}-${m}-${d}`;
}

export function addDays(day: Date, days: number) {
    const result = new Date(day);
    result.setDate(result.getDate() + days);
    return result;
}

export function getMonday(day: Date) {
    return addDays(day, -((day.getDay() + 6) % 7));
}

export const today = () => new Date().toLocaleDateString("sv-SE");
