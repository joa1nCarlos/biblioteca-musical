
import { useEffect, useState } from "react";
import {
  Music2,
  FileMusic,
  Search,
  ArrowLeft,
  ExternalLink
} from "lucide-react";

import { Link } from "react-router-dom";

import {
  carregarBiblioteca,
  obterCaminhoArquivo
} from "../services/bibliotecaService";

import "./Musicas.css";

export default function Musicas() {
  const [musicas, setMusicas] = useState([]);
  const [busca, setBusca] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    carregarBiblioteca()
      .then((biblioteca) => {
        setMusicas(biblioteca.musicas || []);
      })
      .catch((error) => {
        setErro(error.message || "Não foi possível carregar as músicas.");
      })
      .finally(() => {
        setCarregando(false);
      });
  }, []);

  const musicasFiltradas = musicas.filter((musica) =>
    musica.nome?.toLowerCase().includes(busca.toLowerCase())
  );

  return (
    <main className="musicas-page">
      <header className="musicas-topbar">
        <Link to="/" className="musicas-voltar">
          <ArrowLeft size={20} />
          Voltar ao início
        </Link>

        <div className="musicas-brand">
          <Music2 size={26} />
          <span>Biblioteca Musical</span>
        </div>
      </header>

      <section className="musicas-hero">
        <span className="eyebrow">SUA COLEÇÃO</span>

        <h1>Músicas cadastradas</h1>

        <p>
          Encontre suas músicas, consulte partituras e acesse
          os materiais associados a cada uma delas.
        </p>
      </section>

      <section className="musicas-content">
        <div className="musicas-section-heading">
          <div>
            <h2>Minha coleção</h2>
            <p>
              {musicas.length}{" "}
              {musicas.length === 1 ? "música cadastrada" : "músicas cadastradas"}
            </p>
          </div>

          <Link
            to="/cadastro-musica"
            className="musicas-cadastrar"
          >
            + Cadastrar partitura
          </Link>
        </div>

        <div className="musicas-search">
          <Search size={20} />

          <input
            type="text"
            placeholder="Pesquisar música..."
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
          />
        </div>

        {erro && (
          <p className="musicas-erro">{erro}</p>
        )}

        {carregando && (
          <p className="musicas-vazio">Carregando músicas...</p>
        )}

        {!carregando && !erro && (
          <div className="musicas-lista">
            {musicasFiltradas.map((musica) => {
              const caminhoPdf = musica.partitura
                ? obterCaminhoArquivo(musica.partitura)
                : null;

              return (
                <article className="musica-item" key={musica.id}>
                  <div className="musica-item-icone">
                    <FileMusic size={28} />
                  </div>

                  <div className="musica-item-info">
                    <h3>{musica.nome}</h3>

                    <p>
                      {musica.acordes?.length || 0} acordes associados
                    </p>

                    {musica.audio && (
                      <span className="musica-item-audio">
                        <Music2 size={14} />
                        Áudio disponível
                      </span>
                    )}
                  </div>

                  <div className="musica-item-acoes">
                    <Link
                      to={`/musica/${musica.id}`}
                      className="musica-detalhes"
                    >
                      Ver detalhes
                    </Link>

                    {caminhoPdf && (
                      <a
                        href={caminhoPdf}
                        target="_blank"
                        rel="noreferrer"
                        className="musica-pdf"
                        title="Abrir partitura em outra aba"
                      >
                        <ExternalLink size={17} />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}

            {musicasFiltradas.length === 0 && (
              <p className="musicas-vazio">
                {busca
                  ? "Nenhuma música encontrada para essa pesquisa."
                  : "Nenhuma música cadastrada ainda."}
              </p>
            )}
          </div>
        )}
      </section>

      <footer className="musicas-footer">
        <Music2 size={18} />
        <span>Biblioteca Musical</span>
      </footer>
    </main>
  );
}
