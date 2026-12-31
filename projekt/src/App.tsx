import "./styles/App.css";
import { BrowserRouter, Routes, Route } from "react-router";
import Navigation from "./components/Nav";
import Login from "./pages/auth/Login";
import Calendar from "./pages/Calendar/Calendar";
import Repertoire from "./pages/Repertoire";
import ManagerPanel from "./pages/manager/ManagerPanel";
import HallPage from "./pages/HallPage";
import Tickets from "./pages/Tickets";
import MyEvents from "./pages/manager/MyEvents";
import SalesPanel from "./pages/manager/SalesPanel";
import SeatPrices from "./pages/manager/SeatPrices";
import Cart from "./pages/manager/Cart";
import Approvals from "./pages/admin/Approvals";

function App() {
  return (
    <BrowserRouter>
      <Navigation />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Repertoire />} />
        <Route path="/calendar" element={<Calendar />} />
        <Route path="/manager" element={<ManagerPanel />} />
        <Route path="/manager/events" element={<MyEvents />} />
        <Route path="/manager/events/:eventId" element={<SalesPanel />} />
        <Route path="/manager/prices" element={<SeatPrices />} />
        <Route path="/manager/cart" element={<Cart />} />
        <Route path="/admin/approvals" element={<Approvals />} />
        <Route path="/hall/:eventId" element={<HallPage />} />
        <Route path="/tickets" element={<Tickets />} />
        <Route path="*" element={<main>Nie znaleziono strony</main>} />
      </Routes> 
    </BrowserRouter>
  );
}

export default App;
