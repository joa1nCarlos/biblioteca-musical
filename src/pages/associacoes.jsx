
import { useEffect, useState } from "react";
import {
  Music2,
  Search,
  ArrowLeft,
  Check,
  Plus,
  Save
} from "lucide-react";

import {
  Link,
  useNavigate,
  useParams
} from "react-router-dom";

import {
  carregarBiblioteca,
  obterCaminhoArquivo
} from "../services/bibliotecaService";

import {
  atualizarAcordesDaMusicaNoGitHub
} from "../services/githubService";

import "./Acordes.css";
import "./Associacoes.css";

const filtros = [
  { id: "todos", nome: "Todos" },
  { id: "maior", nome: "Maiores" },
  { id: "menor", nome: "Menores" },
  { id: "sustenido", nome: "Sustenidos (#)" },
  { id: "bemol", nome: "Bemóis (♭)" },
  { id: "diminuto", nome: "Diminutos" },
  { id: "aumentado", nome: "Aumentados" }
];

export default function Associacoes() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [musica, setMusica] = useState(null);
  const [acordes, setAcordes] = useState([]);
  const [acordesSelecionados, setAcordesSelecionados] = useState([]);

  const [busca, setBusca] = useState("");
  const [filtroAtivo, setFiltroAtivo] = useState("todos");

  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    carregarBiblioteca()
      .then((dados) => {
        const musicaEncontrada = dados.musicas.find(
          (item) => Number(item.id) === Number(id)
        );

        if (!musicaEncontrada) {
          setErro("Música não encontrada.");
          return;
        }

        setMusica(musicaEncontrada);
        setAcordes(dados.acordes || []);

        setAcordesSelecionados(
          (musicaEncontrada.acordes || []).map(Number)
        );
      })
      .catch((error) => {
        setErro(error.message);
      })
      .finally(() => {
        setCarregando(false);
      });
  }, [id]);

  function alternarAcorde(acordeId) {
    const idAcorde = Number(acordeId);

    setAcordesSelecionados((atuais) => {
      if (atuais.includes(idAcorde)) {
        return atuais.filter((item) => item !== idAcorde);
      }

      return [...atuais, idAcorde];
    });
  }

  async function salvarAssociacoes() {
    const token = localStorage.getItem(
      "biblioteca-musical.github-token"
    );

    if (!token) {
      setErro(
        "Token do GitHub não encontrado. Conecte seu GitHub antes de salvar."
      );
      return;
    }

    try {
      setSalvando(true);
      setErro("");

      await atualizarAcordesDaMusicaNoGitHub({
        token,
        musicaId: musica.id,
        acordesSelecionados
      });

      navigate(`/musica/${musica.id}`);
    } catch (error) {
      setErro(
        error.message || "Não foi possível salvar as associações."
      );
    } finally {
      setSalvando(false);
    }
  }

  const acordesFiltrados = acordes.filter((acorde) => {
    const correspondeBusca = acorde.nome
      .toLowerCase()
      .includes(busca.toLowerCase());

    const correspondeFiltro =
      filtroAtivo === "todos" ||
      (acorde.categorias || []).includes(filtroAtivo);

    return correspondeBusca && correspondeFiltro;
  });

  if (carregando) {
    return (
      <main className="acordes-page">
        <p className="empty-message">Carregando acordes...</p>
      </main>
    );
  }

  if (!musica) {
    return (
      <main className="acordes-page">
        <p className="error-message">
          {erro || "Música não encontrada."}
        </p>

        <Link to="/musicas" className="back-link">
          Voltar às músicas
        </Link>
      </main>
    );
  }

  return (
    <main className="acordes-page associacoes-page">
      <header className="acordes-header">
        <Link to="/" className="acordes-brand">
          <Music2 size={25} />
          Biblioteca Musical
        </Link>

        <Link to={`/musica/${musica.id}`} className="back-link">
          <ArrowLeft size={17} />
          Voltar à música
        </Link>
      </header>

      <section className="acordes-content">
        <span className="eyebrow">GERENCIAMENTO MUSICAL</span>

        <h1>Associar acordes</h1>

        <p className="acordes-description">
          Selecione os acordes que deseja associar à música:
        </p>

        <div className="associacoes-musica-atual">
          <Music2 size={20} />
          <strong>{musica.nome}</strong>
        </div>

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
              className={`filtro-btn ${filtroAtivo === filtro.id ? "ativo" : ""
                }`}
              onClick={() => setFiltroAtivo(filtro.id)}
            >
              {filtro.nome}
            </button>
          ))}
        </div>

        {erro && (
          <p className="error-message">{erro}</p>
        )}

        <div className="acordes-resultados">
          <span>
            {acordesFiltrados.length}{" "}
            {acordesFiltrados.length === 1
              ? "acorde encontrado"
              : "acordes encontrados"}
          </span>

          <span className="associacoes-contador">
            {acordesSelecionados.length} associados
          </span>
        </div>

        <div className="acordes-grid">
          {acordesFiltrados.map((acorde) => {
            const associado = acordesSelecionados.includes(
              Number(acorde.id)
            );

            return (
              <article
                className={`acorde-card ${associado ? "acorde-associado" : ""
                  }`}
                key={acorde.id}
              >
                <div className="acorde-image-container">
                  <img
                    src={obterCaminhoArquivo(acorde.imagem)}
                    alt={`Imagem do acorde ${acorde.nome}`}
                  />
                </div>

                <div className="acorde-card-info">
                  <h2>{acorde.nome}</h2>

                  <button
                    type="button"
                    className={`botao-alternar-associacao ${associado ? "associado" : ""
                      }`}
                    onClick={() => alternarAcorde(acorde.id)}
                  >
                    {associado ? (
                      <>
                        <Check size={16} />
                        Desassociar
                      </>
                    ) : (
                      <>
                        <Plus size={16} />
                        Associar
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {!erro && acordesFiltrados.length === 0 && (
          <p className="empty-message">
            Nenhum acorde encontrado nesta categoria.
          </p>
        )}

        <div className="associacoes-total">
          {acordesSelecionados.length} acordes associados à música
        </div>

        <div className="associacoes-salvar">
          <button
            type="button"
            onClick={salvarAssociacoes}
            disabled={salvando}
          >
            <Save size={18} />
            {salvando ? "Salvando..." : "Salvar associações"}
          </button>
        </div>
      </section>
    </main>
  );
}
