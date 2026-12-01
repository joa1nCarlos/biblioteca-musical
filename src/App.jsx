

import { HashRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/home.jsx";
import Acordes from "./pages/acordes.jsx";
import Musica from "./pages/musica.jsx";
import CadastroMusica from "./pages/cadastroMusicas.jsx";

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/acordes" element={<Acordes />} />
        <Route path="/musica/:id" element={<Musica />} />
        <Route path="/cadastro-musica" element={<CadastroMusica />} />
      </Routes>
    </HashRouter>
  );
}

export default App;
