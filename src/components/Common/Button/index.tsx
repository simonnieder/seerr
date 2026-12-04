import type { ForwardedRef, JSX } from 'react';
import React from 'react';
import { twMerge } from 'tailwind-merge';

export type ButtonType =
  | 'default'
  | 'primary'
  | 'danger'
  | 'warning'
  | 'success'
  | 'ghost';

// Helper type to override types (overrides onClick)
type MergeElementProps<
  T extends React.ElementType,
  P extends Record<string, unknown>,
> = Omit<React.ComponentProps<T>, keyof P> & P;

type ElementTypes = 'button' | 'a';

type Element<P extends ElementTypes = 'button'> = P extends 'a'
  ? HTMLAnchorElement
  : HTMLButtonElement;

type BaseProps<P> = {
  buttonType?: ButtonType;
  buttonSize?: 'default' | 'lg' | 'md' | 'sm';
  // Had to do declare this manually as typescript would assume e was of type any otherwise
  onClick?: (
    e: React.MouseEvent<P extends 'a' ? HTMLAnchorElement : HTMLButtonElement>
  ) => void;
};

type ButtonProps<P extends React.ElementType> = {
  as?: P;
} & MergeElementProps<P, BaseProps<P>>;

function Button<P extends ElementTypes = 'button'>(
  {
    buttonType = 'default',
    buttonSize = 'default',
    as,
    children,
    className,
    ...props
  }: ButtonProps<P>,
  ref?: React.Ref<Element<P>>
): JSX.Element {
  const buttonStyle = [
    'inline-flex items-center justify-center border leading-5 font-medium rounded-md cursor-pointer whitespace-nowrap select-none',
    'transition-[background-color,border-color,color,transform,opacity] duration-150 ease-out',
    'active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900',
    'disabled:opacity-40 disabled:active:scale-100',
  ];
  switch (buttonType) {
    case 'primary':
      buttonStyle.push(
        'text-gray-950 border-transparent bg-gray-100 hover:bg-white'
      );
      break;
    case 'danger':
      buttonStyle.push(
        'text-red-300 border-white/10 bg-transparent hover:bg-red-500/10 hover:border-red-400/30 hover:text-red-200'
      );
      break;
    case 'warning':
      buttonStyle.push(
        // Secondary actions (edit, test, report): same neutral surface as default
        'text-gray-200 bg-white/[0.06] border-white/10 hover:bg-white/[0.1] hover:border-white/15 hover:text-white'
      );
      break;
    case 'success':
      buttonStyle.push(
        'text-emerald-100 border-emerald-500/30 bg-emerald-500/15 hover:bg-emerald-500/25 hover:border-emerald-400/40'
      );
      break;
    case 'ghost':
      buttonStyle.push(
        'text-gray-200 bg-black/30 border-white/15 backdrop-blur-sm hover:bg-black/50 hover:border-white/30 hover:text-white'
      );
      break;
    default:
      buttonStyle.push(
        'text-gray-200 bg-white/[0.06] border-white/10 hover:bg-white/[0.1] hover:border-white/15 hover:text-white group-hover:bg-white/[0.1] group-hover:text-white'
      );
  }

  switch (buttonSize) {
    case 'sm':
      buttonStyle.push('h-7 px-2.5 text-xs button-sm');
      break;
    case 'lg':
      buttonStyle.push('h-9 px-4 text-sm button-lg');
      break;
    case 'md':
    default:
      buttonStyle.push('h-8 px-3 text-[13px] button-md');
  }

  buttonStyle.push(className ?? '');

  if (as === 'a') {
    return (
      <a
        className={twMerge(buttonStyle)}
        {...(props as React.ComponentProps<'a'>)}
        ref={ref as ForwardedRef<HTMLAnchorElement>}
      >
        <span className="flex items-center">{children}</span>
      </a>
    );
  } else {
    return (
      <button
        className={twMerge(buttonStyle)}
        {...(props as React.ComponentProps<'button'>)}
        ref={ref as ForwardedRef<HTMLButtonElement>}
      >
        <span className="flex items-center">{children}</span>
      </button>
    );
  }
}

export default React.forwardRef(Button) as typeof Button;
