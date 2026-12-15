
import { useEffect, useState } from "react";
import {
  Music2,
  Search,
  ArrowLeft,
  Plus,
  X,
  Upload
} from "lucide-react";

import {
  carregarBiblioteca,
  obterCaminhoArquivo
} from "../services/bibliotecaService";

import {
  cadastrarAcordeNoGitHub
} from "../services/githubService";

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

  // Cadastro de acordes
  const [modalAberto, setModalAberto] = useState(false);
  const [nomeAcorde, setNomeAcorde] = useState("");
  const [arquivoImagem, setArquivoImagem] = useState(null);
  const [categoriasSelecionadas, setCategoriasSelecionadas] = useState([]);
  const [previewImagem, setPreviewImagem] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erroCadastro, setErroCadastro] = useState("");
  const [sucessoCadastro, setSucessoCadastro] = useState("");

  useEffect(() => {
    carregarBiblioteca()
      .then((dados) => setAcordes(dados.acordes || []))
      .catch((error) => setErro(error.message));
  }, []);

  // Libera a URL da imagem anterior quando a prévia muda
  // ou quando o componente é desmontado.
  useEffect(() => {
    return () => {
      if (previewImagem) {
        URL.revokeObjectURL(previewImagem);
      }
    };
  }, [previewImagem]);

  const acordesFiltrados = acordes.filter((acorde) => {
    const correspondeBusca = acorde.nome
      .toLowerCase()
      .includes(busca.toLowerCase());

    const correspondeFiltro =
      filtroAtivo === "todos" ||
      (acorde.categorias || []).includes(filtroAtivo);

    return correspondeBusca && correspondeFiltro;
  });

  function abrirModal() {
    setNomeAcorde("");
    setArquivoImagem(null);
    setCategoriasSelecionadas([]);
    setPreviewImagem("");
    setErroCadastro("");
    setSucessoCadastro("");
    setModalAberto(true);
  }

  function fecharModal() {
    if (salvando) return;

    setModalAberto(false);
    setNomeAcorde("");
    setArquivoImagem(null);
    setCategoriasSelecionadas([]);
    setPreviewImagem("");
    setErroCadastro("");
    setSucessoCadastro("");
  }

  function selecionarImagem(event) {
    const arquivo = event.target.files?.[0];

    if (!arquivo) return;

    if (!arquivo.type.startsWith("image/")) {
      setErroCadastro("Selecione um arquivo de imagem válido.");
      event.target.value = "";
      return;
    }

    setErroCadastro("");
    setArquivoImagem(arquivo);

    // A prévia é criada diretamente no evento,
    // sem precisar atualizar estado dentro de um efeito.
    setPreviewImagem(URL.createObjectURL(arquivo));
  }

  function alternarCategoria(categoria) {
    setCategoriasSelecionadas((atuais) =>
      atuais.includes(categoria)
        ? atuais.filter((item) => item !== categoria)
        : [...atuais, categoria]
    );
  }

  async function salvarAcorde(event) {
    event.preventDefault();

    setErroCadastro("");
    setSucessoCadastro("");

    if (!nomeAcorde.trim()) {
      setErroCadastro("Informe o nome do acorde.");
      return;
    }

    if (!arquivoImagem) {
      setErroCadastro("Selecione uma imagem para o acorde.");
      return;
    }

    if (categoriasSelecionadas.length === 0) {
      setErroCadastro("Selecione pelo menos uma categoria.");
      return;
    }

    const token = localStorage.getItem(
      "biblioteca-musical.github-token"
    );

    if (!token) {
      setErroCadastro(
        "Token do GitHub não encontrado. Conecte sua conta antes de cadastrar."
      );
      return;
    }

    try {
      setSalvando(true);

      const resultado = await cadastrarAcordeNoGitHub({
        token,
        nome: nomeAcorde.trim(),
        arquivo: arquivoImagem,
        categorias: categoriasSelecionadas
      });

      if (!resultado?.sucesso) {
        throw new Error(
          resultado?.mensagem || "Não foi possível cadastrar o acorde."
        );
      }

      setAcordes((atuais) => {
        const existe = atuais.some(
          (acorde) => acorde.id === resultado.acorde.id
        );

        if (existe) return atuais;

        return [...atuais, resultado.acorde];
      });

      setSucessoCadastro("Acorde cadastrado com sucesso!");

      setNomeAcorde("");
      setArquivoImagem(null);
      setCategoriasSelecionadas([]);
      setPreviewImagem("");

      // Atualiza a galeria com os dados mais recentes do JSON.
      try {
        const dados = await carregarBiblioteca();
        setAcordes(dados.acordes || []);
      } catch {
        // Mantém o acorde já adicionado à lista local.
      }

    } catch (error) {
      setErroCadastro(error.message || "Erro ao cadastrar acorde.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <main className="acordes-page">
      <header className="acordes-header">
        <a href="/biblioteca-musical" className="acordes-brand">
          <Music2 size={25} />
          Biblioteca Musical
        </a>

        <a href="/biblioteca-musical" className="back-link">
          <ArrowLeft size={17} />
          Voltar ao início
        </a>
      </header>

      <section className="acordes-content">
        <span className="eyebrow">ESTUDO MUSICAL</span>

        <div className="acordes-titulo-container">
          <div>
            <h1>Galeria de acordes</h1>

            <p className="acordes-description">
              Explore os acordes da biblioteca por categoria
              ou pesquise pelo nome.
            </p>
          </div>

          <button
            type="button"
            className="btn-cadastrar-acorde"
            onClick={abrirModal}
          >
            <Plus size={19} />
            Cadastrar acorde
          </button>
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
              className={`filtro-btn ${
                filtroAtivo === filtro.id ? "ativo" : ""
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

      {/* Modal de cadastro */}
      {modalAberto && (
        <div
          className="modal-acorde-overlay"
          onClick={fecharModal}
        >
          <div
            className="modal-acorde-container"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-acorde-header">
              <div>
                <h2>Cadastrar acorde</h2>
                <p>
                  Adicione uma imagem e informe as categorias do acorde.
                </p>
              </div>

              <button
                type="button"
                className="modal-acorde-fechar"
                onClick={fecharModal}
                disabled={salvando}
                aria-label="Fechar modal"
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={salvarAcorde}>
              <div className="modal-acorde-campo">
                <label htmlFor="nome-acorde">
                  Nome do acorde
                </label>

                <input
                  id="nome-acorde"
                  type="text"
                  placeholder="Ex.: C, Am, G7..."
                  value={nomeAcorde}
                  onChange={(event) =>
                    setNomeAcorde(event.target.value)
                  }
                  disabled={salvando}
                />
              </div>

              <div className="modal-acorde-campo">
                <label>Imagem do acorde</label>

                <label
                  htmlFor="imagem-acorde"
                  className="modal-acorde-upload"
                >
                  <Upload size={25} />

                  <span>
                    {arquivoImagem
                      ? arquivoImagem.name
                      : "Clique para selecionar uma imagem"}
                  </span>

                  <small>PNG, JPG ou WEBP</small>
                </label>

                <input
                  id="imagem-acorde"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={selecionarImagem}
                  disabled={salvando}
                  hidden
                />

                {previewImagem && (
                  <div className="modal-acorde-preview">
                    <img
                      src={previewImagem}
                      alt="Prévia do acorde"
                    />

                    <button
                      type="button"
                      onClick={() => {
                        setArquivoImagem(null);
                        setPreviewImagem("");

                        const input = document.getElementById(
                          "imagem-acorde"
                        );

                        if (input) input.value = "";
                      }}
                      disabled={salvando}
                    >
                      <X size={15} />
                      Remover imagem
                    </button>
                  </div>
                )}
              </div>

              <div className="modal-acorde-campo">
                <label>Categorias</label>

                <div className="modal-acorde-categorias">
                  {filtros
                    .filter((filtro) => filtro.id !== "todos")
                    .map((filtro) => (
                      <label
                        key={filtro.id}
                        className="modal-acorde-categoria"
                      >
                        <input
                          type="checkbox"
                          checked={categoriasSelecionadas.includes(
                            filtro.id
                          )}
                          onChange={() =>
                            alternarCategoria(filtro.id)
                          }
                          disabled={salvando}
                        />

                        <span>{filtro.nome}</span>
                      </label>
                    ))}
                </div>
              </div>

              {erroCadastro && (
                <p className="modal-acorde-erro">
                  {erroCadastro}
                </p>
              )}

              {sucessoCadastro && (
                <p className="modal-acorde-sucesso">
                  {sucessoCadastro}
                </p>
              )}

              <div className="modal-acorde-acoes">
                <button
                  type="button"
                  className="modal-acorde-cancelar"
                  onClick={fecharModal}
                  disabled={salvando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="modal-acorde-salvar"
                  disabled={salvando}
                >
                  {salvando
                    ? "Salvando..."
                    : "Cadastrar acorde"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
