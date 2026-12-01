

import { HashRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/home.jsx";
import Acordes from "./pages/acordes.jsx";
import Musica from "./pages/musica.jsx";

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/acordes" element={<Acordes />} />
        <Route path="/musica/:id" element={<Musica />} />
      </Routes>
    </HashRouter>
  );
}

export default App;
