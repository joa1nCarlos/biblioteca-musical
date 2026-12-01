
import { useState } from "react";

function GitHubConnection({ conectado, onConnect }) {
  const [tokenDigitado, setTokenDigitado] = useState("");

  function conectar() {
    const token = tokenDigitado.trim();

    if (!token) {
      return;
    }

    onConnect(token);
    setTokenDigitado("");
  }

  function desconectar() {
    onConnect("");
    setTokenDigitado("");
  }

  return (
    <section className="github-connection">
      <div className="github-connection-header">
        <div>
          <h3>Conexão com GitHub</h3>
          <p>
            Autorize esta sessão a cadastrar arquivos no seu repositório.
          </p>
        </div>

        <span className={conectado ? "status-conectado" : "status-desconectado"}>
          {conectado ? "Conectado nesta sessão" : "Não conectado"}
        </span>
      </div>

      {!conectado ? (
        <>
          <label htmlFor="github-token">
            Personal Access Token
          </label>

          <input
            id="github-token"
            type="password"
            value={tokenDigitado}
            onChange={(evento) => setTokenDigitado(evento.target.value)}
            placeholder="Cole seu token do GitHub"
            autoComplete="off"
            spellCheck="false"
          />

          <button
            type="button"
            className="botao-github"
            onClick={conectar}
            disabled={!tokenDigitado.trim()}
          >
            Conectar nesta sessão
          </button>

            <small>
            Seu token fica salvo neste navegador e será recuperado
            automaticamente nas próximas visitas. Utilize apenas em
            dispositivos pessoais.
            </small>
        </>
      ) : (
        <div className="github-conectado">
            <p>
            <strong>Autorização salva neste navegador.</strong>
            </p>

            <p>
            Você pode cadastrar músicas sem informar o token novamente.
            </p>

          <button
            type="button"
            className="botao-desconectar"
            onClick={desconectar}
          >
            Desconectar
          </button>
        </div>
      )}
    </section>
  );
}

export default GitHubConnection;
