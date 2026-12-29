import { useState, type SubmitEvent } from "react";
import { useNavigate } from "react-router";
import { type User } from "../types/User";

const DB_URL = import.meta.env.VITE_DB_URL as string;

function Login() {
    const [user, setUser] = useState<Omit<User, "password"> | null>(() =>
        JSON.parse(localStorage.getItem("user") ?? "null")
    );

    const [error, setError] = useState("");
    const navigate = useNavigate();

    async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        setError("");

        const form = new FormData(e.currentTarget);
        const username = form.get("username");
        const password = form.get("password");

        try {
            const response = await fetch(`${DB_URL}/users`);
            if (!response.ok) {
                throw new Error(`Błąd HTTP: ${response.status}`);
            }

            const users: User[] = await response.json();
            const found = users.find(
                (u) => u.username === username && u.password === password
            );

            if (!found) {
                setError("Zły login lub hasło");
                return;
            }

            const logged = { id: found.id, username: found.username, role: found.role };
            localStorage.setItem("user", JSON.stringify(logged));
            setUser(logged);
            navigate("/");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Nieznany błąd");
        }
    }

    function logout() {
        localStorage.removeItem("user");
        setUser(null);
        navigate("/login");
    }

    if (user) {
        return (
            <main className="max-w-lg text-left">
                <h1>Konto</h1>
                <div className="card flex flex-col items-start gap-4">
                    <p>Zalogowano jako {user.username} ({user.role})</p>
                    <button className="self-end" onClick={logout}>Wyloguj</button>
                </div>
            </main>
        );
    }

    return (
        <main className="max-w-lg text-left">
            <h1>Logowanie</h1>
            <form className="card flex flex-col gap-3" onSubmit={handleSubmit}>
                <label htmlFor="username">Login</label>
                <input type="text" id="username" name="username" required />
                <label htmlFor="password">Hasło</label>
                <input type="password" id="password" name="password" required />
                <button className="mt-3 py-4 self-end" type="submit">Zaloguj</button>
                {error && <p className="text-red-600">{error}</p>}
            </form>
        </main>
    );
}

export default Login;
