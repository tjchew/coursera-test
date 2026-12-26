export type ImageInput = { jpegBase64: string } | { url: string };
export type Match = {
  pageUrl: string;
  title: string;
  site: string;
  kind: 'exact' | 'partial';
  imageUrl: string | null;
};

type WebImage = { url?: string };
type WebDetection = {
  fullMatchingImages?: WebImage[];
  partialMatchingImages?: WebImage[];
  pagesWithMatchingImages?: {
    url?: string;
    pageTitle?: string;
    fullMatchingImages?: WebImage[];
    partialMatchingImages?: WebImage[];
  }[];
};

/** An error whose message is safe and useful to show to the user. */
export class SearchError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function webUrl(value: unknown): URL | null {
  if (typeof value !== 'string') return null;
  const url = URL.parse(value);
  return url && (url.protocol === 'https:' || url.protocol === 'http:') ? url : null;
}

const siteOf = (url: URL) => url.hostname.replace(/^www\./, '');

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
const plainText = (html = '') =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, name) => ENTITIES[name])
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Keeps only pages and files holding copies of the image. Google also returns
 * entities, label guesses and look-alike images, which can identify a person;
 * those are deliberately left behind here.
 */
export function normalise(web: WebDetection): Match[] {
  const matches: Match[] = [];
  const seen = new Set<string>();

  for (const page of web.pagesWithMatchingImages ?? []) {
    const url = webUrl(page.url);
    if (!url) continue;
    const full = page.fullMatchingImages ?? [];
    const partial = page.partialMatchingImages ?? [];
    for (const image of [...full, ...partial]) if (image.url) seen.add(image.url);
    matches.push({
      pageUrl: url.href,
      title: plainText(page.pageTitle) || siteOf(url),
      site: siteOf(url),
      kind: full.length ? 'exact' : 'partial',
      imageUrl: webUrl((full[0] ?? partial[0])?.url)?.href ?? null,
    });
  }

  const addFiles = (images: WebImage[] = [], kind: Match['kind']) => {
    for (const image of images) {
      const url = webUrl(image.url);
      if (!url || seen.has(image.url!)) continue;
      seen.add(image.url!);
      matches.push({ pageUrl: url.href, title: 'Image file', site: siteOf(url), kind, imageUrl: url.href });
    }
  };
  addFiles(web.fullMatchingImages, 'exact');
  addFiles(web.partialMatchingImages, 'partial');

  return matches.sort((a, b) => Number(a.kind === 'partial') - Number(b.kind === 'partial'));
}

export async function searchVision(input: ImageInput, key: string, fetchFn: typeof fetch = fetch): Promise<Match[]> {
  const image = 'url' in input ? { source: { imageUri: input.url } } : { content: input.jpegBase64 };
  let res: Response;
  let body: any;
  try {
    res = await fetchFn('https://vision.googleapis.com/v1/images:annotate', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ requests: [{ image, features: [{ type: 'WEB_DETECTION', maxResults: 100 }] }] }),
      signal: AbortSignal.timeout(30_000),
    });
    body = await res.json();
  } catch (cause) {
    console.error('Google Vision unreachable:', cause);
    throw new SearchError('Google did not answer. Check the connection and try again.', 502);
  }

  if (!res.ok) {
    console.error('Google Vision refused the request:', res.status, body?.error?.message);
    const badKey = body?.error?.details?.some((d: any) => d.reason === 'API_KEY_INVALID');
    if (badKey || res.status === 401 || res.status === 403)
      throw new SearchError('Google rejected the API key. Check that it is valid, and that the Vision API and billing are turned on.', 502);
    if (res.status === 429) throw new SearchError('Google is limiting searches right now. Try again in a minute.', 503);
    throw new SearchError('Google could not run this search. Try again.', 502);
  }

  const result = body?.responses?.[0];
  if (!result || result.error) {
    console.error('Google Vision could not process the image:', result?.error?.message);
    throw new SearchError(
      'url' in input
        ? 'Google could not open that image address. Save the image and upload it instead.'
        : 'Google could not read this image. Try a JPEG or PNG copy.',
      502,
    );
  }
  return normalise(result.webDetection ?? {});
}
