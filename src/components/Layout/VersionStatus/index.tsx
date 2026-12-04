import { CodeBracketIcon } from '@heroicons/react/24/outline';
import type { StatusResponse } from '@server/interfaces/api/settingsInterfaces';
import Link from 'next/link';
import useSWR from 'swr';

interface VersionStatusProps {
  onClick?: () => void;
}

const VersionStatus = ({ onClick }: VersionStatusProps) => {
  const { data } = useSWR<StatusResponse>('/api/v1/status', {
    refreshInterval: 60 * 1000,
  });

  if (!data) {
    return null;
  }

  // This is a fork, so upstream "update available" checks don't apply.
  return (
    <Link
      href="/settings/about"
      onClick={onClick}
      className="flex items-center gap-2 rounded-md px-2.5 py-2 text-xs tabular-nums text-gray-500 transition-colors duration-150 hover:bg-white/[0.04] hover:text-gray-300"
    >
      <CodeBracketIcon className="h-4 w-4 shrink-0" />v
      {data.version.replace(/^v/, '').replace(/^develop-/, '')}
    </Link>
  );
};

export default VersionStatus;
