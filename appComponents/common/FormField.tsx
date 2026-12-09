import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

type FormFieldProps = {
  id: string;
  label: string;
  hint?: React.ReactNode;
  /** Show a required marker after the label. The input itself still needs its own `required` attribute. */
  required?: boolean;
  className?: string;
  children: React.ReactNode;
};

/**
 * A label, input & optional hint stacked together
 */
function FormField({ id, label, hint, required, className, children }: FormFieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={id} className="gap-0.5">
        {label}
        {required && (
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        )}
      </Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export default FormField;
