import type { ReactNode } from "react";
import { typeLabel, typePageTitle, typeSecondary } from "@/lib/ui";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}

export default function PageHeader({ eyebrow, title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className={typeLabel}>{eyebrow}</p>}
        <h1 className={`${eyebrow ? "mt-1" : ""} ${typePageTitle}`}>{title}</h1>
        {description && <p className={`mt-1.5 max-w-2xl ${typeSecondary}`}>{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
