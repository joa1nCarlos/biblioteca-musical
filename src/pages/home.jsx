
import {
  Music2,
  FileMusic,
  Images,
  ArrowRight
} from "lucide-react";

import { Link } from "react-router-dom";

import "./Home.css";

export default function Home() {
  const secoes = [
    {
      titulo: "Partituras",
      descricao: "Consulte suas partituras musicais.",
      icone: FileMusic,
      destino: "/musicas"
    },
    {
      titulo: "Acordes",
      descricao: "Estude e consulte posições de acordes.",
      icone: Images,
      destino: "/acordes"
    }
  ];

  return (
    <main className="home">
      <header className="topbar">
        <div className="brand">
          <Music2 size={28} />
          <span>Biblioteca Musical</span>
        </div>

        <nav>
          <a href="#inicio">Início</a>
          <Link to="/musicas">Músicas</Link>
          <a href="#acessos">Explorar</a>
        </nav>
      </header>

      <section className="hero" id="inicio">
        <div className="hero-content">
          <span className="eyebrow">SUA COLEÇÃO MUSICAL</span>

          <h1>
            Sua música,
            <br />
            organizada.
          </h1>

          <p>
            Reúna partituras, imagens de acordes e áudios
            em um só lugar.
          </p>

          <div>
            <Link
              to="/cadastro-musica"
              className="home-cadastrar-partitura hero-button"
            >
              + Cadastrar partitura
            </Link>
          </div>
        </div>

        <div className="hero-icon">
          <Music2 size={120} strokeWidth={1} />
        </div>
      </section>

      <section className="content-section" id="acessos">
        <div className="section-heading">
          <div>
            <span className="eyebrow">EXPLORE</span>
            <h2>Sua biblioteca</h2>
          </div>
        </div>

        <div className="category-grid">
          {secoes.map((secao) => {
            const Icone = secao.icone;

            return (
              <Link
                to={secao.destino}
                className="category-card"
                key={secao.titulo}
              >
                <Icone size={30} />
                <h3>{secao.titulo}</h3>
                <p>{secao.descricao}</p>
                <ArrowRight size={18} className="card-arrow" />
              </Link>
            );
          })}
        </div>
      </section>

      <footer>
        <Music2 size={18} />
        <span>Biblioteca Musical</span>
      </footer>
    </main>
  );
}
