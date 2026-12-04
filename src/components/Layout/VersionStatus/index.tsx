import useSettings from '@app/hooks/useSettings';
import defineMessages from '@app/utils/defineMessages';
import {
  ArrowUpCircleIcon,
  BeakerIcon,
  CodeBracketIcon,
  ServerIcon,
} from '@heroicons/react/24/outline';
import type { StatusResponse } from '@server/interfaces/api/settingsInterfaces';
import Link from 'next/link';
import { useIntl } from 'react-intl';
import useSWR from 'swr';

const messages = defineMessages('components.Layout.VersionStatus', {
  streamdevelop: 'Seerr Develop',
  streamstable: 'Seerr Stable',
  outofdate: 'Out of Date',
  commitsbehind:
    '{commitsBehind} {commitsBehind, plural, one {commit} other {commits}} behind',
});

interface VersionStatusProps {
  onClick?: () => void;
}

const VersionStatus = ({ onClick }: VersionStatusProps) => {
  const settings = useSettings();
  const intl = useIntl();
  const { data } = useSWR<StatusResponse>(
    `/api/v1/status?checkUpdateAvailable=${settings.currentSettings.versionCheck}`,
    {
      refreshInterval: 60 * 1000,
    }
  );

  if (!data) {
    return null;
  }

  const versionStream = !data.updateAvailable
    ? `v${data.version.replace(/^v/, '')}`
    : data.version.startsWith('develop-')
      ? intl.formatMessage(messages.streamdevelop)
      : intl.formatMessage(messages.streamstable);

  return (
    <Link
      href="/settings/about"
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && onClick) {
          onClick();
        }
      }}
      role="button"
      tabIndex={0}
      className={`flex items-center rounded-md px-3 py-2 text-xs transition-colors duration-150 hover:bg-white/[0.04] ${
        data.updateAvailable
          ? 'text-amber-300 hover:text-amber-200'
          : 'text-gray-500 hover:text-gray-300'
      }`}
    >
      {data.commitTag === 'local' ? (
        <CodeBracketIcon className="h-4 w-4 shrink-0" />
      ) : data.version.startsWith('develop-') ? (
        <BeakerIcon className="h-4 w-4 shrink-0" />
      ) : (
        <ServerIcon className="h-4 w-4 shrink-0" />
      )}
      <div className="flex min-w-0 flex-1 flex-col truncate px-2 last:pr-0">
        <span className="font-medium">{versionStream}</span>
        {data.updateAvailable && data.commitsBehind !== undefined && (
          <span className="truncate">
            {data.commitTag === 'local' ? (
              'tasteful fork'
            ) : data.commitsBehind > 0 ? (
              intl.formatMessage(messages.commitsbehind, {
                commitsBehind: data.commitsBehind,
              })
            ) : data.commitsBehind === -1 ? (
              intl.formatMessage(messages.outofdate)
            ) : (
              <code className="bg-transparent p-0">
                {data.version.replace('develop-', '')}
              </code>
            )}
          </span>
        )}
      </div>
      {data.updateAvailable && (
        <ArrowUpCircleIcon className="h-4 w-4 shrink-0" />
      )}
    </Link>
  );
};

export default VersionStatus;
