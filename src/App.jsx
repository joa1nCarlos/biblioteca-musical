

import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/home";
import Acordes from "./pages/acordes";
import Musica from "./pages/musica";

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/acordes" element={<Acordes />} />
        <Route path="/musica/:id" element={<Musica />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
