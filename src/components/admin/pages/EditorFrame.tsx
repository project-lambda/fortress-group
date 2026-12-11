"use client";
import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Button, Card, EmptyState, PageHeader, type Crumb } from "../ui";
import { SaveBar, SaveButton, ViewOnSite } from "./fields";
import { useDirtyGuard, useSaveShortcut } from "./useDocForm";

export interface EditorFrameProps {
  title: ReactNode;
  description?: ReactNode;
  breadcrumbs?: Crumb[];
  /** public path for the "View on site" button */
  sitePath?: string;
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
  /** keep the header Save enabled even while nothing changed (a new document) */
  canSave?: boolean;
  /** extra header buttons (Delete, ...) */
  actions?: ReactNode;
  saveLabel?: string;
  children: ReactNode;
}

/** Page header with Save and "View on site", the dirty-state guard, Cmd/Ctrl+S, and the sticky unsaved-changes bar. */
export default function EditorFrame({ title, description, breadcrumbs, sitePath, dirty, saving, onSave, onDiscard, canSave, actions, saveLabel, children }: EditorFrameProps) {
  useDirtyGuard(dirty);
  useSaveShortcut(onSave, (canSave || dirty) && !saving);
  return (
    <>
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={breadcrumbs}
        actions={
          <>
            {actions}
            {sitePath && <ViewOnSite path={sitePath} />}
            <SaveButton dirty={canSave || dirty} saving={saving} onSave={onSave} label={saveLabel} />
          </>
        }
      />
      {children}
      <SaveBar dirty={dirty} saving={saving} onSave={onSave} onDiscard={onDiscard} label={saveLabel} />
    </>
  );
}

/** Shown instead of a form when the document could not be read from GitHub. */
export function LoadError({ title, message }: { title: string; message: string }) {
  const router = useRouter();
  return (
    <>
      <PageHeader title={title} />
      <Card>
        <EmptyState
          title="Could not load this content"
          description={message}
          action={
            <Button icon={<RefreshCw size={14} />} onClick={() => router.refresh()}>
              Try again
            </Button>
          }
        />
      </Card>
    </>
  );
}
