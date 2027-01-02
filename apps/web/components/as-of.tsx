import clsx from 'clsx';

/** When a resource was last true, and the event that will change it. */
export function AsOf({ asOf, next, className }: { asOf: string; next: string; className?: string }) {
  return (
    <p className={clsx('text-body-sm text-stone', className)}>
      As of {asOf}. Next revision: {next}.
    </p>
  );
}
