
import { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Music2,
  ArrowLeft,
  FileMusic,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  RotateCcw
} from "lucide-react";

import { Document, Page, pdfjs } from "react-pdf";

import {
  carregarBiblioteca,
  obterCaminhoArquivo
} from "../services/bibliotecaService";

import "./Musica.css";

// Configuração do worker do PDF.js.
// Deve ficar no mesmo arquivo que utiliza Document e Page.
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

export default function Musica() {
  const { id } = useParams();

  const [musica, setMusica] = useState(null);
  const [acordes, setAcordes] = useState([]);
  const [erro, setErro] = useState("");

  // Estados do visualizador PDF
  const [numPaginas, setNumPaginas] = useState(0);
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [larguraVisualizador, setLarguraVisualizador] = useState(0);
  const [erroPdf, setErroPdf] = useState("");

  const visualizadorRef = useRef(null);
  const conteudoPdfRef = useRef(null);
  const paginasRef = useRef([]);

  // Carrega a música e seus acordes.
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

  // Mede a largura disponível para adaptar o PDF ao celular.
  useEffect(() => {
    const elemento = visualizadorRef.current;

    if (!elemento) return;

    const atualizarLargura = () => {
      setLarguraVisualizador(elemento.clientWidth);
    };

    atualizarLargura();

    const observer = new ResizeObserver(atualizarLargura);
    observer.observe(elemento);

    return () => observer.disconnect();
  }, []);

  // Atualiza o número da página conforme o usuário rola o PDF.
  useEffect(() => {
    const container = conteudoPdfRef.current;

    if (!container || !numPaginas) return;

    const observer = new IntersectionObserver(
      (entradas) => {
        const visiveis = entradas
          .filter((entrada) => entrada.isIntersecting)
          .sort(
            (a, b) => b.intersectionRatio - a.intersectionRatio
          );

        if (visiveis.length > 0) {
          const pagina = Number(
            visiveis[0].target.dataset.pagina
          );

          if (pagina) setPaginaAtual(pagina);
        }
      },
      {
        root: container,
        threshold: [0.3, 0.5, 0.7]
      }
    );

    paginasRef.current.forEach((elemento) => {
      if (elemento) observer.observe(elemento);
    });

    return () => observer.disconnect();
  }, [numPaginas]);

  // Chamado quando o PDF termina de carregar.
  function aoCarregarPdf({ numPages }) {
    setNumPaginas(numPages);
    setPaginaAtual(1);
    setErroPdf("");
    paginasRef.current = [];
  }

  // Navega até uma página específica.
  function navegarPagina(destino) {
    const pagina = Math.min(
      numPaginas,
      Math.max(1, destino)
    );

    setPaginaAtual(pagina);

    paginasRef.current[pagina - 1]?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  // Controla o zoom.
  function alterarZoom(valor) {
    setZoom((atual) => {
      const novoZoom = atual + valor;
      return Math.min(2, Math.max(0.6, novoZoom));
    });
  }

  if (erro) {
    return <main className="musica-page">{erro}</main>;
  }

  if (!musica) {
    return <main className="musica-page">Carregando música...</main>;
  }

  const caminhoPdf = obterCaminhoArquivo(musica.partitura);

  const larguraPagina = larguraVisualizador
    ? Math.round((larguraVisualizador - 32) * zoom)
    : undefined;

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
              <div className="pdf-viewer" ref={visualizadorRef}>

                {/* BARRA DE FERRAMENTAS */}
                <div className="pdf-toolbar">
                  <div className="pdf-toolbar-group">
                    <button
                      type="button"
                      onClick={() => navegarPagina(paginaAtual - 1)}
                      disabled={paginaAtual <= 1}
                      title="Página anterior"
                    >
                      <ChevronLeft size={19} />
                    </button>

                    <span className="pdf-page-counter">
                      {numPaginas > 0
                        ? `${paginaAtual} / ${numPaginas}`
                        : "Carregando"}
                    </span>

                    <button
                      type="button"
                      onClick={() => navegarPagina(paginaAtual + 1)}
                      disabled={
                        !numPaginas || paginaAtual >= numPaginas
                      }
                      title="Próxima página"
                    >
                      <ChevronRight size={19} />
                    </button>
                  </div>

                  <div className="pdf-toolbar-group">
                    <button
                      type="button"
                      onClick={() => alterarZoom(-0.2)}
                      disabled={zoom <= 0.6}
                      title="Diminuir zoom"
                    >
                      <ZoomOut size={18} />
                    </button>

                    <span className="pdf-zoom-value">
                      {Math.round(zoom * 100)}%
                    </span>

                    <button
                      type="button"
                      onClick={() => alterarZoom(0.2)}
                      disabled={zoom >= 2}
                      title="Aumentar zoom"
                    >
                      <ZoomIn size={18} />
                    </button>

                    <button
                      type="button"
                      onClick={() => setZoom(1)}
                      title="Restaurar zoom"
                    >
                      <RotateCcw size={17} />
                    </button>
                  </div>
                </div>

                {/* DOCUMENTO PDF */}
                <div
                  className="pdf-viewer-scroll"
                  ref={conteudoPdfRef}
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
                          "Não foi possível carregar a partitura. Verifique se o arquivo existe e tente novamente."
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
                      {Array.from(
                        new Array(numPaginas),
                        (_, indice) => indice + 1
                      ).map((numero) => (
                        <div
                          key={numero}
                          className="pdf-page-shell"
                          data-pagina={numero}
                          ref={(elemento) => {
                            paginasRef.current[numero - 1] = elemento;
                          }}
                        >
                          <Page
                            pageNumber={numero}
                            width={larguraPagina}
                            renderTextLayer={false}
                            renderAnnotationLayer={false}
                            loading={
                              <div className="pdf-loading">
                                Carregando página {numero}...
                              </div>
                            }
                          />
                        </div>
                      ))}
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
