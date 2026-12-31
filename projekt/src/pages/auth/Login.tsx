import { useState, type SubmitEvent } from "react";
import { useNavigate } from "react-router";
import { type User } from "../../types/User";
import { request } from "../../api/request";
import { clearUser, getUser, saveUser, type SessionUser } from "../../lib/session";

function Login() {
    const [user, setUser] = useState<SessionUser | null>(getUser);

    const [error, setError] = useState("");
    const navigate = useNavigate();

    async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        setError("");

        const form = new FormData(e.currentTarget);
        const username = form.get("username");
        const password = form.get("password");

        try {
            const users = await request<User[]>("users");
            const found = users.find(
                (u) => u.username === username && u.password === password
            );

            if (!found) {
                setError("Zły login lub hasło");
                return;
            }

            const logged = { id: found.id, username: found.username, role: found.role };
            saveUser(logged);
            setUser(logged);
            navigate("/");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Nieznany błąd");
        }
    }

    function logout() {
        clearUser();
        setUser(null);
        navigate("/login");
    }

    if (user) {
        return (
            <main className="max-w-lg text-left">
                <h1>Konto</h1>
                <div className="card flex flex-col items-start gap-4">
                    <p>Zalogowano jako {user.username}</p>
                    <button className="self-end" onClick={logout}>Wyloguj</button>
                </div>
            </main>
        );
    }

    return (
        <main className="max-w-lg text-left">
            <h1>Logowanie</h1>
            <form className="card flex flex-col gap-4" onSubmit={handleSubmit}>
                <label className="flex flex-col gap-1">
                    Login
                    <input type="text" name="username" required />
                </label>
                <label className="flex flex-col gap-1">
                    Hasło
                    <input type="password" name="password" required />
                </label>
                <button className="mt-2 self-end px-8 py-3" type="submit">Zaloguj</button>
                {error && <p className="text-danger">{error}</p>}
            </form>
        </main>
    );
}

export default Login;
