import { NavLink, useLocation } from "react-router";
import { getUser } from "../lib/session";

function Navigation() {
  useLocation();
  const user = getUser();

  return (
    <nav className="bg-nav shadow-sm">
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-5 sm:gap-x-8 sm:py-6">
    <NavLink to="/">REPERTUAR</NavLink>
      
    {user?.role !== "manager" && <NavLink to="/calendar">KALENDARZ</NavLink>}
      {user?.role === "admin" && <NavLink to="/admin/approvals">OCZEKUJĄCE</NavLink>}

      {user?.role === "user" && <NavLink to="/tickets">MOJE BILETY</NavLink>}
    {user?.role === "manager" && <NavLink to="/manager" end>KALENDARZ</NavLink>}
      {user?.role === "manager" && <NavLink to="/manager/events">TWOJE WYDARZENIA</NavLink>}
      {user?.role === "manager" && <NavLink to="/manager/cart">KOSZYK</NavLink>}
      {!user && <NavLink to="/login">ZALOGUJ</NavLink>}
      {user && <NavLink to="/login">KONTO</NavLink>}
    </div>
    </nav>
  );
}

export default Navigation;
