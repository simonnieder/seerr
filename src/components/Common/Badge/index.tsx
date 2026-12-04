import Link from 'next/link';
import React from 'react';

interface BadgeProps {
  badgeType?:
    | 'default'
    | 'primary'
    | 'danger'
    | 'warning'
    | 'success'
    | 'dark'
    | 'light';
  className?: string;
  href?: string;
  children: React.ReactNode;
}

const Badge = (
  { badgeType = 'default', className, href, children }: BadgeProps,
  ref?: React.Ref<HTMLElement>
) => {
  const badgeStyle = [
    'px-1.5 inline-flex items-center text-[11px] leading-5 font-medium rounded tracking-wide whitespace-nowrap ring-1 ring-inset',
  ];

  if (href) {
    badgeStyle.push(
      'transition duration-150 cursor-pointer !no-underline active:scale-[0.97]'
    );
  } else {
    badgeStyle.push('cursor-default');
  }

  switch (badgeType) {
    case 'danger':
      badgeStyle.push('bg-red-500/10 ring-red-400/25 !text-red-300');
      if (href) badgeStyle.push('hover:bg-red-500/20');
      break;
    case 'warning':
      badgeStyle.push('bg-amber-500/10 ring-amber-400/25 !text-amber-300');
      if (href) badgeStyle.push('hover:bg-amber-500/20');
      break;
    case 'success':
      badgeStyle.push(
        'bg-emerald-500/10 ring-emerald-400/25 !text-emerald-300'
      );
      if (href) badgeStyle.push('hover:bg-emerald-500/20');
      break;
    case 'dark':
      badgeStyle.push('bg-black/40 ring-white/10 !text-gray-400');
      if (href) badgeStyle.push('hover:bg-black/60');
      break;
    case 'light':
      badgeStyle.push('bg-white/[0.06] ring-white/10 !text-gray-300');
      if (href) badgeStyle.push('hover:bg-white/10');
      break;
    default:
      badgeStyle.push('bg-white/[0.06] ring-white/15 !text-gray-200');
      if (href) badgeStyle.push('hover:bg-white/10');
  }

  if (className) {
    badgeStyle.push(className);
  }

  if (href?.includes('://')) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={badgeStyle.join(' ')}
        ref={ref as React.Ref<HTMLAnchorElement>}
      >
        {children}
      </a>
    );
  } else if (href) {
    return (
      <Link
        href={href}
        className={badgeStyle.join(' ')}
        ref={ref as React.Ref<HTMLAnchorElement>}
      >
        {children}
      </Link>
    );
  } else {
    return (
      <span
        className={badgeStyle.join(' ')}
        ref={ref as React.Ref<HTMLSpanElement>}
      >
        {children}
      </span>
    );
  }
};

export default React.forwardRef(Badge) as typeof Badge;
