import CachedImage from '@app/components/Common/CachedImage';
import { UserCircleIcon } from '@heroicons/react/24/solid';
import Link from 'next/link';
import { useState } from 'react';

interface PersonCardProps {
  personId: number;
  name: string;
  subName?: string;
  profilePath?: string;
  canExpand?: boolean;
}

const PersonCard = ({
  personId,
  name,
  subName,
  profilePath,
  canExpand = false,
}: PersonCardProps) => {
  const [isHovered, setHovered] = useState(false);

  return (
    <Link
      href={`/person/${personId}`}
      className={canExpand ? 'w-full' : 'w-36 sm:w-36 md:w-44'}
      onMouseEnter={() => {
        setHovered(true);
      }}
      onMouseLeave={() => setHovered(false)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          setHovered(true);
        }
      }}
      role="link"
      tabIndex={0}
    >
      <div
        className={`group relative ${
          canExpand ? 'w-full' : 'w-36 sm:w-36 md:w-44'
        } cursor-pointer text-white transition duration-150 ease-out active:scale-[0.97]`}
      >
        <div
          className={`relative w-full overflow-hidden rounded-md bg-gray-800 ring-1 ring-inset transition duration-200 ${
            isHovered ? 'ring-white/30' : 'ring-white/[0.06]'
          }`}
          style={{ paddingBottom: '133%' }}
        >
          {profilePath ? (
            <CachedImage
              type="tmdb"
              src={`https://image.tmdb.org/t/p/w600_and_h900_bestv2${profilePath}`}
              alt=""
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
              fill
            />
          ) : (
            <UserCircleIcon className="absolute inset-0 m-auto h-1/2 w-1/2 text-gray-700" />
          )}
        </div>
        <div className="mt-2 px-0.5">
          <div
            className={`truncate text-sm font-medium transition-colors ${
              isHovered ? 'text-white' : 'text-gray-200'
            }`}
          >
            {name}
          </div>
          {subName && (
            <div
              className="overflow-hidden whitespace-normal text-xs text-gray-500"
              style={{
                WebkitLineClamp: 2,
                display: '-webkit-box',
                overflow: 'hidden',
                WebkitBoxOrient: 'vertical',
              }}
            >
              {subName}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
};

export default PersonCard;
