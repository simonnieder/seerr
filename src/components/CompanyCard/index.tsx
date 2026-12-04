import CachedImage from '@app/components/Common/CachedImage';
import Link from 'next/link';
import { useState } from 'react';

interface CompanyCardProps {
  name: string;
  image: string;
  url: string;
}

const CompanyCard = ({ image, url, name }: CompanyCardProps) => {
  const [isHovered, setHovered] = useState(false);

  return (
    <Link
      href={url}
      className={`relative flex h-32 w-56 cursor-pointer items-center justify-center p-8 ring-1 ring-inset transition duration-200 ease-out active:scale-[0.97] sm:h-36 sm:w-72 ${
        isHovered
          ? 'bg-gray-700/70 ring-white/30'
          : 'bg-gray-800 ring-white/[0.06]'
      } rounded-md`}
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
      <div className="relative h-full w-full">
        <CachedImage
          type="tmdb"
          src={image}
          alt={name}
          className="relative z-40 h-full w-full"
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          fill
        />
      </div>
    </Link>
  );
};

export default CompanyCard;
