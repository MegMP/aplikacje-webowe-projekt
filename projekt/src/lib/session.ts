import { type User } from "../types/User";

export type SessionUser = Omit<User, "password">;

const KEY = "user";

export function getUser(): SessionUser | null {
    return JSON.parse(localStorage.getItem(KEY) ?? "null");
}

export function saveUser(user: SessionUser) {
    localStorage.setItem(KEY, JSON.stringify(user));
}

export function clearUser() {
    localStorage.removeItem(KEY);
}
