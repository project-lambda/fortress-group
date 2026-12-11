import { Card } from "../ui";

export default function EditorSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="mb-5 h-10 w-64 rounded bg-white" />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        <div className="grid gap-5">
          <Card className="h-64" padded={false}>
            <span className="sr-only">Loading project…</span>
          </Card>
          <Card className="h-80" padded={false}>
            <span />
          </Card>
        </div>
        <Card className="h-96" padded={false}>
          <span />
        </Card>
      </div>
    </div>
  );
}
