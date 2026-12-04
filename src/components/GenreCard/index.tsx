import CachedImage from '@app/components/Common/CachedImage';
import { withProperties } from '@app/utils/typeHelpers';
import Link from 'next/link';
import { useState } from 'react';

interface GenreCardProps {
  name: string;
  image: string;
  url: string;
  canExpand?: boolean;
}

const GenreCard = ({ image, url, name, canExpand = false }: GenreCardProps) => {
  const [isHovered, setHovered] = useState(false);

  return (
    <Link
      href={url}
      className={`relative flex h-32 items-center justify-center sm:h-36 ${
        canExpand ? 'w-full' : 'w-56 sm:w-72'
      } cursor-pointer p-8 ring-1 ring-inset transition duration-200 ease-out active:scale-[0.97] ${
        isHovered ? 'ring-white/30' : 'ring-white/[0.06]'
      } overflow-hidden rounded-md bg-gray-800 bg-cover bg-center`}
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
      <CachedImage
        type="tmdb"
        src={image}
        alt=""
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        fill
      />
      <div
        className={`absolute inset-0 z-10 h-full w-full transition duration-300 ${
          isHovered ? 'bg-black/25' : 'bg-black/45'
        }`}
      />
      <div className="relative z-20 w-full truncate whitespace-normal text-center text-lg font-medium tracking-tight text-white sm:text-xl">
        {name}
      </div>
    </Link>
  );
};

const GenreCardPlaceholder = () => {
  return (
    <div
      className={`relative h-32 w-56 animate-pulse rounded-md bg-gray-700 sm:h-40 sm:w-72`}
    />
  );
};

export default withProperties(GenreCard, { Placeholder: GenreCardPlaceholder });
