import { InputHTMLAttributes, forwardRef, LabelHTMLAttributes } from "react";

export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement>
>(({ className = "", ...props }, ref) => (
  <input
    ref={ref}
    className={`h-11 w-full rounded-lg border border-border bg-surface px-3.5 text-sm text-foreground outline-none placeholder:text-muted focus:border-accent-green ${className}`}
    {...props}
  />
));
Input.displayName = "Input";

export function Label(props: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      {...props}
      className={`text-xs font-medium uppercase tracking-wide text-muted ${props.className ?? ""}`}
    />
  );
}

export function FieldGroup({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-1.5">{children}</div>;
}
