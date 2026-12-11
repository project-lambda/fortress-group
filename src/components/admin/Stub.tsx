import { Construction } from "lucide-react";
import { Card, EmptyState, PageHeader } from "./ui";

/** Placeholder for a module that a feature session builds next. */
export default function Stub({ module, description }: { module: string; description?: string }) {
  return (
    <>
      <PageHeader title={module} description={description} />
      <Card>
        <EmptyState icon={<Construction size={18} />} title={`${module}: built in the next session`} description="The foundation ships the shell, the UI kit and the servers. This screen arrives with its feature session." />
      </Card>
    </>
  );
}
