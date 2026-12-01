
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Music2,
  ArrowLeft,
  FileMusic,
  ExternalLink
} from "lucide-react";

import {
  carregarBiblioteca,
  obterCaminhoArquivo
} from "../services/bibliotecaService";

import "./Musica.css";

export default function Musica() {
  const { id } = useParams();

  const [musica, setMusica] = useState(null);
  const [acordes, setAcordes] = useState([]);
  const [erro, setErro] = useState("");

  useEffect(() => {
    carregarBiblioteca()
      .then((dados) => {
        const musicaEncontrada = dados.musicas.find(
          (item) => item.id === Number(id)
        );

        if (!musicaEncontrada) {
          setErro("Música não encontrada.");
          return;
        }

        setMusica(musicaEncontrada);

        const acordesRelacionados = dados.acordes.filter(
          (acorde) => musicaEncontrada.acordes?.includes(acorde.id)
        );

        setAcordes(acordesRelacionados);
      })
      .catch((error) => setErro(error.message));
  }, [id]);

  if (erro) {
    return <main className="musica-page">{erro}</main>;
  }

  if (!musica) {
    return <main className="musica-page">Carregando música...</main>;
  }

  const caminhoPdf = obterCaminhoArquivo(musica.partitura);

  return (
    <main className="musica-page">
      <header className="musica-header">
        <Link to="/" className="musica-brand">
          <Music2 size={25} />
          Biblioteca Musical
        </Link>

        <Link to="/" className="back-link">
          <ArrowLeft size={17} />
          Voltar
        </Link>
      </header>

      <section className="musica-content">
        <span className="eyebrow">DETALHES DA MÚSICA</span>
        <h1>{musica.nome}</h1>

        <div className="musica-layout">

          {/* BLOCO DA ESQUERDA: ACORDES */}
          <section className="painel-acordes">
            <div className="painel-heading">
              <div>
                <span className="eyebrow">ESTUDO MUSICAL</span>
                <h2>Acordes</h2>
              </div>

              <span className="painel-counter">
                {acordes.length}
              </span>
            </div>

            {acordes.length > 0 ? (
              <div className="musica-acordes-grid">
                {acordes.map((acorde) => (
                  <article
                    className="musica-acorde-card"
                    key={acorde.id}
                  >
                    <div className="musica-acorde-image">
                      <img
                        src={obterCaminhoArquivo(acorde.imagem)}
                        alt={`Acorde ${acorde.nome}`}
                      />
                    </div>

                    <h3>{acorde.nome}</h3>
                  </article>
                ))}
              </div>
            ) : (
              <div className="sem-acordes">
                <Music2 size={35} />
                <p>Nenhum acorde associado a esta música.</p>
              </div>
            )}
          </section>

          {/* BLOCO DA DIREITA: PARTITURA */}
          <section className="painel-partitura">
            <div className="painel-heading">
              <div>
                <span className="eyebrow">DOCUMENTO MUSICAL</span>
                <h2>Partitura</h2>
              </div>

              {caminhoPdf && (
                <a
                  href={caminhoPdf}
                  target="_blank"
                  rel="noreferrer"
                  className="pdf-external-link"
                  title="Abrir PDF em outra aba"
                >
                  <ExternalLink size={18} />
                </a>
              )}
            </div>

            {caminhoPdf ? (
              <div className="pdf-viewer">
                <iframe
                  src={caminhoPdf}
                  title={`Partitura de ${musica.nome}`}
                  width="100%"
                  height="100%"
                />
              </div>
            ) : (
              <div className="pdf-empty">
                <FileMusic size={45} />
                <p>Esta música ainda não possui partitura cadastrada.</p>
              </div>
            )}
          </section>

        </div>
      </section>
    </main>
  );
}
