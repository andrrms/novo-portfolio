import { testimonial, type Testimonial } from '#shared/testimonial';

interface RepoFile {
  name: string;
  type: string;
}

/**
 * Depoimentos aprovados: um JSON por arquivo na raiz do repositório de depoimentos, onde entram pelo
 * merge do PR. Lidos aqui, em tempo de execução, o merge publica sem deploy, assim que o cache vence.
 * Se o GitHub falhar, o cache segue entregando a lista anterior (swr); sem token, a lista é vazia.
 */
export default defineCachedEventHandler(async () => {
  const repo = useTestimonialsRepo();
  if (!repo) return [];

  const files = await repo<RepoFile[]>('/contents/');
  const contents = await Promise.all(files
    .filter(file => file.type === 'file' && file.name.endsWith('.json'))
    .map(file => repo<string>(`/contents/${file.name}`, {
      headers: { Accept: 'application/vnd.github.raw+json' },
      responseType: 'text',
    })));

  return contents
    .flatMap((content): Testimonial[] => {
      try {
        const parsed = testimonial.safeParse(JSON.parse(content));
        return parsed.success ? [parsed.data] : [];
      } catch {
        return [];
      }
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}, { maxAge: 60 * 10 });
