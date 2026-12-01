
const BASE_URL = import.meta.env.BASE_URL;

export function obterCaminhoArquivo(caminho) {
  if (!caminho) return null;

  return `${BASE_URL}${caminho.replace(/^\/+/, "")}`;
}

export async function carregarBiblioteca() {
  const resposta = await fetch(
    `${BASE_URL}dados/biblioteca.json`
  );

  if (!resposta.ok) {
    throw new Error("Não foi possível carregar a biblioteca.");
  }

  return await resposta.json();
}
