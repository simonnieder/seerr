import VersionStatus from '@app/components/Layout/VersionStatus';
import useClickOutside from '@app/hooks/useClickOutside';
import { Permission, useUser } from '@app/hooks/useUser';
import defineMessages from '@app/utils/defineMessages';
import { Transition } from '@headlessui/react';
import {
  ClockIcon,
  CogIcon,
  ExclamationTriangleIcon,
  EyeSlashIcon,
  FilmIcon,
  SparklesIcon,
  TvIcon,
  UsersIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Fragment, useEffect, useRef } from 'react';
import { useIntl } from 'react-intl';

export const menuMessages = defineMessages('components.Layout.Sidebar', {
  dashboard: 'Discover',
  letterboxd: 'Letterboxd',
  browse: 'Browse',
  manage: 'Manage',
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
  messagesKey: keyof typeof menuMessages;
  activeRegExp: RegExp;
  as?: string;
  requiredPermission?: Permission | Permission[];
  permissionType?: 'and' | 'or';
  dataTestId?: string;
  section: 'browse' | 'manage';
}

/** Letterboxd's three dots, drawn in the current text colour. */
const LetterboxdGlyph = () => (
  <svg
    viewBox="0 0 24 24"
    className="h-[18px] w-[18px] shrink-0"
    fill="currentColor"
    aria-hidden
  >
    <circle cx="5" cy="12" r="3.25" opacity="0.55" />
    <circle cx="12" cy="12" r="3.25" />
    <circle cx="19" cy="12" r="3.25" opacity="0.55" />
  </svg>
);

const SidebarLinks: SidebarLinkProps[] = [
  {
    href: '/',
    section: 'browse',
    messagesKey: 'dashboard',
    svgIcon: <SparklesIcon className="h-[18px] w-[18px] shrink-0" />,
    activeRegExp: /^\/(discover\/?)?$/,
  },
  {
    href: '/discover/movies',
    section: 'browse',
    messagesKey: 'browsemovies',
    svgIcon: <FilmIcon className="h-[18px] w-[18px] shrink-0" />,
    activeRegExp: /^\/discover\/movies$/,
  },
  {
    href: '/discover/tv',
    section: 'browse',
    messagesKey: 'browsetv',
    svgIcon: <TvIcon className="h-[18px] w-[18px] shrink-0" />,
    activeRegExp: /^\/discover\/tv$/,
  },
  {
    href: '/discover/letterboxd',
    section: 'browse',
    messagesKey: 'letterboxd',
    svgIcon: <LetterboxdGlyph />,
    activeRegExp: /^\/discover\/letterboxd/,
  },
  {
    href: '/requests',
    section: 'manage',
    messagesKey: 'requests',
    svgIcon: <ClockIcon className="h-[18px] w-[18px] shrink-0" />,
    activeRegExp: /^\/requests/,
  },
  {
    href: '/blocklist',
    section: 'manage',
    messagesKey: 'blocklist',
    svgIcon: <EyeSlashIcon className="h-[18px] w-[18px] shrink-0" />,
    activeRegExp: /^\/blocklist/,
    requiredPermission: [
      Permission.MANAGE_BLOCKLIST,
      Permission.VIEW_BLOCKLIST,
    ],
    permissionType: 'or',
  },
  {
    href: '/issues',
    section: 'manage',
    messagesKey: 'issues',
    svgIcon: <ExclamationTriangleIcon className="h-[18px] w-[18px] shrink-0" />,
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
    section: 'manage',
    messagesKey: 'users',
    svgIcon: <UsersIcon className="h-[18px] w-[18px] shrink-0" />,
    activeRegExp: /^\/users/,
    requiredPermission: Permission.MANAGE_USERS,
    dataTestId: 'sidebar-menu-users',
  },
  {
    href: '/settings',
    section: 'manage',
    messagesKey: 'settings',
    svgIcon: <CogIcon className="h-[18px] w-[18px] shrink-0" />,
    activeRegExp: /^\/settings/,
    requiredPermission: Permission.ADMIN,
    dataTestId: 'sidebar-menu-settings',
  },
];

const navItemClass = (active: boolean) =>
  `group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-1 focus-visible:ring-indigo-400 ${
    active
      ? 'bg-white/[0.07] text-gray-50'
      : 'text-gray-400 hover:bg-white/[0.04] hover:text-gray-100'
  }`;

const CountBadge = ({ count }: { count: number }) => (
  <span className="ml-auto rounded bg-indigo-500/15 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-indigo-200">
    {count}
  </span>
);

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
  useClickOutside(navRef, () => setClosed());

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

  const renderNav = (variant: 'mobile' | 'desktop') =>
    (['browse', 'manage'] as const).map((section) => {
      const links = visibleLinks.filter((l) => l.section === section);
      if (!links.length) return null;
      return (
        <div key={section} className="mb-6">
          <div className="mb-1.5 px-3 text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500">
            {intl.formatMessage(menuMessages[section])}
          </div>
          <div className="space-y-0.5">
            {links.map((sidebarLink) => {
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
                  {active && (
                    <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-indigo-400" />
                  )}
                  {sidebarLink.svgIcon}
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
            })}
          </div>
        </div>
      );
    });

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
                className="sidebar relative flex h-full w-64 flex-col"
              >
                <button
                  className="sidebar-close-button absolute right-3 rounded-md p-1.5 text-gray-400 hover:bg-white/5 hover:text-white focus:outline-none"
                  aria-label="Close sidebar"
                  onClick={() => setClosed()}
                >
                  <XMarkIcon className="h-5 w-5" />
                </button>
                <div className="flex flex-1 flex-col overflow-y-auto px-3 pb-6 pt-16">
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
          <div className="flex flex-1 flex-col overflow-y-auto px-3 pb-4 pt-6">
            <nav className="flex-1">{renderNav('desktop')}</nav>
            {hasPermission(Permission.ADMIN) && <VersionStatus />}
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
