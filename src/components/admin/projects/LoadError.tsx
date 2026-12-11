import { Card } from "../ui";

/** Shown in place of a module when the content branch could not be read (token, rate limit, network). */
export default function LoadError({ what, error }: { what: string; error: unknown }) {
  return (
    <Card title={`Could not load ${what}`}>
      <p className="text-[13px] text-red-700">{error instanceof Error ? error.message : "Unknown error"}</p>
    </Card>
  );
}

/** Settle a loader without try/catch around JSX (react-hooks/error-boundaries). */
export const attempt = <T,>(p: Promise<T>): Promise<{ ok: true; value: T } | { ok: false; error: unknown }> =>
  p.then(
    (value) => ({ ok: true as const, value }),
    (error: unknown) => ({ ok: false as const, error }),
  );
