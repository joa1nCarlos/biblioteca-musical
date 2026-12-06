
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import GitHubConnection from "../components/GitHubConnection";
import { carregarBiblioteca } from "../services/bibliotecaService";
import { cadastrarMusicaNoGitHub } from "../services/githubService";
import { useNavigate } from "react-router-dom";

import "./CadastroMusicas.css";

function CadastroMusica() {
  const CHAVE_TOKEN = "biblioteca-musical.github-token";

  const [token, setToken] = useState(() => {
    return localStorage.getItem(CHAVE_TOKEN) || "";
  });

  const [biblioteca, setBiblioteca] = useState({
    musicas: [],
    acordes: []
  });

  const navigate = useNavigate();

  const [nome, setNome] = useState("");
  const [arquivo, setArquivo] = useState(null);
  const [acordesSelecionados, setAcordesSelecionados] = useState([]);

  const [carregandoBiblioteca, setCarregandoBiblioteca] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [mensagem, setMensagem] = useState(null);

  const inputArquivoRef = useRef(null);

  // Carrega os acordes do catálogo atual.
  useEffect(() => {
    async function carregarDados() {
      try {
        const dados = await carregarBiblioteca();

        setBiblioteca({
          musicas: Array.isArray(dados.musicas) ? dados.musicas : [],
          acordes: Array.isArray(dados.acordes) ? dados.acordes : []
        });
      } catch (erro) {
        setMensagem({
          tipo: "erro",
          texto: "Não foi possível carregar o catálogo de acordes. Erro:" + erro.message
        });
      } finally {
        setCarregandoBiblioteca(false);
      }
    }

    carregarDados();
  }, []);

  // Adiciona ou remove um acorde da seleção.
  function alternarAcorde(id) {
    setAcordesSelecionados((anteriores) => {
      if (anteriores.includes(id)) {
        return anteriores.filter((item) => item !== id);
      }

      return [...anteriores, id];
    });
  }
  
  function atualizarToken(novoToken) {
    if (novoToken) {
        localStorage.setItem(CHAVE_TOKEN, novoToken);
    } else {
        localStorage.removeItem(CHAVE_TOKEN);
    }

    setToken(novoToken);
    }

  // Envia a música, o PDF e as associações para o GitHub.
  async function cadastrarMusica(evento) {
    evento.preventDefault();

    setMensagem(null);

    if (!token) {
      setMensagem({
        tipo: "erro",
        texto: "Conecte-se ao GitHub antes de cadastrar uma música."
      });
      return;
    }

    if (!nome.trim()) {
      setMensagem({
        tipo: "erro",
        texto: "Informe o nome da música."
      });
      return;
    }

    if (!arquivo) {
      setMensagem({
        tipo: "erro",
        texto: "Selecione o arquivo PDF da partitura."
      });
      return;
    }

    try {
      setSalvando(true);

      const resultado = await cadastrarMusicaNoGitHub({
        token,
        nome,
        arquivo,
        acordesSelecionados
      });

      setMensagem({
        tipo: "sucesso",
        texto:
          `Música "${resultado.musica.nome}" cadastrada com sucesso! ` +
          `ID gerado: ${resultado.musica.id}. ` +
          "Os arquivos foram enviados ao GitHub e a publicação será iniciada."
      });

      // Limpa o formulário após o cadastro.
      setNome("");
      setArquivo(null);
      setAcordesSelecionados([]);

      if (inputArquivoRef.current) {
        inputArquivoRef.current.value = "";
      }
      navigate("/");

    } catch (erro) {
      setMensagem({
        tipo: "erro",
        texto: erro.message || "Não foi possível cadastrar a música."
      });
    } finally {
      setSalvando(false);
    }
  }

  return (
    <main className="cadastro-page">
      <header className="cadastro-header">
        <div>
          <Link to="/" className="voltar-inicio">
            ← Voltar à biblioteca
          </Link>

          <h1>Cadastrar partitura</h1>

          <p>
            Adicione uma música ao catálogo e associe seus acordes.
          </p>
        </div>
      </header>

      <GitHubConnection
        conectado={Boolean(token)}
        onConnect={atualizarToken}
      />

      <form className="cadastro-form" onSubmit={cadastrarMusica}>
        <section className="cadastro-secao">
          <h2>Informações da música</h2>

          <div className="cadastro-campo">
            <label htmlFor="nome-musica">
              Nome da música
            </label>

            <input
              id="nome-musica"
              type="text"
              value={nome}
              onChange={(evento) => setNome(evento.target.value)}
              placeholder="Ex.: Game of Thrones Theme"
              maxLength={100}
              required
            />
          </div>

          <div className="cadastro-campo">
            <label htmlFor="arquivo-partitura">
              Arquivo da partitura
            </label>

            <input
              ref={inputArquivoRef}
              id="arquivo-partitura"
              type="file"
              accept=".pdf,application/pdf"
              onChange={(evento) => {
                setArquivo(evento.target.files?.[0] || null);
              }}
              required
            />

            {arquivo && (
              <small className="arquivo-selecionado">
                Arquivo: {arquivo.name} —{" "}
                {(arquivo.size / (1024 * 1024)).toFixed(2)} MB
              </small>
            )}

            <small>
              Formato permitido: PDF. Limite inicial: 20 MB.
            </small>
          </div>
        </section>

        <section className="cadastro-secao">
          <div className="cadastro-acordes-titulo">
            <div>
              <h2>Associar acordes</h2>
              <p>
                Selecione os acordes utilizados nesta música.
              </p>
            </div>

            <span className="contador-acordes">
              {acordesSelecionados.length} selecionados
            </span>
          </div>

          {carregandoBiblioteca ? (
            <p>Carregando acordes...</p>
          ) : biblioteca.acordes.length === 0 ? (
            <p>Nenhum acorde foi cadastrado na biblioteca.</p>
          ) : (
            <div className="cadastro-lista-acordes">
              {biblioteca.acordes.map((acorde) => (
                <label
                  key={acorde.id}
                  className={
                    acordesSelecionados.includes(acorde.id)
                      ? "cadastro-acorde selecionado"
                      : "cadastro-acorde"
                  }
                >
                  <input
                    type="checkbox"
                    checked={acordesSelecionados.includes(acorde.id)}
                    onChange={() => alternarAcorde(acorde.id)}
                  />

                  <span>{acorde.nome}</span>
                </label>
              ))}
            </div>
          )}
        </section>

        {mensagem && (
          <div
            className={`cadastro-mensagem ${mensagem.tipo}`}
            role="status"
          >
            {mensagem.texto}
          </div>
        )}

        <div className="cadastro-acoes">
          <Link to="/" className="botao-cancelar">
            Cancelar
          </Link>

          <button
            type="submit"
            className="botao-salvar"
            disabled={
              salvando ||
              !token ||
              !nome.trim() ||
              !arquivo ||
              carregandoBiblioteca
            }
          >
            {salvando
              ? "Enviando para o GitHub..."
              : "Cadastrar música"}
          </button>
        </div>

        {!token && (
          <p className="aviso-token">
            Conecte seu token do GitHub para habilitar o cadastro.
          </p>
        )}
      </form>

      {mensagem?.tipo === "sucesso" && (
        <p className="link-actions">
          <a
            href="https://github.com/joa1nCarlos/biblioteca-musical/actions"
            target="_blank"
            rel="noreferrer"
          >
            Acompanhar publicação no GitHub Actions
          </a>
        </p>
      )}
    </main>
  );
}

export default CadastroMusica;
