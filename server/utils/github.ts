/**
 * Cliente da API do GitHub para o repositório de depoimentos (NUXT_TESTIMONIALS_REPO), autenticado
 * com NUXT_GITHUB_TOKEN: um token fine-grained com Contents e Pull requests (leitura e escrita) só nele.
 */
export function useTestimonialsRepo() {
  const { githubToken, testimonialsRepo } = useRuntimeConfig();
  if (!githubToken) return null;

  return $fetch.create({
    baseURL: `https://api.github.com/repos/${testimonialsRepo}`,
    headers: {
      'Authorization': `Bearer ${githubToken}`,
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'asilveira.com.br',
    },
    timeout: 5000,
  });
}
