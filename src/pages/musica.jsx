
import { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Music2,
  ArrowLeft,
  FileMusic,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  RotateCcw
} from "lucide-react";

import { Document, Page, pdfjs } from "react-pdf";

import {
  carregarBiblioteca,
  obterCaminhoArquivo
} from "../services/bibliotecaService";

import "./Musica.css";

// Worker do PDF.js
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

export default function Musica() {
  const { id } = useParams();

  const [musica, setMusica] = useState(null);
  const [acordes, setAcordes] = useState([]);
  const [erro, setErro] = useState("");

  // Estados do visualizador
  const [numPaginas, setNumPaginas] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [larguraDisponivel, setLarguraDisponivel] = useState(720);
  const [erroPdf, setErroPdf] = useState("");

  const pdfScrollRef = useRef(null);

  // Carrega a música e seus acordes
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

  // Mede a área interna disponível para desenhar o PDF.
  useEffect(() => {
    const elemento = pdfScrollRef.current;

    if (!elemento || !musica?.partitura) return;

    function atualizarLargura() {
      const largura = elemento.getBoundingClientRect().width - 24;

      if (largura > 0) {
        setLarguraDisponivel(Math.floor(largura));
      }
    }

    const frame = requestAnimationFrame(atualizarLargura);

    const observer = new ResizeObserver(atualizarLargura);
    observer.observe(elemento);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [musica?.partitura]);

  function aoCarregarPdf({ numPages }) {
    setNumPaginas(numPages);
    setZoom(1);
    setErroPdf("");
  }

  function aumentarZoom() {
    setZoom((atual) => Math.min(2.5, atual + 0.25));
  }

  function diminuirZoom() {
    setZoom((atual) => Math.max(0.5, atual - 0.25));
  }

  function restaurarZoom() {
    setZoom(1);

    // Volta ao início da partitura ao restaurar o zoom.
    pdfScrollRef.current?.scrollTo({
      top: 0,
      left: 0,
      behavior: "smooth"
    });
  }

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
                  title="Abrir PDF original"
                >
                  <ExternalLink size={18} />
                </a>
              )}
            </div>

            {caminhoPdf ? (
              <div className="pdf-viewer">

                {/* BARRA DE FERRAMENTAS */}
                <div className="pdf-toolbar">
                  <div className="pdf-toolbar-info">
                    <FileMusic size={17} />
                    <span>
                      {numPaginas > 0
                        ? `${numPaginas} páginas`
                        : "Carregando partitura"}
                    </span>
                  </div>

                  <div className="pdf-toolbar-group">
                    <button
                      type="button"
                      onClick={diminuirZoom}
                      disabled={zoom <= 0.5}
                      title="Diminuir zoom"
                    >
                      <ZoomOut size={19} />
                    </button>

                    <span className="pdf-zoom-value">
                      {Math.round(zoom * 100)}%
                    </span>

                    <button
                      type="button"
                      onClick={aumentarZoom}
                      disabled={zoom >= 2.5}
                      title="Aumentar zoom"
                    >
                      <ZoomIn size={19} />
                    </button>

                    <button
                      type="button"
                      onClick={restaurarZoom}
                      title="Restaurar zoom"
                    >
                      <RotateCcw size={17} />
                    </button>
                  </div>
                </div>

                {/* DOCUMENTO COM TODAS AS PÁGINAS */}
                <div
                  className="pdf-viewer-scroll"
                  ref={pdfScrollRef}
                >
                  {erroPdf ? (
                    <div className="pdf-error">
                      <FileMusic size={40} />
                      <p>{erroPdf}</p>
                    </div>
                  ) : (
                    <Document
                      key={caminhoPdf}
                      file={caminhoPdf}
                      onLoadSuccess={aoCarregarPdf}
                      onLoadError={(error) => {
                        console.error("Erro ao carregar PDF:", error);
                        setErroPdf(
                          "Não foi possível carregar a partitura."
                        );
                      }}
                      loading={
                        <div className="pdf-loading">
                          Carregando partitura...
                        </div>
                      }
                      error={
                        <div className="pdf-error">
                          Não foi possível abrir este PDF.
                        </div>
                      }
                      noData="Nenhuma partitura selecionada."
                    >
                      {numPaginas > 0 && (
                        <div className="pdf-document-pages">
                          {Array.from(
                            { length: numPaginas },
                            (_, indice) => indice + 1
                          ).map((numero) => (
                            <div className="pdf-page-shell" key={numero}>
                              <Page
                                pageNumber={numero}
                                width={larguraDisponivel || 720}
                                scale={zoom}
                                renderMode="canvas"
                                renderTextLayer={false}
                                renderAnnotationLayer={false}
                                onRenderError={(error) => {
                                  console.error(
                                    `Erro ao renderizar página ${numero}:`,
                                    error
                                  );
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </Document>
                  )}
                </div>
              </div>
            ) : (
              <div className="pdf-empty">
                <FileMusic size={45} />
                <p>
                  Esta música ainda não possui partitura cadastrada.
                </p>
              </div>
            )}
          </section>

        </div>
      </section>
    </main>
  );
}
