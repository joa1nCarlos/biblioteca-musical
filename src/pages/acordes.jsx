
import { useEffect, useState } from "react";
import { Music2, Search, ArrowLeft } from "lucide-react";

import {
  carregarBiblioteca,
  obterCaminhoArquivo
} from "../services/bibliotecaService";

import "./Acordes.css";

const filtros = [
  { id: "todos", nome: "Todos" },
  { id: "maior", nome: "Maiores" },
  { id: "menor", nome: "Menores" },
  { id: "sustenido", nome: "Sustenidos (#)" },
  { id: "bemol", nome: "Bemóis (♭)" },
  { id: "diminuto", nome: "Diminutos" },
  { id: "aumentado", nome: "Aumentados" }
];

export default function Acordes() {
  const [acordes, setAcordes] = useState([]);
  const [busca, setBusca] = useState("");
  const [filtroAtivo, setFiltroAtivo] = useState("todos");
  const [erro, setErro] = useState("");

  useEffect(() => {
    carregarBiblioteca()
      .then((dados) => setAcordes(dados.acordes || []))
      .catch((error) => setErro(error.message));
  }, []);

  const acordesFiltrados = acordes.filter((acorde) => {
    const correspondeBusca = acorde.nome
      .toLowerCase()
      .includes(busca.toLowerCase());

    const correspondeFiltro =
      filtroAtivo === "todos" ||
      (acorde.categorias || []).includes(filtroAtivo);

    return correspondeBusca && correspondeFiltro;
  });

  return (
    <main className="acordes-page">
      <header className="acordes-header">
        <a href="/" className="acordes-brand">
          <Music2 size={25} />
          Biblioteca Musical
        </a>

        <a href="/" className="back-link">
          <ArrowLeft size={17} />
          Voltar ao início
        </a>
      </header>

      <section className="acordes-content">
        <span className="eyebrow">ESTUDO MUSICAL</span>

        <h1>Galeria de acordes</h1>

        <p className="acordes-description">
          Explore os acordes da biblioteca por categoria ou pesquise pelo nome.
        </p>

        <div className="acordes-search">
          <Search size={20} />

          <input
            type="text"
            placeholder="Pesquisar acorde..."
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
          />
        </div>

        <div className="acordes-filtros">
          {filtros.map((filtro) => (
            <button
              key={filtro.id}
              type="button"
              className={`filtro-btn ${
                filtroAtivo === filtro.id ? "ativo" : ""
              }`}
              onClick={() => setFiltroAtivo(filtro.id)}
            >
              {filtro.nome}
            </button>
          ))}
        </div>

        {erro && <p className="error-message">{erro}</p>}

        <div className="acordes-resultados">
          <span>
            {acordesFiltrados.length}{" "}
            {acordesFiltrados.length === 1
              ? "acorde encontrado"
              : "acordes encontrados"}
          </span>
        </div>

        <div className="acordes-grid">
          {acordesFiltrados.map((acorde) => (
            <article className="acorde-card" key={acorde.id}>
              <div className="acorde-image-container">
                <img
                  src={obterCaminhoArquivo(acorde.imagem)}
                  alt={`Imagem do acorde ${acorde.nome}`}
                />
              </div>

              <div className="acorde-card-info">
                <h2>{acorde.nome}</h2>
              </div>
            </article>
          ))}
        </div>

        {!erro && acordesFiltrados.length === 0 && (
          <p className="empty-message">
            Nenhum acorde encontrado nesta categoria.
          </p>
        )}

        <div className="acordes-total">
          {acordes.length} acordes cadastrados na biblioteca
        </div>
      </section>
    </main>
  );
}
