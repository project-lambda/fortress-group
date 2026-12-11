import { AlertTriangle } from "lucide-react";
import { Card, EmptyState, PageHeader } from "../ui";

/** Shown in place of a module screen when its content could not be read from GitHub. */
export default function LoadError({ title, message, description }: { title: string; message: string; description?: string }) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <Card>
        <EmptyState icon={<AlertTriangle size={18} />} title={`Could not load ${title.toLowerCase()}`} description={message} />
      </Card>
    </>
  );
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");

/** Run a GitHub read and turn a thrown error into a message, so a loader can render <LoadError> without try/catch around JSX. */
export async function attempt<T>(fn: () => Promise<T>): Promise<{ ok: true; value: T } | { ok: false; error: string }> {
  try {
    return { ok: true, value: await fn() };
  } catch (e) {
    return { ok: false, error: errorMessage(e) };
  }
}
