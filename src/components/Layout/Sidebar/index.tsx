import UserDropdown from '@app/components/Layout/UserDropdown';
import VersionStatus from '@app/components/Layout/VersionStatus';
import useClickOutside from '@app/hooks/useClickOutside';
import { Permission, useUser } from '@app/hooks/useUser';
import defineMessages from '@app/utils/defineMessages';
import { Transition } from '@headlessui/react';
import { ChevronDownIcon, PlusIcon } from '@heroicons/react/20/solid';
import {
  ClockIcon,
  CogIcon,
  ExclamationTriangleIcon,
  EyeSlashIcon,
  FilmIcon,
  MagnifyingGlassIcon,
  SparklesIcon,
  TvIcon,
  UsersIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import {
  ClockIcon as ClockSolid,
  CogIcon as CogSolid,
  ExclamationTriangleIcon as ExclamationTriangleSolid,
  EyeSlashIcon as EyeSlashSolid,
  FilmIcon as FilmSolid,
  SparklesIcon as SparklesSolid,
  TvIcon as TvSolid,
  UsersIcon as UsersSolid,
} from '@heroicons/react/24/solid';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Fragment, useEffect, useRef, useState } from 'react';
import { useIntl } from 'react-intl';

export const menuMessages = defineMessages('components.Layout.Sidebar', {
  dashboard: 'Discover',
  letterboxd: 'Letterboxd',
  library: 'Library',
  admin: 'Admin',
  browsemovies: 'Movies',
  browsetv: 'Series',
  requests: 'Requests',
  blocklist: 'Blocklist',
  issues: 'Issues',
  users: 'Users',
  settings: 'Settings',
});

interface SidebarProps {
  open?: boolean;
  setClosed: () => void;
  pendingRequestsCount: number;
  openIssuesCount: number;
  revalidateIssueCount: () => void;
  revalidateRequestsCount: () => void;
}

interface SidebarLinkProps {
  href: string;
  svgIcon: React.ReactNode;
  svgIconActive?: React.ReactNode;
  messagesKey: keyof typeof menuMessages;
  activeRegExp: RegExp;
  as?: string;
  requiredPermission?: Permission | Permission[];
  permissionType?: 'and' | 'or';
  dataTestId?: string;
  section: 'main' | 'library' | 'admin';
  /** Tint for the icon; secondary items get colour, like favourites */
  tint?: string;
}

/** Letterboxd's three dots, drawn in the current text colour. */
const LetterboxdGlyph = () => (
  <svg
    viewBox="0 0 24 24"
    className="h-5 w-5 shrink-0"
    fill="currentColor"
    aria-hidden
  >
    <circle cx="5" cy="12" r="3.4" fill="#ff8000" />
    <circle cx="12" cy="12" r="3.4" fill="#00e054" />
    <circle cx="19" cy="12" r="3.4" fill="#40bcf4" />
  </svg>
);

const SidebarLinks: SidebarLinkProps[] = [
  {
    href: '/',
    section: 'main',
    messagesKey: 'dashboard',
    svgIcon: <SparklesIcon className="h-5 w-5 shrink-0" />,
    svgIconActive: <SparklesSolid className="h-5 w-5 shrink-0" />,
    activeRegExp: /^\/(discover\/?)?$/,
  },
  {
    href: '/discover/movies',
    section: 'main',
    messagesKey: 'browsemovies',
    svgIcon: <FilmIcon className="h-5 w-5 shrink-0" />,
    svgIconActive: <FilmSolid className="h-5 w-5 shrink-0" />,
    activeRegExp: /^\/discover\/movies$/,
  },
  {
    href: '/discover/tv',
    section: 'main',
    messagesKey: 'browsetv',
    svgIcon: <TvIcon className="h-5 w-5 shrink-0" />,
    svgIconActive: <TvSolid className="h-5 w-5 shrink-0" />,
    activeRegExp: /^\/discover\/tv$/,
  },
  {
    href: '/discover/letterboxd',
    section: 'library',
    messagesKey: 'letterboxd',
    svgIcon: <LetterboxdGlyph />,
    activeRegExp: /^\/discover\/letterboxd/,
  },
  {
    href: '/requests',
    section: 'library',
    tint: 'text-amber-400',
    messagesKey: 'requests',
    svgIcon: <ClockIcon className="h-5 w-5 shrink-0" />,
    svgIconActive: <ClockSolid className="h-5 w-5 shrink-0" />,
    activeRegExp: /^\/requests/,
  },
  {
    href: '/blocklist',
    section: 'library',
    tint: 'text-gray-500',
    messagesKey: 'blocklist',
    svgIcon: <EyeSlashIcon className="h-5 w-5 shrink-0" />,
    svgIconActive: <EyeSlashSolid className="h-5 w-5 shrink-0" />,
    activeRegExp: /^\/blocklist/,
    requiredPermission: [
      Permission.MANAGE_BLOCKLIST,
      Permission.VIEW_BLOCKLIST,
    ],
    permissionType: 'or',
  },
  {
    href: '/issues',
    section: 'library',
    tint: 'text-rose-400',
    messagesKey: 'issues',
    svgIcon: <ExclamationTriangleIcon className="h-5 w-5 shrink-0" />,
    svgIconActive: <ExclamationTriangleSolid className="h-5 w-5 shrink-0" />,
    activeRegExp: /^\/issues/,
    requiredPermission: [
      Permission.MANAGE_ISSUES,
      Permission.CREATE_ISSUES,
      Permission.VIEW_ISSUES,
    ],
    permissionType: 'or',
  },
  {
    href: '/users',
    section: 'admin',
    tint: 'text-sky-400',
    messagesKey: 'users',
    svgIcon: <UsersIcon className="h-5 w-5 shrink-0" />,
    svgIconActive: <UsersSolid className="h-5 w-5 shrink-0" />,
    activeRegExp: /^\/users/,
    requiredPermission: Permission.MANAGE_USERS,
    dataTestId: 'sidebar-menu-users',
  },
  {
    href: '/settings',
    section: 'admin',
    tint: 'text-gray-400',
    messagesKey: 'settings',
    svgIcon: <CogIcon className="h-5 w-5 shrink-0" />,
    svgIconActive: <CogSolid className="h-5 w-5 shrink-0" />,
    activeRegExp: /^\/settings/,
    requiredPermission: Permission.ADMIN,
    dataTestId: 'sidebar-menu-settings',
  },
];

const navItemClass = (active: boolean) =>
  `group relative flex items-center gap-3 rounded-md px-2.5 py-[7px] text-[15px] font-medium transition duration-150 ease-out active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 ${
    active
      ? 'bg-white/[0.07] text-gray-50'
      : 'text-gray-200 hover:bg-white/[0.04] hover:text-gray-50'
  }`;

const CountBadge = ({ count }: { count: number }) => (
  <span className="ml-auto text-xs font-medium tabular-nums text-gray-500">
    {count}
  </span>
);

const COLLAPSE_KEY = 'sidebar-collapsed';

const readCollapsed = (): Record<string, boolean> => {
  try {
    return JSON.parse(window.localStorage.getItem(COLLAPSE_KEY) ?? '{}');
  } catch {
    return {};
  }
};

const focusSearch = () => {
  const input = document.getElementById('search_field');
  input?.focus();
};

const Sidebar = ({
  open,
  setClosed,
  pendingRequestsCount,
  openIssuesCount,
  revalidateIssueCount,
  revalidateRequestsCount,
}: SidebarProps) => {
  const navRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const intl = useIntl();
  const { hasPermission } = useUser();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  useClickOutside(navRef, () => setClosed());

  useEffect(() => setCollapsed(readCollapsed()), []);

  const toggleSection = (section: string) => {
    setCollapsed((prev) => {
      const next = { ...prev, [section]: !prev[section] };
      try {
        window.localStorage.setItem(COLLAPSE_KEY, JSON.stringify(next));
      } catch {
        // preference only; ignore storage failures
      }
      return next;
    });
  };

  useEffect(() => {
    if (openIssuesCount) {
      revalidateIssueCount();
    }

    if (pendingRequestsCount) {
      revalidateRequestsCount();
    }
  }, [
    revalidateIssueCount,
    revalidateRequestsCount,
    pendingRequestsCount,
    openIssuesCount,
  ]);

  const visibleLinks = SidebarLinks.filter((link) =>
    link.requiredPermission
      ? hasPermission(link.requiredPermission, {
          type: link.permissionType ?? 'and',
        })
      : true
  );

  const renderLink = (
    sidebarLink: SidebarLinkProps,
    variant: 'mobile' | 'desktop'
  ) => {
    const active = !!router.pathname.match(sidebarLink.activeRegExp);
    return (
      <Link
        key={`${variant}-${sidebarLink.messagesKey}`}
        href={sidebarLink.href}
        as={sidebarLink.as}
        onClick={variant === 'mobile' ? () => setClosed() : undefined}
        className={navItemClass(active)}
        aria-current={active ? 'page' : undefined}
        data-testid={
          variant === 'mobile'
            ? `${sidebarLink.dataTestId}-mobile`
            : sidebarLink.dataTestId
        }
      >
        <span
          className={`flex shrink-0 transition-colors duration-150 ${
            sidebarLink.tint ??
            (active
              ? 'text-gray-100'
              : 'text-gray-400 group-hover:text-gray-300')
          }`}
        >
          {active && sidebarLink.svgIconActive
            ? sidebarLink.svgIconActive
            : sidebarLink.svgIcon}
        </span>
        {intl.formatMessage(menuMessages[sidebarLink.messagesKey])}
        {sidebarLink.messagesKey === 'requests' &&
          pendingRequestsCount > 0 &&
          hasPermission(Permission.MANAGE_REQUESTS) && (
            <CountBadge count={pendingRequestsCount} />
          )}
        {sidebarLink.messagesKey === 'issues' &&
          openIssuesCount > 0 &&
          hasPermission(Permission.MANAGE_ISSUES) && (
            <CountBadge count={openIssuesCount} />
          )}
      </Link>
    );
  };

  const renderNav = (variant: 'mobile' | 'desktop') =>
    (['main', 'library', 'admin'] as const).map((section) => {
      const links = visibleLinks.filter((l) => l.section === section);
      if (!links.length) return null;
      if (section === 'main') {
        return (
          <div key={section} className="mb-6 space-y-px">
            {links.map((l) => renderLink(l, variant))}
          </div>
        );
      }
      const isCollapsed = !!collapsed[section];
      return (
        <div key={section} className="mb-6">
          <button
            type="button"
            onClick={() => toggleSection(section)}
            className="mb-1 flex items-center gap-1 rounded px-2.5 py-0.5 text-[13px] font-medium text-gray-500 transition-colors hover:text-gray-300 focus:outline-none"
            aria-expanded={!isCollapsed}
          >
            {intl.formatMessage(menuMessages[section])}
            <ChevronDownIcon
              className={`h-3.5 w-3.5 transition-transform duration-150 ${
                isCollapsed ? '-rotate-90' : ''
              }`}
            />
          </button>
          {!isCollapsed && (
            <div className="space-y-px">
              {links.map((l) => renderLink(l, variant))}
            </div>
          )}
        </div>
      );
    });

  const header = (variant: 'mobile' | 'desktop') => (
    <div className="mb-5 flex items-center justify-between gap-2 pl-1.5">
      <UserDropdown variant="sidebar" />
      <div className="flex shrink-0 items-center gap-1">
        {variant === 'desktop' && (
          <button
            type="button"
            onClick={focusSearch}
            aria-label="Search"
            className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition duration-150 ease-out hover:bg-white/[0.06] hover:text-gray-100 active:scale-[0.92]"
          >
            <MagnifyingGlassIcon className="h-[18px] w-[18px]" />
          </button>
        )}
        <Link
          href="/discover/letterboxd"
          onClick={variant === 'mobile' ? () => setClosed() : undefined}
          aria-label="Find something to request"
          title="Find something to request"
          className="flex h-7 w-7 items-center justify-center rounded-md bg-white/[0.07] text-gray-200 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)] transition duration-150 ease-out hover:bg-white/[0.12] hover:text-white active:scale-[0.92]"
        >
          <PlusIcon className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <div className="lg:hidden">
        <Transition as={Fragment} show={open}>
          <div className="fixed inset-0 z-40 flex">
            <Transition.Child
              as="div"
              enter="transition-opacity ease-out duration-200"
              enterFrom="opacity-0"
              enterTo="opacity-100"
              leave="transition-opacity ease-in duration-150"
              leaveFrom="opacity-100"
              leaveTo="opacity-0"
            >
              <div className="fixed inset-0 bg-black/70" />
            </Transition.Child>
            <Transition.Child
              as="div"
              enter="transition-transform ease-out duration-200"
              enterFrom="-translate-x-full"
              enterTo="translate-x-0"
              leave="transition-transform ease-in duration-150"
              leaveFrom="translate-x-0"
              leaveTo="-translate-x-full"
            >
              <div
                ref={navRef}
                className="sidebar relative flex h-full w-72 flex-col"
              >
                <button
                  className="sidebar-close-button absolute -right-12 top-3 rounded-full p-2 text-gray-300 hover:bg-white/10 hover:text-white focus:outline-none"
                  aria-label="Close sidebar"
                  onClick={() => setClosed()}
                >
                  <XMarkIcon className="h-5 w-5" />
                </button>
                <div className="relative z-20 px-3 pt-4">
                  {header('mobile')}
                </div>
                <div className="flex flex-1 flex-col overflow-y-auto px-3 pb-6">
                  <nav className="flex-1">{renderNav('mobile')}</nav>
                  {hasPermission(Permission.ADMIN) && (
                    <VersionStatus onClick={() => setClosed()} />
                  )}
                </div>
              </div>
            </Transition.Child>
          </div>
        </Transition>
      </div>

      <div className="fixed bottom-0 left-0 top-0 z-30 hidden lg:flex lg:flex-shrink-0">
        <div className="sidebar flex w-64 flex-col">
          <div className="relative z-20 px-3 pt-4">{header('desktop')}</div>
          <div className="flex flex-1 flex-col overflow-y-auto px-3 pb-4">
            <nav className="flex-1">{renderNav('desktop')}</nav>
            {hasPermission(Permission.ADMIN) && <VersionStatus />}
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
