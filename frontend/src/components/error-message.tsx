import { describeError } from '@/lib/describe-error';

export function ErrorMessage({ error }: { error: Error | null }) {
  if (!error) return null;

  return (
    <p className="error" role="alert">
      {describeError(error)}
    </p>
  );
}
