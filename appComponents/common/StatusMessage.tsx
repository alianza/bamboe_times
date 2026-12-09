import type { LucideIcon } from 'lucide-react';

type StatusMessageProps = {
  Icon: LucideIcon;
  title: string;
  description: React.ReactNode;
  children?: React.ReactNode;
};

/** Centered message for error and not found pages, with optional actions as children */
function StatusMessage({ Icon, title, description, children }: StatusMessageProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-16 text-center">
      <Icon className="size-10 text-muted-foreground" aria-hidden="true" />
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
      {children && <div className="mt-2 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}

export default StatusMessage;
