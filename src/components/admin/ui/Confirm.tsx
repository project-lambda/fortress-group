"use client";
import { useState, type ReactNode } from "react";
import Button from "./Button";
import Dialog from "./Dialog";

export interface ConfirmProps {
  open: boolean;
  onClose: () => void;
  /** may be async; the dialog stays open with a spinner until it settles */
  onConfirm: () => void | Promise<void>;
  title: ReactNode;
  /** name what the action affects, e.g. "Delete project Fortress Elysium and its 4 gallery references?" */
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

export default function Confirm({ open, onClose, onConfirm, title, children, confirmLabel = "Confirm", cancelLabel = "Cancel", danger }: ConfirmProps) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      open={open}
      onClose={busy ? () => {} : onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? "danger" : "primary"} onClick={run} loading={busy} autoFocus>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-[13px] text-ink/80">{children}</div>
    </Dialog>
  );
}
