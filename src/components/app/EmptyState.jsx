export default function EmptyState({ icon: Icon, title, body, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-6 py-12 text-center">
      {Icon && (
        <span className="grid h-11 w-11 place-items-center rounded-2xl border border-border bg-secondary">
          <Icon className="h-5 w-5 text-[#8B5CF6]" />
        </span>
      )}
      <p className="mt-4 text-[14.5px] font-medium">{title}</p>
      {body && <p className="mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-muted-foreground">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}