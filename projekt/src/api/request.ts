const DB_URL = import.meta.env.VITE_DB_URL as string;

export async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
    const response = await fetch(`${DB_URL}/${path}`, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) {
        throw new Error(`Błąd HTTP: ${response.status}`);
    }
    return response.json();
}

export const pause = () => new Promise((resolve) => setTimeout(resolve, 700));
