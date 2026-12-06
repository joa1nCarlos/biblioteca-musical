
import { useEffect, useState } from "react";
import {
  Music2,
  FileMusic,
  Images,
  AudioLines,
  Library,
  Search,
  ArrowRight
} from "lucide-react";

import {
  carregarBiblioteca,
  obterCaminhoArquivo
} from "../services/bibliotecaService";

import { Link } from "react-router-dom";

import "./Home.css";

export default function Home() {
  const [biblioteca, setBiblioteca] = useState({
    musicas: [],
    acordes: []
  });

  const [busca, setBusca] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    carregarBiblioteca()
      .then(setBiblioteca)
      .catch((error) => setErro(error.message));
  }, []);

  const musicasFiltradas = biblioteca.musicas.filter((musica) =>
    musica.nome.toLowerCase().includes(busca.toLowerCase())
  );

  const secoes = [
    {
      titulo: "Partituras",
      descricao: "Consulte suas partituras musicais.",
      icone: FileMusic,
      destino: "musicas"
    },
    {
      titulo: "Acordes",
      descricao: "Estude e consulte posições de acordes.",
      icone: Images,
      destino: "acordes"
    },
    {
      titulo: "Áudios",
      descricao: "Escute as músicas da sua coleção.",
      icone: AudioLines,
      destino: "audios"
    },
    {
      titulo: "Biblioteca",
      descricao: "Explore toda a sua coleção.",
      icone: Library,
      destino: "biblioteca"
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
          <a href="#musicas">Músicas</a>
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
          <div >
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
              <a
                href={secao.destino === "acordes" ? "/acordes" : `#${secao.destino}`}
                className="category-card"
                key={secao.destino}
              >
                <Icone size={30} />
                <h3>{secao.titulo}</h3>
                <p>{secao.descricao}</p>
                <ArrowRight size={18} className="card-arrow" />
              </a>
            );
          })}
        </div>
      </section>

      <section className="content-section" id="musicas">
        <div className="section-heading">
          <div>
            <span className="eyebrow">SUA COLEÇÃO</span>
            <h2>Músicas cadastradas</h2>
          </div>

          <span className="counter">
            {biblioteca.musicas.length} músicas
          </span>
        </div>

        <div className="search-box">
          <Search size={20} />
          <input
            type="text"
            placeholder="Pesquisar música..."
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
          />

        </div>
        {erro && <p className="error-message">{erro}</p>}

        <div className="music-list">
          {musicasFiltradas.map((musica) => (
            <article className="music-card" key={musica.id}>
              <div className="music-icon">
                <FileMusic size={28} />
              </div>

              <div className="music-info">
                <h3>{musica.nome}</h3>
                <p>
                  {musica.acordes?.length || 0} acordes associados
                </p>
              </div>
              <Link
                to={`/musica/${musica.id}`}
                className="pdf-link"
              >
                Ver detalhes
              </Link>
              {console.log(obterCaminhoArquivo(musica.partitura))}
              <a
                href={obterCaminhoArquivo(musica.partitura)}
                target="_blank"
                rel="noreferrer"
                className="pdf-link"
                title="Abrir PDF original"
              >
                Abrir externo
              </a>
            </article>
          ))}

          {!erro && musicasFiltradas.length === 0 && (
            <p className="empty-message">
              Nenhuma música encontrada.
            </p>
          )}
        </div>
      </section>

      <footer>
        <Music2 size={18} />
        <span>Biblioteca Musical</span>
      </footer>
    </main>
  );
}
