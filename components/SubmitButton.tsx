"use client";

import { useFormStatus } from "react-dom";

// Submit button that reacts immediately while its form's server action runs.
export function SubmitButton({ children, className }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" className={className} disabled={pending} aria-busy={pending}>{children}</button>;
}
