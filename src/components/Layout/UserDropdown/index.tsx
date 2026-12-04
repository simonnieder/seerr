import CachedImage from '@app/components/Common/CachedImage';
import MiniQuotaDisplay from '@app/components/Layout/UserDropdown/MiniQuotaDisplay';
import { Permission, useUser } from '@app/hooks/useUser';
import defineMessages from '@app/utils/defineMessages';
import { Menu, Transition } from '@headlessui/react';
import { ChevronDownIcon } from '@heroicons/react/20/solid';
import {
  ArrowRightOnRectangleIcon,
  ClockIcon,
} from '@heroicons/react/24/outline';
import { CogIcon, UserIcon } from '@heroicons/react/24/solid';
import axios from 'axios';
import type { LinkProps } from 'next/link';
import Link from 'next/link';
import { Fragment, forwardRef } from 'react';
import { useIntl } from 'react-intl';

const messages = defineMessages('components.Layout.UserDropdown', {
  myprofile: 'Profile',
  settings: 'Settings',
  requests: 'Requests',
  signout: 'Sign Out',
});

const ForwardedLink = forwardRef<
  HTMLAnchorElement,
  LinkProps & React.ComponentPropsWithoutRef<'a'>
>(({ href, children, ...rest }, ref) => {
  return (
    <Link href={href} ref={ref} {...rest}>
      {children}
    </Link>
  );
});

ForwardedLink.displayName = 'ForwardedLink';

interface UserDropdownProps {
  /** Sidebar header: avatar, name and chevron, menu opens downward-left */
  variant?: 'avatar' | 'sidebar';
}

const UserDropdown = ({ variant = 'avatar' }: UserDropdownProps) => {
  const intl = useIntl();
  const { user, revalidate, hasPermission } = useUser();

  const logout = async () => {
    const response = await axios.post('/api/v1/auth/logout');

    if (response.data?.status === 'ok') {
      revalidate();
    }
  };

  return (
    <Menu
      as="div"
      className={variant === 'sidebar' ? 'relative min-w-0' : 'relative ml-3'}
    >
      <div>
        {variant === 'sidebar' ? (
          <Menu.Button
            className="flex min-w-0 max-w-full items-center gap-2.5 rounded-md py-1 pl-1 pr-1.5 text-[15px] font-semibold text-gray-50 transition duration-150 ease-out hover:bg-white/[0.05] focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 active:scale-[0.97]"
            data-testid="user-menu"
          >
            <CachedImage
              type="avatar"
              className="h-6 w-6 shrink-0 rounded-full object-cover"
              src={user ? user.avatar : ''}
              alt=""
              width={24}
              height={24}
            />
            <span className="truncate">{user?.displayName}</span>
            <ChevronDownIcon className="h-4 w-4 shrink-0 text-gray-500" />
          </Menu.Button>
        ) : (
          <Menu.Button
            className="flex max-w-xs items-center rounded-full text-sm ring-1 ring-white/10 transition duration-150 hover:ring-white/30 focus:outline-none focus-visible:ring-indigo-400 active:scale-[0.94]"
            data-testid="user-menu"
          >
            <CachedImage
              type="avatar"
              className="h-8 w-8 rounded-full object-cover"
              src={user ? user.avatar : ''}
              alt=""
              width={40}
              height={40}
            />
          </Menu.Button>
        )}
      </div>
      <Transition
        as={Fragment}
        enter="transition ease-out duration-100"
        enterFrom="opacity-0 scale-95"
        enterTo="opacity-100 scale-100"
        leave="transition ease-in duration-75"
        leaveFrom="opacity-100 scale-100"
        leaveTo="opacity-0 scale-95"
        appear
      >
        <Menu.Items
          className={`absolute z-50 mt-1.5 w-60 rounded-lg shadow-2xl shadow-black/60 focus:outline-none ${
            variant === 'sidebar'
              ? 'left-0 origin-top-left'
              : 'right-0 origin-top-right'
          }`}
        >
          <div className="divide-y divide-white/[0.06] rounded-lg bg-gray-800 ring-1 ring-white/10">
            <div className="flex flex-col space-y-3 px-3 py-3">
              <div className="flex items-center space-x-2">
                <CachedImage
                  type="avatar"
                  className="h-9 w-9 rounded-full object-cover"
                  src={user ? user.avatar : ''}
                  alt=""
                  width={40}
                  height={40}
                />
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-medium text-gray-100">
                    {user?.displayName}
                  </span>
                  {user?.displayName?.toLowerCase() !== user?.email && (
                    <span className="truncate text-xs text-gray-500">
                      {user?.email}
                    </span>
                  )}
                </div>
              </div>
              {user && <MiniQuotaDisplay userId={user?.id} />}
            </div>
            <div className="p-1">
              <Menu.Item>
                {({ active }) => (
                  <ForwardedLink
                    href={`/profile`}
                    className={`flex items-center gap-2.5 rounded px-3 py-2 text-sm text-gray-300 transition-colors duration-100 active:scale-[0.98] ${
                      active ? 'bg-white/[0.07] text-white' : ''
                    }`}
                    data-testid="user-menu-profile"
                  >
                    <UserIcon className="inline h-4 w-4 text-gray-500" />
                    <span>{intl.formatMessage(messages.myprofile)}</span>
                  </ForwardedLink>
                )}
              </Menu.Item>
              <Menu.Item>
                {({ active }) => (
                  <ForwardedLink
                    href={
                      hasPermission(
                        [Permission.MANAGE_REQUESTS, Permission.REQUEST_VIEW],
                        { type: 'or' }
                      )
                        ? `/users/${user?.id}/requests?filter=all`
                        : '/requests'
                    }
                    className={`flex items-center gap-2.5 rounded px-3 py-2 text-sm text-gray-300 transition-colors duration-100 active:scale-[0.98] ${
                      active ? 'bg-white/[0.07] text-white' : ''
                    }`}
                    data-testid="user-menu-settings"
                  >
                    <ClockIcon className="inline h-4 w-4 text-gray-500" />
                    <span>{intl.formatMessage(messages.requests)}</span>
                  </ForwardedLink>
                )}
              </Menu.Item>
              <Menu.Item>
                {({ active }) => (
                  <ForwardedLink
                    href={`/profile/settings`}
                    className={`flex items-center gap-2.5 rounded px-3 py-2 text-sm text-gray-300 transition-colors duration-100 active:scale-[0.98] ${
                      active ? 'bg-white/[0.07] text-white' : ''
                    }`}
                    data-testid="user-menu-settings"
                  >
                    <CogIcon className="inline h-4 w-4 text-gray-500" />
                    <span>{intl.formatMessage(messages.settings)}</span>
                  </ForwardedLink>
                )}
              </Menu.Item>
              <Menu.Item>
                {({ active }) => (
                  <a
                    href="#"
                    className={`flex items-center gap-2.5 rounded px-3 py-2 text-sm text-gray-300 transition-colors duration-100 active:scale-[0.98] ${
                      active ? 'bg-white/[0.07] text-white' : ''
                    }`}
                    onClick={() => logout()}
                  >
                    <ArrowRightOnRectangleIcon className="inline h-4 w-4 text-gray-500" />
                    <span>{intl.formatMessage(messages.signout)}</span>
                  </a>
                )}
              </Menu.Item>
            </div>
          </div>
        </Menu.Items>
      </Transition>
    </Menu>
  );
};

export default UserDropdown;
