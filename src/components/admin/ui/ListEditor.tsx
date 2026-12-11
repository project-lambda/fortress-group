"use client";
import clsx from "clsx";
import { ChevronDown, ChevronUp, GripVertical, Plus, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import Button from "./Button";

export interface ListEditorHelpers<T> {
  update: (next: T) => void;
  remove: () => void;
}
export interface ListEditorProps<T> {
  items: T[];
  onChange: (items: T[]) => void;
  renderItem: (item: T, index: number, helpers: ListEditorHelpers<T>) => ReactNode;
  itemKey: (item: T, index: number) => string;
  /** called to append a new item; omit to hide the add button */
  onAdd?: () => void;
  addLabel?: string;
  empty?: ReactNode;
  /** name what gets removed, for the inline confirmation */
  removeLabel?: (item: T) => string;
  disabled?: boolean;
  className?: string;
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items;
  const next = items.slice();
  const [it] = next.splice(from, 1);
  next.splice(to, 0, it);
  return next;
}

/** Sortable list: drag the handle (pointer) or use the arrow buttons (keyboard); remove asks once inline. */
export default function ListEditor<T>({ items, onChange, renderItem, itemKey, onAdd, addLabel = "Add", empty, removeLabel, disabled, className }: ListEditorProps<T>) {
  const [dragging, setDragging] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [confirming, setConfirming] = useState<number | null>(null);

  const drop = (to: number) => {
    if (dragging !== null) onChange(moveItem(items, dragging, to));
    setDragging(null);
    setOver(null);
  };

  return (
    <div className={clsx("grid gap-2", className)}>
      {items.length === 0 && <div className="rounded-md border border-dashed border-line px-4 py-6 text-center text-xs text-muted">{empty ?? "No items yet"}</div>}
      {items.map((item, i) => (
        <div
          key={itemKey(item, i)}
          onDragOver={(e) => {
            if (dragging === null) return;
            e.preventDefault();
            setOver(i);
          }}
          onDrop={() => drop(i)}
          className={clsx(
            "flex items-start gap-2 rounded-md border bg-white p-2 transition",
            over === i && dragging !== i ? "border-brand bg-brand-light/40" : "border-line",
            dragging === i && "opacity-50",
          )}
        >
          <div className="flex shrink-0 flex-col items-center gap-0.5 pt-0.5">
            <button
              type="button"
              draggable={!disabled}
              onDragStart={(e) => {
                setDragging(i);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragEnd={() => {
                setDragging(null);
                setOver(null);
              }}
              aria-label={`Drag to reorder item ${i + 1}`}
              className="cursor-grab rounded p-1 text-muted hover:bg-black/5 hover:text-ink active:cursor-grabbing"
            >
              <GripVertical size={14} />
            </button>
            <button type="button" aria-label="Move up" disabled={disabled || i === 0} onClick={() => onChange(moveItem(items, i, i - 1))} className="rounded p-0.5 text-muted hover:text-ink disabled:opacity-30">
              <ChevronUp size={12} />
            </button>
            <button type="button" aria-label="Move down" disabled={disabled || i === items.length - 1} onClick={() => onChange(moveItem(items, i, i + 1))} className="rounded p-0.5 text-muted hover:text-ink disabled:opacity-30">
              <ChevronDown size={12} />
            </button>
          </div>
          <div className="min-w-0 flex-1">
            {renderItem(item, i, {
              update: (next) => onChange(items.map((x, k) => (k === i ? next : x))),
              remove: () => onChange(items.filter((_, k) => k !== i)),
            })}
          </div>
          <div className="shrink-0 pt-0.5">
            {confirming === i ? (
              <span className="flex items-center gap-1 text-xs">
                <Button size="sm" variant="danger" onClick={() => { onChange(items.filter((_, k) => k !== i)); setConfirming(null); }}>
                  Remove{removeLabel ? ` ${removeLabel(item)}` : ""}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirming(null)}>
                  Keep
                </Button>
              </span>
            ) : (
              <button type="button" aria-label="Remove" disabled={disabled} onClick={() => setConfirming(i)} className="rounded p-1 text-muted hover:bg-red-50 hover:text-red-600">
                <Trash2 size={14} />
              </button>
            )}
          </div>
        </div>
      ))}
      {onAdd && (
        <div>
          <Button size="sm" icon={<Plus size={14} />} onClick={onAdd} disabled={disabled}>
            {addLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
