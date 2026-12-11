"use client";
import { Inbox, Plus } from "lucide-react";
import { useState } from "react";
import {
  Button, Card, Confirm, Dialog, EmptyState, Field, ImagePicker, Input, ListEditor, PageHeader, ParagraphsEditor, Select, SlugInput, StatusBadge, Switch, Table, Tabs, Textarea, useToast,
} from "./ui";

interface Row { slug: string; name: string; status: string; size: number }
const ROWS: Row[] = [
  { slug: "fortress-elysium", name: "Fortress Elysium", status: "completed", size: 2130 },
  { slug: "fortress-green-touch", name: "Fortress Green Touch", status: "sale-ongoing", size: 2345 },
  { slug: "fortress-galaxy", name: "Fortress Galaxy", status: "ongoing", size: 2480 },
];

export default function UiKitDemo() {
  const toast = useToast();
  const [tab, setTab] = useState("fields");
  const [dialog, setDialog] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [on, setOn] = useState(true);
  const [title, setTitle] = useState("Fortress Elysium");
  const [slug, setSlug] = useState("");
  const [locked, setLocked] = useState(false);
  const [paras, setParas] = useState<string[]>(["First paragraph.", "Second paragraph."]);
  const [items, setItems] = useState<{ id: string; text: string }[]>([{ id: "a", text: "Swimming pool" }, { id: "b", text: "Gym" }, { id: "c", text: "Prayer room" }]);
  const [image, setImage] = useState<string | null>("/images/Snowfall.jpg");

  return (
    <>
      <PageHeader
        title="UI kit"
        description="Every component of src/components/admin/ui, live. ImagePicker uploads to the content branch for real."
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "UI kit" }]}
        actions={
          <>
            <Button onClick={() => toast.info("Just so you know")}>Info toast</Button>
            <Button onClick={() => toast.error("Something went wrong")}>Error toast</Button>
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => toast.success("Saved")}>Success toast</Button>
          </>
        }
      />
      <Tabs
        className="mb-5"
        value={tab}
        onChange={setTab}
        tabs={[{ id: "fields", label: "Fields" }, { id: "data", label: "Data", count: ROWS.length }, { id: "editors", label: "Editors" }, { id: "overlays", label: "Overlays" }]}
      />

      {tab === "fields" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card title="Inputs" description="Dense controls, 13.5px, brand focus ring">
            <div className="grid gap-4">
              <Field label="Project name" htmlFor="k-name" required hint="Shown in cards and the hero">
                <Input id="k-name" value={title} onChange={(e) => setTitle(e.target.value)} />
              </Field>
              <Field label="Status" htmlFor="k-status">
                <Select id="k-status" defaultValue="ongoing" options={[{ value: "sale-ongoing", label: "Sale ongoing" }, { value: "ongoing", label: "Ongoing" }, { value: "completed", label: "Completed" }, { value: "upcoming", label: "Upcoming" }]} />
              </Field>
              <Field label="Notes" htmlFor="k-notes" error="This field has an error">
                <Textarea id="k-notes" invalid defaultValue="Something invalid" />
              </Field>
              <Switch checked={on} onChange={setOn} label="Featured" description="Shown in the home-page scroller" />
            </div>
          </Card>
          <Card title="Buttons and badges">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary">Primary</Button>
              <Button>Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">Danger</Button>
              <Button size="sm">Small</Button>
              <Button loading>Saving</Button>
              <Button disabled>Disabled</Button>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {["sale-ongoing", "ongoing", "completed", "upcoming", "new", "contacted", "visit-booked", "won", "lost", "spam", "published", "draft", "success", "failure"].map((s) => <StatusBadge key={s} status={s} />)}
            </div>
            <div className="mt-6">
              <Field label="Slug" hint="Derived from the name until you edit it; lock to stop">
                <SlugInput value={slug} onChange={setSlug} from={title} prefix="/projects/" locked={locked} onLockedChange={setLocked} />
              </Field>
            </div>
          </Card>
        </div>
      )}

      {tab === "data" && (
        <div className="grid gap-5">
          <Card title="Table" padded={false} actions={<Button size="sm" icon={<Plus size={14} />}>New</Button>}>
            <Table<Row>
              rows={ROWS}
              rowKey={(r) => r.slug}
              onRowClick={(r) => toast.info(`Open ${r.name}`)}
              columns={[
                { key: "name", header: "Project" },
                { key: "slug", header: "Slug", hideOnMobile: true, cell: (r) => <span className="font-mono text-xs text-muted">{r.slug}</span> },
                { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
                { key: "size", header: "Size", align: "right", cell: (r) => `${r.size} sft` },
              ]}
            />
          </Card>
          <EmptyState icon={<Inbox size={18} />} title="No leads yet" description="New enquiries from the website will show up here." action={<Button variant="primary">Add manually</Button>} />
        </div>
      )}

      {tab === "editors" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card title="ParagraphsEditor" description="One textarea, blank line between paragraphs">
            <ParagraphsEditor value={paras} onChange={setParas} name="description" />
          </Card>
          <Card title="ListEditor" description="Drag the handle or use the arrows">
            <ListEditor
              items={items}
              onChange={setItems}
              itemKey={(i) => i.id}
              addLabel="Add amenity"
              onAdd={() => setItems([...items, { id: String(Date.now()), text: "" }])}
              removeLabel={(i) => i.text}
              renderItem={(item, _i, h) => <Input value={item.text} placeholder="Amenity" onChange={(e) => h.update({ ...item, text: e.target.value })} />}
            />
          </Card>
          <Card title="ImagePicker" description="Library from the tree API; uploads resized to 2000 px, q 0.85">
            <ImagePicker value={image} onChange={setImage} aspect="video" name="image" />
          </Card>
        </div>
      )}

      {tab === "overlays" && (
        <Card title="Dialog and Confirm">
          <div className="flex gap-2">
            <Button onClick={() => setDialog(true)}>Open dialog</Button>
            <Button variant="danger" onClick={() => setConfirm(true)}>Delete something</Button>
          </div>
          <Dialog open={dialog} onClose={() => setDialog(false)} title="Edit award" description="A plain dialog with a footer" footer={<><Button onClick={() => setDialog(false)}>Cancel</Button><Button variant="primary" onClick={() => { setDialog(false); toast.success("Saved"); }}>Save</Button></>}>
            <Field label="Title"><Input defaultValue="ISO Certified Company" /></Field>
          </Dialog>
          <Confirm open={confirm} onClose={() => setConfirm(false)} danger confirmLabel="Delete" title="Delete project Fortress Elysium?" onConfirm={async () => { await new Promise((r) => setTimeout(r, 600)); toast.success("Deleted (not really)"); }}>
            This removes content/projects/fortress-elysium.json. Its 3 gallery images stay in the library.
          </Confirm>
        </Card>
      )}
    </>
  );
}
