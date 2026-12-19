export default function PageHeader({ eyebrow, title, description, action }) {
  return (
    <header className="rise flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1 className="font-display mt-2 text-[27px] font-semibold leading-none tracking-tight text-foreground md:text-[34px]">
          {title}
        </h1>
        {description ? (
          <p className="mt-2.5 max-w-xl text-[13.5px] leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </header>
  );
}