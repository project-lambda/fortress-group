"use client";
import { useId, useState } from "react";
import { settingsSchema, type Settings, type Stat } from "@/lib/schemas";
import { saveSettings } from "@/server/actions/settings";
import { Card, Field, ListEditor, Select, Switch } from "../ui";
import EditorFrame from "../pages/EditorFrame";
import { ImageField, NumberField, StringListEditor, TextField } from "../pages/fields";
import { errorAt, keyOf, keyed, newKey, useDocForm, type Keyed } from "../pages/useDocForm";

type Form = Omit<Settings, "stats"> & { stats: Keyed<Stat>[] };

/** /admin/settings: every field of content/settings.json. */
export default function SettingsForm({ initial, sha }: { initial: Settings; sha: string }) {
  const [prepared] = useState<Form>(() => ({ ...initial, stats: keyed(initial.stats) }));
  const f = useDocForm<Form, Settings>({ initial: prepared, sha, schema: settingsSchema, save: saveSettings, successMessage: "Settings saved" });
  const d = f.data;
  const E = f.errors;
  const set = f.patch;
  const themeId = useId();

  return (
    <EditorFrame title="Settings" description="SEO, theme, splash, announcement bar, stats and hero copy." sitePath="/" dirty={f.dirty} saving={f.saving} onSave={f.submit} onDiscard={f.discard}>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="SEO" description="Default title, description and share image of every page">
          <div className="grid gap-4">
            <TextField label="Site title" value={d.seo.title} onChange={(v) => set({ seo: { ...d.seo, title: v } })} path="seo.title" errors={E} hint="Home page title; other pages use “Page — Fortress Group”" />
            <TextField label="Description" value={d.seo.description} onChange={(v) => set({ seo: { ...d.seo, description: v } })} path="seo.description" errors={E} rows={4} />
            <ImageField label="Share image" value={d.seo.ogImage} onChange={(v) => set({ seo: { ...d.seo, ogImage: v } })} path="seo.ogImage" errors={E} aspect="video" hint="Shown when a link to the site is shared (Open Graph)" />
          </div>
        </Card>

        <div className="grid gap-5">
          <Card title="Theme" description="What visitors see before they pick day or night with the toggle">
            <Field label="Default theme" htmlFor={themeId} error={errorAt(E, "defaultTheme")}>
              <Select id={themeId} value={d.defaultTheme} onChange={(e) => set({ defaultTheme: e.target.value as Settings["defaultTheme"] })} options={[{ value: "dark", label: "Night (dark)" }, { value: "light", label: "Day (light)" }]} className="sm:max-w-xs" />
            </Field>
          </Card>

          <Card title="Splash intro" description="The animated opening on the first visit of a session">
            <div className="grid gap-4">
              <Switch checked={d.splash.enabled} onChange={(v) => set({ splash: { ...d.splash, enabled: v } })} label="Show the splash" description="Off: the site opens straight on the page" />
              <TextField label="Eyebrow" value={d.splash.eyebrow} onChange={(v) => set({ splash: { ...d.splash, eyebrow: v } })} path="splash.eyebrow" errors={E} hint="Small gold line under the big words" />
              <Field label="Words" hint="One per line of the big heading; the last one is gold and italic">
                <StringListEditor items={d.splash.words} onChange={(words) => set({ splash: { ...d.splash, words } })} addLabel="Add word" placeholder="Care." errors={E} path="splash.words" />
              </Field>
            </div>
          </Card>
        </div>

        <Card title="Announcement bar" description="A slim bar above the navigation; visitors can dismiss it for their session">
          <div className="grid gap-4">
            <Switch checked={d.announcement.enabled} onChange={(v) => set({ announcement: { ...d.announcement, enabled: v } })} label="Show the bar" description="Needs a text to appear" />
            <TextField label="Text" value={d.announcement.text} onChange={(v) => set({ announcement: { ...d.announcement, text: v } })} path="announcement.text" errors={E} placeholder="Fortress Elysium: handover begins in January" />
            <TextField label="Link" value={d.announcement.href} onChange={(v) => set({ announcement: { ...d.announcement, href: v } })} path="announcement.href" errors={E} placeholder="/projects/fortress-elysium" hint="A site path such as /contact, or a full URL; empty for plain text" mono />
          </div>
        </Card>

        <Card title="Hero" description="Copy over the home-page slideshow">
          <div className="grid gap-4">
            <TextField label="Eyebrow" value={d.hero.eyebrow} onChange={(v) => set({ hero: { ...d.hero, eyebrow: v } })} path="hero.eyebrow" errors={E} />
            <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
              <TextField label="Title" value={d.hero.title} onChange={(v) => set({ hero: { ...d.hero, title: v } })} path="hero.title" errors={E} hint="Each word lands on its own line" />
              <TextField label="Accent" value={d.hero.accent} onChange={(v) => set({ hero: { ...d.hero, accent: v } })} path="hero.accent" errors={E} hint="Gold italic last line" />
            </div>
            <TextField label="Subtitle" value={d.hero.subtitle} onChange={(v) => set({ hero: { ...d.hero, subtitle: v } })} path="hero.subtitle" errors={E} rows={3} />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Button label" value={d.hero.ctaLabel} onChange={(v) => set({ hero: { ...d.hero, ctaLabel: v } })} path="hero.ctaLabel" errors={E} placeholder="Book a visit" hint="Both label and link filled in: a button appears next to the slide arrow" />
              <TextField label="Button link" value={d.hero.ctaHref} onChange={(v) => set({ hero: { ...d.hero, ctaHref: v } })} path="hero.ctaHref" errors={E} placeholder="/contact" mono />
            </div>
          </div>
        </Card>

        <Card title="Stats" description="The four counters under the hero; drag to reorder" className="lg:col-span-2">
          <ListEditor<Keyed<Stat>>
            items={d.stats}
            onChange={(stats) => set({ stats })}
            itemKey={keyOf}
            addLabel="Add stat"
            onAdd={() => set({ stats: [...d.stats, { _id: newKey(), value: 0, suffix: "", label: "" }] })}
            removeLabel={(s) => s.label || "stat"}
            renderItem={(s, i, h) => (
              <div className="grid gap-3 sm:grid-cols-[120px_90px_1fr]">
                <NumberField label="Value" value={s.value} onChange={(v) => h.update({ ...s, value: v })} path={`stats.${i}.value`} errors={E} />
                <TextField label="Suffix" value={s.suffix} onChange={(v) => h.update({ ...s, suffix: v })} path={`stats.${i}.suffix`} errors={E} placeholder="+" />
                <TextField label="Label" value={s.label} onChange={(v) => h.update({ ...s, label: v })} path={`stats.${i}.label`} errors={E} placeholder="Residential projects" />
              </div>
            )}
          />
          <p className="mt-2 text-[11px] text-muted">Counted up on scroll: value then suffix, e.g. 35+.</p>
        </Card>
      </div>
    </EditorFrame>
  );
}
