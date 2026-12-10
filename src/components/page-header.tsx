export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3 md:mb-7">
      <div className="min-w-0">
        <h1 className="font-serif text-title font-semibold text-ink md:text-title-lg">{title}</h1>
        {subtitle && <p className="mt-1 text-meta text-ink-2">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
