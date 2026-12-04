interface HeaderProps {
  extraMargin?: number;
  subtext?: React.ReactNode;
  children: React.ReactNode;
}

const Header = ({ children, extraMargin = 0, subtext }: HeaderProps) => {
  return (
    <div className="mt-8 md:flex md:items-center md:justify-between">
      <div className={`min-w-0 flex-1 mx-${extraMargin}`}>
        <h2
          className="mb-4 truncate text-2xl font-semibold leading-8 tracking-[-0.02em] text-gray-50 sm:overflow-visible sm:text-3xl sm:leading-10 md:mb-0"
          data-testid="page-header"
        >
          {children}
        </h2>
        {subtext && (
          <div className="mt-1.5 text-sm text-gray-500">{subtext}</div>
        )}
      </div>
    </div>
  );
};

export default Header;
