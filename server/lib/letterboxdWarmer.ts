import letterboxd from '@server/api/rating/letterboxd';
import TheMovieDb from '@server/api/themoviedb';
import { MediaType } from '@server/constants/media';
import { getRepository } from '@server/datasource';
import Media from '@server/entity/Media';
import logger from '@server/logger';

/**
 * Keeps Letterboxd ratings cached for the films people are most likely to
 * browse or filter: the library, plus TMDB's popular, most-voted and
 * top-rated lists. With these warm, the Letterboxd rating filter is answered
 * almost entirely from disk instead of scraping on demand.
 */

const STARTUP_DELAY = 45 * 1000;
const INTERVAL = 12 * 60 * 60 * 1000;
const PAGES = {
  popular: 30, // ~600 films
  mostVoted: 40, // ~800 well-known films, i.e. the classics people filter for
  topRated: 20, // ~400 highly rated with enough votes to matter
};

let running = false;

const collectCandidates = async (): Promise<number[]> => {
  const ids = new Set<number>();

  try {
    const media = await getRepository(Media).find({
      select: ['tmdbId'],
      where: { mediaType: MediaType.MOVIE },
    });
    media.forEach((m) => m.tmdbId && ids.add(m.tmdbId));
  } catch (e) {
    logger.debug('Letterboxd warmer could not read library', {
      label: 'Letterboxd',
      errorMessage: e.message,
    });
  }

  const tmdb = new TheMovieDb();
  const fetchPages = async (
    count: number,
    options: Parameters<TheMovieDb['getDiscoverMovies']>[0]
  ) => {
    for (let page = 1; page <= count; page++) {
      try {
        const data = await tmdb.getDiscoverMovies({ ...options, page });
        data.results.forEach((r) => ids.add(r.id));
        if (page >= data.total_pages) break;
      } catch {
        break;
      }
    }
  };

  await fetchPages(PAGES.popular, { sortBy: 'popularity.desc' });
  await fetchPages(PAGES.mostVoted, { sortBy: 'vote_count.desc' });
  await fetchPages(PAGES.topRated, {
    sortBy: 'vote_average.desc',
    voteCountGte: '1000',
  });

  return Array.from(ids);
};

export const runLetterboxdWarmer = async (): Promise<void> => {
  if (running) return;
  running = true;
  const started = Date.now();
  try {
    const ids = await collectCandidates();
    const fetched = await letterboxd.warm(ids);
    logger.info('Letterboxd ratings warmed', {
      label: 'Letterboxd',
      candidates: ids.length,
      fetched,
      cached: letterboxd.cacheSize(),
      seconds: Math.round((Date.now() - started) / 1000),
    });
  } catch (e) {
    logger.warn('Letterboxd warmer failed', {
      label: 'Letterboxd',
      errorMessage: e.message,
    });
  } finally {
    running = false;
  }
};

export const startLetterboxdWarmer = (): void => {
  setTimeout(() => void runLetterboxdWarmer(), STARTUP_DELAY);
  setInterval(() => void runLetterboxdWarmer(), INTERVAL);
};
