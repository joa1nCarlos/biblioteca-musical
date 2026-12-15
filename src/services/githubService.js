
const OWNER = "joa1nCarlos";
const REPOSITORY = "biblioteca-musical";
const BRANCH = "main";

const API_URL = "https://api.github.com";

const HEADERS = {
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28"
};

// Monta os cabeçalhos de autenticação.
function obterHeaders(token) {
  if (!token) {
    throw new Error("Informe seu token do GitHub.");
  }

  return {
    ...HEADERS,
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };
}

// Executa uma requisição à API do GitHub.
async function requisicaoGitHub(token, endpoint, options = {}) {
  const resposta = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      ...obterHeaders(token),
      ...(options.headers || {})
    }
  });

  const dados = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    const erro = new Error(
      dados.message || `Erro na API do GitHub: ${resposta.status}`
    );

    erro.status = resposta.status;

    if (resposta.status === 401) {
      erro.message = "Token inválido ou expirado.";
    } else if (resposta.status === 403) {
      erro.message =
        "Acesso negado. Confira a permissão Contents: Read and write do token.";
    } else if (resposta.status === 404) {
      erro.message =
        "Repositório ou arquivo não encontrado. Confira o nome e as permissões do token.";
    }

    throw erro;
  }

  return dados;
}

// Codifica um caminho para a URL da API.
function codificarCaminho(caminho) {
  return caminho
    .split("/")
    .map((parte) => encodeURIComponent(parte))
    .join("/");
}

// Consulta um arquivo no repositório.
async function obterArquivoGitHub(token, caminho, ref = BRANCH) {
  const endpoint =
    `/repos/${OWNER}/${REPOSITORY}/contents/` +
    `${codificarCaminho(caminho)}?ref=${encodeURIComponent(ref)}`;

  try {
    return await requisicaoGitHub(token, endpoint);
  } catch (erro) {
    if (erro.status === 404) {
      return null;
    }

    throw erro;
  }
}

// Converte Base64 em texto UTF-8.
function decodificarBase64(conteudo) {
  const binario = atob(conteudo.replace(/\s/g, ""));

  const bytes = Uint8Array.from(
    binario,
    (caractere) => caractere.charCodeAt(0)
  );

  return new TextDecoder().decode(bytes);
}

// Converte texto para Base64 UTF-8.
function textoParaBase64(texto) {
  const bytes = new TextEncoder().encode(texto);

  let binario = "";

  for (let i = 0; i < bytes.length; i += 32768) {
    const trecho = bytes.subarray(i, i + 32768);
    binario += String.fromCharCode(...trecho);
  }

  return btoa(binario);
}

// Converte o PDF selecionado para Base64.
async function arquivoParaBase64(arquivo) {
  const bytes = new Uint8Array(await arquivo.arrayBuffer());

  let binario = "";

  for (let i = 0; i < bytes.length; i += 32768) {
    const trecho = bytes.subarray(i, i + 32768);
    binario += String.fromCharCode(...trecho);
  }

  return btoa(binario);
}

// Salva um arquivo no GitHub.
async function criarArquivoGitHub(
  token,
  caminho,
  conteudoBase64,
  mensagem,
  sha = null
) {
  const endpoint =
    `/repos/${OWNER}/${REPOSITORY}/contents/` +
    codificarCaminho(caminho);

  const corpo = {
    message: mensagem,
    content: conteudoBase64,
    branch: BRANCH
  };

  // SHA é necessário quando o arquivo já existe e será atualizado.
  if (sha) {
    corpo.sha = sha;
  }

  return await requisicaoGitHub(token, endpoint, {
    method: "PUT",
    body: JSON.stringify(corpo)
  });
}

// Remove um arquivo enviado caso a atualização do JSON falhe.
async function removerArquivoGitHub(token, caminho, sha) {
  const endpoint =
    `/repos/${OWNER}/${REPOSITORY}/contents/` +
    codificarCaminho(caminho);

  return await requisicaoGitHub(token, endpoint, {
    method: "DELETE",
    body: JSON.stringify({
      message: "Reverte envio incompleto de partitura",
      sha,
      branch: BRANCH
    })
  });
}

// Cadastra a música, envia o PDF e atualiza o JSON.
export async function cadastrarMusicaNoGitHub({
  token,
  nome,
  arquivo,
  acordesSelecionados
}) {
  if (!nome?.trim()) {
    throw new Error("Informe o nome da música.");
  }

  if (!arquivo) {
    throw new Error("Selecione uma partitura PDF.");
  }

  if (!arquivo.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("O arquivo selecionado precisa ser um PDF.");
  }

  // Limite inicial para evitar arquivos muito grandes no navegador.
  const limiteArquivo = 20 * 1024 * 1024;

  if (arquivo.size > limiteArquivo) {
    throw new Error("A partitura deve ter no máximo 20 MB.");
  }

    // Utiliza o nome original do arquivo selecionado no formulário.
    const nomeArquivo = arquivo.name.trim();

    if (!nomeArquivo || /[/\\]/.test(nomeArquivo)) {
    throw new Error("Nome de arquivo PDF inválido.");
    }

    const caminhoPDF = `public/partituras/${nomeArquivo}`;
    const caminhoJSON = "public/dados/biblioteca.json";

  // Busca a versão atual do catálogo diretamente no GitHub.
  const arquivoJSON = await obterArquivoGitHub(token, caminhoJSON);

  if (!arquivoJSON) {
    throw new Error("O arquivo public/dados/biblioteca.json não foi encontrado.");
  }

  const biblioteca = JSON.parse(
    decodificarBase64(arquivoJSON.content)
  );

  if (!Array.isArray(biblioteca.musicas)) {
    throw new Error("O catálogo não possui uma lista válida de músicas.");
  }

  if (!Array.isArray(biblioteca.acordes)) {
    throw new Error("O catálogo não possui uma lista válida de acordes.");
  }

  // Verifica se os acordes selecionados realmente existem.
  const idsDisponiveis = new Set(
    biblioteca.acordes.map((acorde) => String(acorde.id))
  );

  const idsSelecionados = acordesSelecionados.map(String);

  const acordesInvalidos = idsSelecionados.filter(
    (id) => !idsDisponiveis.has(id)
  );

  if (acordesInvalidos.length > 0) {
    throw new Error("Um ou mais acordes selecionados não existem no catálogo.");
  }

  // Evita duplicar uma partitura já cadastrada.
  const caminhoRelativo = `partituras/${nomeArquivo}`;

  const jaCadastrada = biblioteca.musicas.some(
    (musica) =>
      musica.partitura?.replace(/^\/+/, "").toLowerCase() ===
      caminhoRelativo.toLowerCase()
  );

  if (jaCadastrada) {
    throw new Error("Já existe uma música cadastrada com esse nome de arquivo.");
  }

  // Verifica também se o PDF já existe no repositório.
  const pdfExistente = await obterArquivoGitHub(token, caminhoPDF);

  if (pdfExistente) {
    throw new Error("Já existe um PDF com esse nome na pasta de partituras.");
  }

  // Gera o próximo ID.
  const maiorId = biblioteca.musicas.reduce((maior, musica) => {
    const id = Number(musica.id);

    return Number.isFinite(id) ? Math.max(maior, id) : maior;
  }, 0);

  const novaMusica = {
    id: maiorId + 1,
    nome: nome.trim(),
    partitura: caminhoRelativo,
    audio: null,
    acordes: idsSelecionados.map(Number)
  };

  biblioteca.musicas.push(novaMusica);

  // Primeiro envia o PDF.
  const conteudoPDF = await arquivoParaBase64(arquivo);

  const resultadoPDF = await criarArquivoGitHub(
    token,
    caminhoPDF,
    conteudoPDF,
    `Adiciona partitura: ${nome.trim()}`
  );

  try {
    // Depois atualiza o catálogo.
    const novoJSON = textoParaBase64(
      JSON.stringify(biblioteca, null, 2) + "\n"
    );

    await criarArquivoGitHub(
      token,
      caminhoJSON,
      novoJSON,
      `Cadastra música: ${nome.trim()}`,
      arquivoJSON.sha
    );
  } catch (erro) {
    // Tenta remover o PDF caso o JSON não tenha sido atualizado.
    try {
      if (resultadoPDF.content?.sha) {
        await removerArquivoGitHub(
          token,
          caminhoPDF,
          resultadoPDF.content.sha
        );
      }
    } catch (erroReversao) {
      throw new Error(
        `O PDF foi enviado, mas o catálogo não foi atualizado. ` +
        `A reversão automática também falhou. Confira public/partituras/${nomeArquivo} no GitHub.`,
        { cause: erroReversao }
      );
    }

    throw erro;
  }

  return {
    sucesso: true,
    musica: novaMusica
  };

  
}

export async function cadastrarAudioNoGitHub({
  token,
  musicaId,
  arquivo
}) {
  if (!token) {
    throw new Error("Token do GitHub não encontrado.");
  }

  if (!arquivo) {
    throw new Error("Selecione um arquivo de áudio.");
  }

  const extensoesPermitidas = [
    ".mp3",
    ".wav",
    ".m4a",
    ".ogg",
    ".flac",
    ".aac",
    ".opus"
  ];

  const nomeOriginal = arquivo.name.trim();
  const extensao = nomeOriginal
    .slice(nomeOriginal.lastIndexOf("."))
    .toLowerCase();

  if (!extensoesPermitidas.includes(extensao)) {
    throw new Error("Formato de áudio não permitido.");
  }

  const limiteArquivo = 20 * 1024 * 1024;

  if (arquivo.size > limiteArquivo) {
    throw new Error("O áudio deve ter no máximo 20 MB.");
  }

  // Evita caracteres inválidos no caminho do repositório.
  const nomeSeguro = nomeOriginal
    .split("")
    .map((caractere) =>
      /[<>:"/\\|?*]/.test(caractere) || caractere.charCodeAt(0) <= 31
        ? "_"
        : caractere
    )
    .join("")
    .trim();

  const nomeArquivo = `${musicaId}-${nomeSeguro}`;

  const caminhoRelativo = `audios/${nomeArquivo}`;
  const caminhoGitHub = `public/${caminhoRelativo}`;
  const caminhoJSON = "public/dados/biblioteca.json";

  // Busca o catálogo atual.
  const arquivoJSON = await obterArquivoGitHub(
    token,
    caminhoJSON
  );

  if (!arquivoJSON?.content) {
    throw new Error("Não foi possível localizar biblioteca.json.");
  }

  const biblioteca = JSON.parse(
    decodificarBase64(arquivoJSON.content)
  );

  if (!Array.isArray(biblioteca.musicas)) {
    throw new Error("Lista de músicas inválida.");
  }

  // Localiza a música que receberá o áudio.
  const musica = biblioteca.musicas.find(
    (item) => Number(item.id) === Number(musicaId)
  );

  if (!musica) {
    throw new Error("Música não encontrada no catálogo.");
  }

  // Verifica se já existe um arquivo com esse caminho.
  const audioExistente = await obterArquivoGitHub(
    token,
    caminhoGitHub
  );

  const audioAtual = String(musica.audio || "")
    .replace(/^\/+/, "")
    .replace(/^public\//, "");

  // Não permite sobrescrever o arquivo de outra música.
  if (
    audioExistente &&
    audioAtual !== caminhoRelativo
  ) {
    throw new Error(
      "Já existe um arquivo com esse nome no repositório. " +
      "Renomeie o áudio antes de enviar."
    );
  }

  // Converte o arquivo para Base64.
  const conteudoAudio = await arquivoParaBase64(arquivo);

  // Envia o áudio ao GitHub.
  const resultadoAudio = await criarArquivoGitHub(
    token,
    caminhoGitHub,
    conteudoAudio,
    `Adiciona áudio à música: ${musica.nome}`,
    audioExistente?.sha || null
  );

  // Atualiza a associação no JSON.
  const audioAnterior = musica.audio;

  musica.audio = caminhoRelativo;

  try {
    const novoJSON = textoParaBase64(
      JSON.stringify(biblioteca, null, 2) + "\n"
    );

    await criarArquivoGitHub(
      token,
      caminhoJSON,
      novoJSON,
      `Associa áudio à música: ${musica.nome}`,
      arquivoJSON.sha
    );
  } catch (erro) {
    // Se foi um arquivo novo, tenta removê-lo.
    if (!audioExistente && resultadoAudio.content?.sha) {
      try {
        await removerArquivoGitHub(
          token,
          caminhoGitHub,
          resultadoAudio.content.sha
        );
      } catch (erroReversao) {
        throw new Error(
          "O áudio foi enviado, mas não foi possível atualizar " +
          "o JSON nem reverter o envio. Confira o repositório.",
          { cause: erroReversao }
        );
      }
    }

    musica.audio = audioAnterior;
    throw erro;
  }

  return {
    sucesso: true,
    musicaId: musica.id,
    audio: caminhoRelativo
  };
}

export async function atualizarAcordesDaMusicaNoGitHub({
  token,
  musicaId,
  acordesSelecionados
}) {
  if (!token) {
    throw new Error("Token do GitHub não encontrado.");
  }

  if (!Array.isArray(acordesSelecionados)) {
    throw new Error("A lista de acordes selecionados é inválida.");
  }

  const caminhoJSON = "public/dados/biblioteca.json";

  // Busca a versão mais recente do catálogo no GitHub.
  const arquivoJSON = await obterArquivoGitHub(
    token,
    caminhoJSON
  );

  if (!arquivoJSON?.content) {
    throw new Error("Não foi possível localizar biblioteca.json.");
  }

  const biblioteca = JSON.parse(
    decodificarBase64(arquivoJSON.content)
  );

  if (
    !Array.isArray(biblioteca.musicas) ||
    !Array.isArray(biblioteca.acordes)
  ) {
    throw new Error("Estrutura do catálogo inválida.");
  }

  // Localiza a música que será atualizada.
  const musica = biblioteca.musicas.find(
    (item) => Number(item.id) === Number(musicaId)
  );

  if (!musica) {
    throw new Error("Música não encontrada no catálogo.");
  }

  // Remove IDs duplicados e normaliza os valores.
  const idsSelecionados = [
    ...new Set(acordesSelecionados.map(Number))
  ];

  // Confere se todos os acordes existem.
  const idsDisponiveis = new Set(
    biblioteca.acordes.map((acorde) => Number(acorde.id))
  );

  const acordesInvalidos = idsSelecionados.filter(
    (id) => !idsDisponiveis.has(id)
  );

  if (acordesInvalidos.length > 0) {
    throw new Error(
      "Um ou mais acordes selecionados não existem no catálogo."
    );
  }

  // Altera somente os acordes associados à música.
  musica.acordes = idsSelecionados;

  const novoJSON = textoParaBase64(
    JSON.stringify(biblioteca, null, 2) + "\n"
  );

  await criarArquivoGitHub(
    token,
    caminhoJSON,
    novoJSON,
    `Atualiza acordes associados à música: ${musica.nome}`,
    arquivoJSON.sha
  );

  return {
    sucesso: true,
    musicaId: musica.id,
    acordes: idsSelecionados
  };
}

function normalizarNomeArquivo(nome) {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/#/g, " sustenido ")
    .replace(/♭/g, " bemol ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Cadastra um acorde com imagem e JSON em um único commit.
export async function cadastrarAcordeNoGitHub({
  token,
  nome,
  arquivo,
  categorias = []
}) {
  if (!token) {
    throw new Error("Token do GitHub não encontrado.");
  }

  if (!nome?.trim()) {
    throw new Error("Informe o nome do acorde.");
  }

  if (!arquivo) {
    throw new Error("Selecione a imagem do acorde.");
  }

  const extensoesPermitidas = [
    ".png",
    ".jpg",
    ".jpeg",
    ".webp"
  ];

  const nomeOriginal = arquivo.name.trim();

  const extensao = nomeOriginal
    .slice(nomeOriginal.lastIndexOf("."))
    .toLowerCase();

  if (!extensoesPermitidas.includes(extensao)) {
    throw new Error(
      "Formato inválido. Utilize PNG, JPG, JPEG ou WEBP."
    );
  }

  if (arquivo.size > 20 * 1024 * 1024) {
    throw new Error("A imagem deve ter no máximo 20 MB.");
  }

  const categoriasPermitidas = [
    "maior",
    "menor",
    "sustenido",
    "bemol",
    "diminuto",
    "aumentado"
  ];

  const categoriasSelecionadas = [
    ...new Set(categorias)
  ];

  const categoriasInvalidas = categoriasSelecionadas.filter(
    (categoria) => !categoriasPermitidas.includes(categoria)
  );

  if (categoriasInvalidas.length > 0) {
    throw new Error("Uma ou mais categorias são inválidas.");
  }

  const nomeAcorde = nome.trim().replace(/\s+/g, " ");
  const nomeNormalizado = nomeAcorde.toLocaleLowerCase("pt-BR");

  const nomeSeguro = normalizarNomeArquivo(nomeAcorde);

  if (!nomeSeguro) {
    throw new Error("Não foi possível gerar o nome do arquivo.");
  }

  const nomeArquivo = `${nomeSeguro}${extensao}`;

  const caminhoImagem = `public/acordes/${nomeArquivo}`;
  const caminhoRelativo = `acordes/${nomeArquivo}`;
  const caminhoJSON = "public/dados/biblioteca.json";

  // Converte a imagem para Base64.
  const conteudoImagem = await arquivoParaBase64(arquivo);

  // Tenta novamente caso outra operação atualize a branch
  // enquanto este cadastro estiver sendo realizado.
  const maxTentativas = 3;

  for (let tentativa = 1; tentativa <= maxTentativas; tentativa++) {
    // Obtém a referência atual da branch.
    const referencia = await requisicaoGitHub(
      token,
      `/repos/${OWNER}/${REPOSITORY}/git/ref/heads/${BRANCH}`
    );

    const commitPaiSha = referencia.object.sha;

    // Lê o catálogo exatamente na versão obtida.
    const arquivoJSON = await obterArquivoGitHub(
      token,
      caminhoJSON,
      commitPaiSha
    );

    if (!arquivoJSON?.content) {
      throw new Error("Não foi possível localizar biblioteca.json.");
    }

    const biblioteca = JSON.parse(
      decodificarBase64(arquivoJSON.content)
    );

    if (!Array.isArray(biblioteca.acordes)) {
      throw new Error("A lista de acordes do catálogo é inválida.");
    }

    // Evita cadastrar acordes com o mesmo nome.
    const jaExiste = biblioteca.acordes.some(
      (acorde) =>
        String(acorde.nome || "")
          .trim()
          .toLocaleLowerCase("pt-BR") === nomeNormalizado
    );

    if (jaExiste) {
      throw new Error("Já existe um acorde cadastrado com esse nome.");
    }

    // Evita sobrescrever uma imagem existente.
    const imagemExistente = await obterArquivoGitHub(
      token,
      caminhoImagem,
      commitPaiSha
    );

    if (imagemExistente) {
      throw new Error(
        "Já existe uma imagem com esse nome na pasta de acordes."
      );
    }

    // Calcula o próximo ID.
    const maiorId = biblioteca.acordes.reduce(
      (maior, acorde) => {
        const id = Number(acorde.id);

        return Number.isFinite(id)
          ? Math.max(maior, id)
          : maior;
      },
      0
    );

    const novoAcorde = {
      id: maiorId + 1,
      nome: nomeAcorde,
      imagem: caminhoRelativo,
      categorias: categoriasSelecionadas
    };

    biblioteca.acordes.push(novoAcorde);

    const conteudoJSON = textoParaBase64(
      JSON.stringify(biblioteca, null, 2) + "\n"
    );

    // Obtém a árvore do commit atual.
    const commitPai = await requisicaoGitHub(
      token,
      `/repos/${OWNER}/${REPOSITORY}/git/commits/${commitPaiSha}`
    );

    // Cria os blobs da imagem e do JSON.
    const [blobImagem, blobJSON] = await Promise.all([
      requisicaoGitHub(
        token,
        `/repos/${OWNER}/${REPOSITORY}/git/blobs`,
        {
          method: "POST",
          body: JSON.stringify({
            content: conteudoImagem,
            encoding: "base64"
          })
        }
      ),

      requisicaoGitHub(
        token,
        `/repos/${OWNER}/${REPOSITORY}/git/blobs`,
        {
          method: "POST",
          body: JSON.stringify({
            content: conteudoJSON,
            encoding: "base64"
          })
        }
      )
    ]);

    // Monta uma nova árvore com os DOIS arquivos.
    const novaArvore = await requisicaoGitHub(
      token,
      `/repos/${OWNER}/${REPOSITORY}/git/trees`,
      {
        method: "POST",
        body: JSON.stringify({
          base_tree: commitPai.tree.sha,
          tree: [
            {
              path: caminhoImagem,
              mode: "100644",
              type: "blob",
              sha: blobImagem.sha
            },
            {
              path: caminhoJSON,
              mode: "100644",
              type: "blob",
              sha: blobJSON.sha
            }
          ]
        })
      }
    );

    // Cria um único commit.
    const novoCommit = await requisicaoGitHub(
      token,
      `/repos/${OWNER}/${REPOSITORY}/git/commits`,
      {
        method: "POST",
        body: JSON.stringify({
          message: `Cadastra acorde: ${nomeAcorde}`,
          tree: novaArvore.sha,
          parents: [commitPaiSha]
        })
      }
    );

    try {
      // Atualiza a branch somente se ainda estiver na versão esperada.
      await requisicaoGitHub(
        token,
        `/repos/${OWNER}/${REPOSITORY}/git/refs/heads/${BRANCH}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            sha: novoCommit.sha,
            force: false
          })
        }
      );

      return {
        sucesso: true,
        acorde: novoAcorde,
        imagem: caminhoRelativo,
        commit: novoCommit.sha
      };

    } catch (erro) {
      // Se outra operação atualizou a branch,
      // tenta novamente usando a versão mais recente.
      if (
        erro.status === 422 &&
        tentativa < maxTentativas
      ) {
        continue;
      }

      if (erro.status === 422) {
        throw new Error(
          "O repositório recebeu outras alterações durante o cadastro. " +
            "Tente cadastrar o acorde novamente.",
          { cause: erro }
        );
      }

      throw erro;
    }
  }

  throw new Error("Não foi possível concluir o cadastro do acorde.");
}
