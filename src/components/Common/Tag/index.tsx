import { TagIcon } from '@heroicons/react/24/outline';
import React, { type JSX } from 'react';

type TagProps = {
  children: React.ReactNode;
  iconSvg?: JSX.Element;
};

const Tag = ({ children, iconSvg }: TagProps) => {
  return (
    <div className="inline-flex cursor-pointer items-center rounded bg-white/[0.05] px-2 py-1 text-[13px] leading-snug text-gray-400 transition duration-150 hover:bg-white/[0.09] hover:text-gray-100 active:scale-[0.97]">
      {iconSvg ? (
        React.cloneElement(iconSvg, {
          className: 'mr-1 h-3.5 w-3.5 opacity-60',
        })
      ) : (
        <TagIcon className="mr-1 h-3.5 w-3.5 opacity-60" />
      )}
      <span>{children}</span>
    </div>
  );
};

export default Tag;
