

import { HashRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/home.jsx";
import Acordes from "./pages/acordes.jsx";
import Musica from "./pages/musica.jsx";
import CadastroMusica from "./pages/cadastroMusicas.jsx";
import Musicas from "./pages/musicas";
import Associacoes from "./pages/associacoes.jsx";

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/acordes" element={<Acordes />} />
        <Route path="/musica/:id" element={<Musica />} />
        <Route path="/cadastro-musica" element={<CadastroMusica />} />
        <Route path="/musicas" element={<Musicas />} />
        <Route path="/associacoes/:id" element={<Associacoes />} />
      </Routes>
    </HashRouter>
  );
}

export default App;
