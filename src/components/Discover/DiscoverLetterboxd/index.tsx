import Header from '@app/components/Common/Header';
import ListView from '@app/components/Common/ListView';
import PageTitle from '@app/components/Common/PageTitle';
import useDiscover from '@app/hooks/useDiscover';
import { useUser } from '@app/hooks/useUser';
import { ArrowTopRightOnSquareIcon } from '@heroicons/react/20/solid';
import type { MovieResult } from '@server/models/Search';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

const STORAGE_KEY = 'letterboxd-list';

interface LetterboxdListMeta {
  list?: { title: string; owner: string; url: string };
}

const readStored = (): string => {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
};

const LetterboxdDots = ({ className = '' }: { className?: string }) => (
  <span className={`flex items-center gap-[3px] ${className}`} aria-hidden>
    <span className="h-2 w-2 rounded-full bg-[#ff8000]" />
    <span className="h-2 w-2 rounded-full bg-[#00e054]" />
    <span className="h-2 w-2 rounded-full bg-[#40bcf4]" />
  </span>
);

const DiscoverLetterboxd = () => {
  const router = useRouter();
  const queryList =
    typeof router.query.list === 'string' ? router.query.list : '';
  const [draft, setDraft] = useState(queryList);
  const { user } = useUser();
  const ownUsername = user?.settings?.letterboxdUsername ?? '';

  // Fall back to the last list this browser looked at, then the user's own watchlist.
  useEffect(() => {
    if (!router.isReady || queryList) return;
    const fallback = readStored() || ownUsername;
    if (fallback) {
      router.replace({ query: { list: fallback } }, undefined, {
        shallow: true,
      });
    }
  }, [router, queryList, ownUsername]);

  useEffect(() => {
    setDraft(queryList);
    if (queryList) {
      try {
        window.localStorage.setItem(STORAGE_KEY, queryList);
      } catch {
        // storage may be unavailable; the URL still carries the list
      }
    }
  }, [queryList]);

  const {
    isLoadingInitialData,
    isEmpty,
    isLoadingMore,
    isReachingEnd,
    titles,
    fetchMore,
    error,
    firstResultData,
  } = useDiscover<MovieResult, LetterboxdListMeta>(
    '/api/v1/discover/letterboxd',
    queryList ? { list: queryList } : undefined,
    { hideAvailable: false, initialSize: 1 }
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = draft.trim();
    if (!value) return;
    router.push({ query: { list: value } }, undefined, { shallow: true });
  };

  const meta = firstResultData?.list;

  return (
    <>
      <PageTitle title={meta?.title ?? 'Letterboxd'} />
      <div className="mb-6 mt-1 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <Header
          subtext={
            meta ? (
              <a
                href={meta.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-gray-400 transition-colors hover:text-gray-100"
              >
                letterboxd.com/{meta.owner}
                <ArrowTopRightOnSquareIcon className="h-3.5 w-3.5" />
              </a>
            ) : (
              'Bring in any public watchlist or list. Ratings come straight from Letterboxd.'
            )
          }
        >
          <span className="flex items-center gap-3">
            <LetterboxdDots />
            {meta?.title ?? 'Letterboxd'}
          </span>
        </Header>
        <form onSubmit={submit} className="flex w-full max-w-md gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="username, or a list URL"
            aria-label="Letterboxd username or list URL"
            className="h-8"
            spellCheck={false}
            autoCapitalize="none"
          />
          <button
            type="submit"
            className="h-8 shrink-0 rounded-md bg-gray-100 px-3 text-[13px] font-medium text-gray-950 transition duration-150 ease-out hover:bg-white active:scale-[0.97] disabled:opacity-40"
            disabled={!draft.trim() || draft.trim() === queryList}
          >
            Load
          </button>
        </form>
      </div>
      {!queryList ? (
        <div className="rounded-lg border border-dashed border-white/10 px-6 py-16 text-center text-sm text-gray-500">
          Enter a Letterboxd username to see their watchlist, or paste a list
          link such as{' '}
          <span className="text-gray-300">letterboxd.com/user/list/name</span>.
          {user && !ownUsername && (
            <div className="mt-3">
              <Link
                href="/profile/settings"
                className="text-gray-300 underline decoration-white/20 underline-offset-4 transition-colors hover:text-white"
              >
                Add your username in settings
              </Link>{' '}
              to get your watchlist on the discover page.
            </div>
          )}
        </div>
      ) : error ? (
        <div className="rounded-md border border-red-500/20 bg-red-500/5 px-6 py-10 text-center text-sm text-red-300">
          {(error as { response?: { data?: { message?: string } } })?.response
            ?.data?.message ??
            'Could not load that Letterboxd list. Is it public?'}
        </div>
      ) : (
        <ListView
          items={titles}
          isEmpty={isEmpty}
          isLoading={
            isLoadingInitialData || (isLoadingMore && (titles?.length ?? 0) > 0)
          }
          isReachingEnd={isReachingEnd}
          onScrollBottom={fetchMore}
        />
      )}
    </>
  );
};

export default DiscoverLetterboxd;
