import logger from '@server/logger';
import { proxyRequestInterceptor } from '@server/utils/customProxyAgent';
import axios from 'axios';
import fs from 'fs';
import path from 'path';

/**
 * Letterboxd has no public API, so this scrapes its public HTML pages.
 *
 * - `/tmdb/{id}/` redirects to the film page, whose JSON-LD carries the
 *   weighted average rating and whose <body> carries the TMDB id.
 * - Watchlists and lists are paginated poster grids (28 or 100 per page).
 *
 * Everything is cached on disk under the config directory so restarts do not
 * hammer Letterboxd and filtering discover pages stays fast after warm-up.
 */

export interface LetterboxdRating {
  slug: string;
  url: string;
  tmdbId?: number;
  /** Weighted average on a 0.5–5 scale; absent for films with too few ratings */
  rating?: number;
  ratingCount?: number;
  fetchedAt: number;
}

export interface LetterboxdListPage {
  title: string;
  owner: string;
  url: string;
  page: number;
  totalPages: number;
  slugs: string[];
}

const USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const BASE_URL = 'https://letterboxd.com';

const RATING_TTL = 7 * 24 * 60 * 60 * 1000; // ratings move slowly
const MISS_TTL = 2 * 24 * 60 * 60 * 1000; // films unknown to Letterboxd
const LIST_TTL = 30 * 60 * 1000;
const MAX_CONCURRENCY = 10;

const cacheFile = path.join(
  process.env.CONFIG_DIRECTORY ?? path.join(__dirname, '../../../config'),
  'cache',
  'letterboxd.json'
);

interface CacheShape {
  films: Record<string, LetterboxdRating>; // keyed by slug
  tmdb: Record<string, { slug: string | null; fetchedAt: number }>; // tmdbId -> slug
}

class LetterboxdClient {
  private http = axios.create({
    baseURL: BASE_URL,
    timeout: 15000,
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml',
      'Accept-Language': 'en-US,en;q=0.9',
    },
    maxRedirects: 5,
  });
  private cache: CacheShape = { films: {}, tmdb: {} };
  private loaded = false;
  private dirty = false;
  private saveTimer?: NodeJS.Timeout;
  private inflight = new Map<string, Promise<LetterboxdRating | null>>();
  private listCache = new Map<
    string,
    { data: LetterboxdListPage; fetchedAt: number }
  >();
  private active = 0;
  private backoffUntil = 0;
  /** Waiters; foreground requests always jump ahead of background warming */
  private queue: { resolve: () => void; background: boolean }[] = [];

  constructor() {
    this.http.interceptors.request.use(proxyRequestInterceptor);
  }

  private load() {
    if (this.loaded) return;
    this.loaded = true;
    try {
      const raw = fs.readFileSync(cacheFile, 'utf-8');
      const parsed = JSON.parse(raw) as CacheShape;
      this.cache = { films: parsed.films ?? {}, tmdb: parsed.tmdb ?? {} };
    } catch {
      // first run or unreadable cache: start fresh
    }
  }

  private scheduleSave() {
    this.dirty = true;
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = undefined;
      if (!this.dirty) return;
      this.dirty = false;
      try {
        fs.mkdirSync(path.dirname(cacheFile), { recursive: true });
        const tmp = `${cacheFile}.tmp`;
        fs.writeFileSync(tmp, JSON.stringify(this.cache));
        fs.renameSync(tmp, cacheFile);
      } catch (e) {
        logger.warn('Failed to persist Letterboxd cache', {
          label: 'Letterboxd',
          errorMessage: e.message,
        });
      }
    }, 5000);
  }

  private async limit<T>(fn: () => Promise<T>, background = false): Promise<T> {
    if (this.active >= MAX_CONCURRENCY) {
      await new Promise<void>((resolve) => {
        const entry = { resolve, background };
        if (background) {
          this.queue.push(entry);
        } else {
          const firstBg = this.queue.findIndex((q) => q.background);
          if (firstBg === -1) this.queue.push(entry);
          else this.queue.splice(firstBg, 0, entry);
        }
      });
    }
    this.active++;
    try {
      return await fn();
    } finally {
      this.active--;
      this.queue.shift()?.resolve();
    }
  }

  private parseFilmPage(html: string, slug: string): LetterboxdRating {
    const result: LetterboxdRating = {
      slug,
      url: `${BASE_URL}/film/${slug}/`,
      fetchedAt: Date.now(),
    };

    const tmdbMatch = html.match(
      /data-tmdb-type="movie"[^>]*data-tmdb-id="(\d+)"|data-tmdb-id="(\d+)"[^>]*data-tmdb-type="movie"/
    );
    if (tmdbMatch) {
      result.tmdbId = Number(tmdbMatch[1] ?? tmdbMatch[2]);
    }

    const ratingMatch = html.match(/"ratingValue":\s*([\d.]+)/);
    const countMatch = html.match(/"ratingCount":\s*(\d+)/);
    if (ratingMatch) {
      result.rating = Math.round(Number(ratingMatch[1]) * 100) / 100;
    } else {
      const meta = html.match(
        /name="twitter:data2" content="([\d.]+) out of 5"/
      );
      if (meta) result.rating = Number(meta[1]);
    }
    if (countMatch) {
      result.ratingCount = Number(countMatch[1]);
    }

    return result;
  }

  private async fetchFilm(
    urlPath: string,
    background = false
  ): Promise<LetterboxdRating | null> {
    if (background && Date.now() < this.backoffUntil) {
      throw new Error('Letterboxd warming paused after rate limiting');
    }
    const response = await this.limit(
      () =>
        this.http.get<string>(urlPath, {
          responseType: 'text',
          validateStatus: (s) => s === 200 || s === 404 || s === 429,
        }),
      background
    );
    if (response.status === 429) {
      // Be a good citizen: pause background warming for a while.
      this.backoffUntil = Date.now() + 10 * 60 * 1000;
      throw new Error('Letterboxd rate limited');
    }
    if (response.status === 404) return null;

    const finalPath: string =
      response.request?.res?.responseUrl ?? response.request?.path ?? urlPath;
    const slugMatch =
      finalPath.match(/\/film\/([^/]+)\//) ??
      String(response.data).match(
        /<meta property="og:url" content="[^"]*\/film\/([^/]+)\/"/
      );
    if (!slugMatch) return null;

    return this.parseFilmPage(response.data, slugMatch[1]);
  }

  private remember(film: LetterboxdRating) {
    this.cache.films[film.slug] = film;
    if (film.tmdbId) {
      this.cache.tmdb[film.tmdbId] = {
        slug: film.slug,
        fetchedAt: film.fetchedAt,
      };
    }
    this.scheduleSave();
  }

  private dedupe(
    key: string,
    fn: () => Promise<LetterboxdRating | null>
  ): Promise<LetterboxdRating | null> {
    const existing = this.inflight.get(key);
    if (existing) return existing;
    const promise = fn().finally(() => this.inflight.delete(key));
    this.inflight.set(key, promise);
    return promise;
  }

  /** Cached lookup only; never hits the network. */
  public peekByTmdbId(tmdbId: number): LetterboxdRating | null | undefined {
    this.load();
    const entry = this.cache.tmdb[tmdbId];
    if (!entry) return undefined;
    if (!entry.slug) {
      return Date.now() - entry.fetchedAt < MISS_TTL ? null : undefined;
    }
    const film = this.cache.films[entry.slug];
    if (!film || Date.now() - film.fetchedAt > RATING_TTL) return undefined;
    return film;
  }

  public async getByTmdbId(
    tmdbId: number,
    { background = false }: { background?: boolean } = {}
  ): Promise<LetterboxdRating | null> {
    const cached = this.peekByTmdbId(tmdbId);
    if (cached !== undefined) return cached;

    // Foreground and background lookups dedupe separately so a user request
    // never waits behind a queued warming job for the same film.
    const key = `${background ? 'bg' : 'fg'}:tmdb:${tmdbId}`;
    const other = this.inflight.get(
      `${background ? 'fg' : 'bg'}:tmdb:${tmdbId}`
    );
    if (background && other) return other;

    return this.dedupe(key, async () => {
      try {
        const film = await this.fetchFilm(`/tmdb/${tmdbId}/`, background);
        if (!film) {
          this.cache.tmdb[tmdbId] = { slug: null, fetchedAt: Date.now() };
          this.scheduleSave();
          return null;
        }
        film.tmdbId = film.tmdbId ?? tmdbId;
        this.remember(film);
        return film;
      } catch (e) {
        logger.debug('Letterboxd lookup failed', {
          label: 'Letterboxd',
          tmdbId,
          errorMessage: e.message,
        });
        return null;
      }
    });
  }

  public async getBySlug(slug: string): Promise<LetterboxdRating | null> {
    this.load();
    const cached = this.cache.films[slug];
    // TMDB ids never change, so a stale entry is still good for mapping
    if (cached && Date.now() - cached.fetchedAt < RATING_TTL) return cached;

    return this.dedupe(`slug:${slug}`, async () => {
      try {
        const film = await this.fetchFilm(`/film/${encodeURIComponent(slug)}/`);
        if (film) this.remember(film);
        return film ?? cached ?? null;
      } catch (e) {
        logger.debug('Letterboxd film fetch failed', {
          label: 'Letterboxd',
          slug,
          errorMessage: e.message,
        });
        return cached ?? null;
      }
    });
  }

  public async getManyByTmdbId(
    ids: number[]
  ): Promise<Map<number, LetterboxdRating | null>> {
    const entries = await Promise.all(
      ids.map(async (id) => [id, await this.getByTmdbId(id)] as const)
    );
    return new Map(entries);
  }

  /**
   * Like getManyByTmdbId, but never waits longer than `budgetMs`. Lookups
   * still running keep going in the background and land in the cache, so the
   * next request for the same page is complete.
   */
  public async getManyWithin(
    ids: number[],
    budgetMs: number
  ): Promise<Map<number, LetterboxdRating | null | undefined>> {
    const result = new Map<number, LetterboxdRating | null | undefined>();
    const pending: Promise<unknown>[] = [];
    for (const id of ids) {
      const cached = this.peekByTmdbId(id);
      if (cached !== undefined) {
        result.set(id, cached);
        continue;
      }
      result.set(id, undefined);
      pending.push(this.getByTmdbId(id).then((film) => result.set(id, film)));
    }
    if (pending.length) {
      await Promise.race([
        Promise.all(pending),
        new Promise((resolve) => setTimeout(resolve, budgetMs)),
      ]);
    }
    return new Map(result);
  }

  private queued = new Set<number>();
  private queueTimer?: NodeJS.Timeout;

  /**
   * Cached rating if we have one; otherwise queue the id for a background
   * warm-up so the next time this film shows up it has a rating. Never waits.
   */
  public peekOrQueue(tmdbId: number): LetterboxdRating | null | undefined {
    const cached = this.peekByTmdbId(tmdbId);
    if (cached === undefined && this.queued.size < 500) {
      this.queued.add(tmdbId);
      if (!this.queueTimer) {
        this.queueTimer = setTimeout(() => {
          const ids = [...this.queued];
          this.queued.clear();
          this.queueTimer = undefined;
          void this.warm(ids);
        }, 250);
      }
    }
    return cached;
  }

  /** Background-priority warm-up for a batch of TMDB ids. */
  public async warm(ids: number[], parallel = 3): Promise<number> {
    const todo = ids.filter((id) => this.peekByTmdbId(id) === undefined);
    let fetched = 0;
    let index = 0;
    const worker = async () => {
      while (index < todo.length) {
        if (Date.now() < this.backoffUntil) return;
        const id = todo[index++];
        const film = await this.getByTmdbId(id, { background: true });
        if (film !== null) fetched++;
        await new Promise((r) => setTimeout(r, 150));
      }
    };
    await Promise.all(Array.from({ length: parallel }, worker));
    return fetched;
  }

  public cacheSize(): number {
    this.load();
    return Object.keys(this.cache.tmdb).length;
  }

  /**
   * Accepts a username (watchlist), `username/list-slug`, or any
   * letterboxd.com list / watchlist URL.
   */
  public static normaliseListPath(input: string): string | null {
    const trimmed = input.trim().replace(/^@/, '');
    if (!trimmed) return null;

    let pathPart = trimmed;
    const urlMatch = trimmed.match(/letterboxd\.com(\/[^?#]*)/i);
    if (urlMatch) pathPart = urlMatch[1];

    const parts = pathPart
      .split('/')
      .filter(Boolean)
      .filter((p, i, arr) => !(p === 'page' || arr[i - 1] === 'page'));

    if (parts.length === 1 && /^[\w-]+$/.test(parts[0])) {
      return `/${parts[0]}/watchlist/`;
    }
    if (parts.length === 2 && parts[1] === 'watchlist') {
      return `/${parts[0]}/watchlist/`;
    }
    if (parts.length === 2 && /^[\w-]+$/.test(parts[1])) {
      return `/${parts[0]}/list/${parts[1]}/`;
    }
    if (parts.length >= 3 && parts[1] === 'list') {
      return `/${parts[0]}/list/${parts[2]}/`;
    }
    if (parts.length === 2 && parts[1] === 'films') {
      return `/${parts[0]}/films/`;
    }
    return null;
  }

  public async getListPage(
    listPath: string,
    page = 1
  ): Promise<LetterboxdListPage> {
    const key = `${listPath}|${page}`;
    const cached = this.listCache.get(key);
    if (cached && Date.now() - cached.fetchedAt < LIST_TTL) {
      return cached.data;
    }

    const response = await this.limit(() =>
      this.http.get<string>(page > 1 ? `${listPath}page/${page}/` : listPath, {
        responseType: 'text',
      })
    );
    const html = response.data;

    const slugs = Array.from(
      html.matchAll(/data-(?:item|film)-slug="([^"]+)"/g),
      (m) => m[1]
    ).filter((s, i, arr) => arr.indexOf(s) === i);

    const pageNumbers = Array.from(html.matchAll(/\/page\/(\d+)\/"/g), (m) =>
      Number(m[1])
    );
    const totalPages = Math.max(page, ...pageNumbers, 1);

    const owner = listPath.split('/').filter(Boolean)[0];
    const titleMatch =
      html.match(/<meta property="og:title" content="([^"]+)"/) ??
      html.match(/<title>([^<]+)<\/title>/);
    const title = (titleMatch?.[1] ?? listPath)
      .replace(/\s*•\s*Letterboxd\s*$/i, '')
      .replace(/&#039;/g, "'")
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .trim();

    const data: LetterboxdListPage = {
      title,
      owner,
      url: `${BASE_URL}${listPath}`,
      page,
      totalPages,
      slugs,
    };
    this.listCache.set(key, { data, fetchedAt: Date.now() });
    return data;
  }
}

export { LetterboxdClient };

const letterboxd = new LetterboxdClient();
export default letterboxd;
