import { NavLink, useLocation } from "react-router";
import { type User } from "./types/User";

function Navigation() {
  useLocation();
  const user: Omit<User, "password"> | null = JSON.parse(
    localStorage.getItem("user") ?? "null"
  );

  return (
    <nav className="flex justify-start gap-8 bg-white px-8 py-7 shadow-sm">
      <NavLink to="/">Repertuar</NavLink>
      
      {user?.role === "admin" && <NavLink to="/calendar">Kalendarz</NavLink>}
      {!user && <NavLink to="/login">Zaloguj</NavLink>}
      {user && <NavLink to="/login">Konto</NavLink>}

      {user?.role === "manager" && <NavLink to="/manager">Panel Menadżera</NavLink>}
    </nav>
  );
}

export default Navigation;
