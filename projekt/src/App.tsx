import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router";
import Navigation from "./Nav";
import Login from "./auth/Login";
import Calendar from "./Calendar";
import Repertoire from "./Repertoire";
import ManagerPanel from "./manager/ManagerPanel";
import Hall from "./Hall";

function App() {
  return (
    <BrowserRouter>
      <Navigation />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Repertoire />} />
        <Route path="/calendar" element={<Calendar />} />
        <Route path="/manager" element={<ManagerPanel />} />
        <Route path="/hall/:eventId" element={<Hall />} />
      </Routes> 
    </BrowserRouter>
  );
}

export default App;
