export async function referenceAnswer(question: string, language: string) {
  const subject = question.replace(/^(what (?:is|are)|explain|define|tell me about)\s+/i, '').replace(/[?!.]+$/, '').trim();
  const edition = ['en', 'es', 'fr', 'hi', 'de', 'ja'].includes(language) ? language : 'en';
  const params = new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: subject,
    gsrlimit: '3', prop: 'extracts|info', inprop: 'url', exintro: '1', explaintext: '1', exsentences: '4',
    format: 'json', formatversion: '2', origin: '*' });
  const response = await fetch(`https://${edition}.wikipedia.org/w/api.php?${params}`, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error('Reference search is temporarily unavailable.');
  const result = await response.json();
  const pages: { index: number; title: string; extract?: string; fullurl: string }[] = result.query?.pages ?? [];
  const page = pages.sort((a, b) => a.index - b.index).find(item => item.extract?.trim());
  if (!page) return { content: 'No reference article matched that question. Try a topic name or sign in to use the configured AI tutor.', sources: [] };
  return { content: page.extract!, sources: [{ type: 'guide' as const, title: page.title, subtitle: 'Wikipedia', route: page.fullurl }] };
}
