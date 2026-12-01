
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIRETORIO_RAIZ = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

const PASTA_PUBLIC = path.join(DIRETORIO_RAIZ, "public");
const PASTA_PARTITURAS = path.join(PASTA_PUBLIC, "partituras");
const ARQUIVO_JSON = path.join(
  PASTA_PUBLIC,
  "dados",
  "biblioteca.json"
);

// Procura PDFs recursivamente, incluindo subpastas.
async function buscarPDFs(diretorio) {
  const arquivos = [];
  const entradas = await fs.readdir(diretorio, {
    withFileTypes: true
  });

  for (const entrada of entradas) {
    const caminhoCompleto = path.join(diretorio, entrada.name);

    if (entrada.isDirectory()) {
      const encontrados = await buscarPDFs(caminhoCompleto);
      arquivos.push(...encontrados);
    } else if (
      entrada.isFile() &&
      path.extname(entrada.name).toLowerCase() === ".pdf"
    ) {
      arquivos.push(caminhoCompleto);
    }
  }

  return arquivos;
}

// Converte o caminho para o formato utilizado no JSON.
function obterCaminhoRelativo(caminho) {
  const relativo = path.relative(PASTA_PUBLIC, caminho);

  return relativo.split(path.sep).join("/");
}

// Evita cadastrar o mesmo arquivo duas vezes.
function normalizarCaminho(caminho) {
  return String(caminho || "")
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .toLowerCase();
}

// Utiliza o nome do PDF como nome inicial da música.
function obterNomeMusica(arquivo) {
  return path
    .basename(arquivo, path.extname(arquivo))
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function catalogarPartituras() {
  try {
    // Lê o catálogo atual.
    const conteudo = await fs.readFile(ARQUIVO_JSON, "utf8");
    const biblioteca = JSON.parse(conteudo);

    if (!Array.isArray(biblioteca.musicas)) {
      throw new Error(
        "O campo 'musicas' não existe ou não é uma lista."
      );
    }

    // Busca todos os PDFs.
    const arquivosPDF = await buscarPDFs(PASTA_PARTITURAS);

    const caminhosExistentes = new Set(
      biblioteca.musicas.map((musica) =>
        normalizarCaminho(musica.partitura)
      )
    );

    // Descobre o maior ID já utilizado.
    let proximoId =
      biblioteca.musicas.reduce((maior, musica) => {
        const id = Number(musica.id);

        return Number.isFinite(id)
          ? Math.max(maior, id)
          : maior;
      }, 0) + 1;

    let cadastradas = 0;

    for (const arquivo of arquivosPDF) {
      const caminho = obterCaminhoRelativo(arquivo);
      const chave = normalizarCaminho(caminho);

      // Ignora arquivos que já estão no catálogo.
      if (caminhosExistentes.has(chave)) {
        continue;
      }

      const musica = {
        id: proximoId++,
        nome: obterNomeMusica(arquivo),
        partitura: caminho,
        audio: null,
        acordes: []
      };

      biblioteca.musicas.push(musica);
      caminhosExistentes.add(chave);

      cadastradas++;

      console.log(`Cadastrada: ${musica.nome}`);
    }

    // Salva o catálogo atualizado.
    await fs.writeFile(
      ARQUIVO_JSON,
      JSON.stringify(biblioteca, null, 2) + "\n",
      "utf8"
    );

    console.log("\nCatalogamento concluído!");
    console.log(`PDFs encontrados: ${arquivosPDF.length}`);
    console.log(`Novas músicas cadastradas: ${cadastradas}`);
    console.log(
      `Total de músicas no catálogo: ${biblioteca.musicas.length}`
    );

  } catch (erro) {
    console.error("Erro ao catalogar partituras:", erro.message);
    process.exitCode = 1;
  }
}

catalogarPartituras();
