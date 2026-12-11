"use client";
import Textarea from "./Textarea";

export const splitParagraphs = (text: string) => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
export const joinParagraphs = (paragraphs: string[]) => paragraphs.join("\n\n");

export interface ParagraphsEditorProps {
  value: string[];
  onChange: (paragraphs: string[]) => void;
  /** when set, a hidden input carries the JSON array in the enclosing form */
  name?: string;
  rows?: number;
  placeholder?: string;
  disabled?: boolean;
}

/** One textarea: paragraphs are separated by a blank line (plan section 9). */
export default function ParagraphsEditor({ value, onChange, name, rows = 8, placeholder = "One paragraph per block, separated by a blank line", disabled }: ParagraphsEditorProps) {
  return (
    <div className="grid gap-1">
      <Textarea
        rows={rows}
        placeholder={placeholder}
        disabled={disabled}
        defaultValue={joinParagraphs(value)}
        onChange={(e) => onChange(splitParagraphs(e.target.value))}
      />
      {name && <input type="hidden" name={name} value={JSON.stringify(value)} />}
      <p className="text-right text-[11px] text-muted">
        {value.length} paragraph{value.length === 1 ? "" : "s"}
      </p>
    </div>
  );
}
