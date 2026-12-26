import { useEffect, useRef, useState } from "react";
import {
  ActionGroup, ArchiveIcon, Avatar, AvatarGroup, Badge, Breadcrumbs, Button, ButtonLink, Card, CardBody, CardFooter, CardHeader, CardMedia,
  Collapsible, CollapsibleContent, CollapsibleTrigger,
  Container, DataList, DataListItem, Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, EyeIcon, Grid, Heading, IconButton, Inline, Kbd, ListItem, LiveStatus,
  PageHeader, PlusIcon, Popover, PopoverAnchor, PopoverClose, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger,
  Prose, SectionHeader, Separator, SkipLink, Stack, Tag, TagGroup,
  Undo2Icon, VisuallyHidden,
} from "@evenkit/ui";
import "./foundations-preview.css";

function TypographyPreview() {
  return <article className="foundations-preview-article">
    <div className="foundations-preview-article-meta"><span>Studio notes</span><time dateTime="2026-11-02" dir="auto">2 November 2026</time></div>
    <Prose>
      <h2>Where should invoices live?</h2>
      <p className="foundations-preview-lead">In our first navigation test, three of five teammates looked for invoices under Billing. We had put them in Settings.</p>
      <h3>What we heard</h3>
      <blockquote>“I only open Settings when I want to change something. I just wanted a copy of the receipt.”</blockquote>
      <p>Moving invoices also affects two tasks the team does every month.</p>
      <ul><li>Find the latest receipt without opening a settings form.</li><li>Share a link that still works after the menu changes.</li></ul>
      <h3>Decision for the next test</h3>
      <p>Add <strong>Invoices</strong> under Billing. Keep the old URL working and check the <code>invoice.opened</code> event after the move.</p>
      <p>Alex will <a href="#list-item">review the navigation draft</a> with the team on Thursday.</p>
      <p className="pk-caption">Sample research notes from the fictional Studio workspace.</p>
    </Prose>
  </article>;
}

const widths = [
  { width: "full", limit: "Available width", detail: "Use the full row for a table or a timeline." },
  { width: "content", limit: "1280px maximum", detail: "Keep an overview centered on large displays." },
  { width: "reading", limit: "720px maximum", detail: "Shorten lines in articles and longer notes." },
  { width: "form", limit: "480px maximum", detail: "Keep fields, hints and actions together." },
] as const;

function WidthSample({ width, limit, detail }: (typeof widths)[number]) {
  const box = useRef<HTMLDivElement>(null);
  const [pixels, setPixels] = useState<number>();
  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setPixels(node.offsetWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <Container ref={box} width={width} className="foundations-preview-width">
    <div className="foundations-preview-width-label">
      <Heading as="h3" size="4">{width}</Heading>
      <span>{limit}</span>
    </div>
    <div className="foundations-preview-measure">{pixels === undefined ? "Measuring…" : `${pixels}px`}</div>
    <p>{detail}</p>
  </Container>;
}

function WidthPreview() {
  return <Stack gap="8">{widths.map(sample => <WidthSample key={sample.width} {...sample} />)}</Stack>;
}

function LayoutPreview() {
  const projects = [
    { name: "Website refresh", owner: "Alex Morgan", detail: "Review the first draft and confirm the next round of changes.", status: "In review" },
    { name: "Research library", owner: "Noor Aziz", detail: "Bring interview notes and findings into one shared record.", status: "In progress" },
    { name: "Annual review", owner: "Sam Rivera", detail: "Prepare project outcomes for the end-of-year review.", status: "Planned" },
  ];
  return <Stack gap="6"><Inline justify="between" align="start"><Stack gap="1"><Heading as="h3" size="3">Studio projects</Heading><p className="pk-text-muted">Next steps by project owner</p></Stack><span className="pk-caption">3 projects</span></Inline><Grid columns={3} gap="6">{projects.map(project => <Stack gap="4" key={project.name} className="foundations-preview-sample"><div><Heading as="h4" size="4">{project.name}</Heading><span className="pk-caption">{project.status}</span><p>{project.detail}</p></div><Inline gap="2"><Avatar name={project.owner} size="sm" decorative /><span className="pk-caption">{project.owner}</span></Inline></Stack>)}</Grid><Inline justify="between" className="foundations-preview-layout-footer"><span className="pk-caption">Project categories</span><Inline gap="2"><Tag>Design</Tag><Tag>Research</Tag><Tag>Planning</Tag></Inline></Inline></Stack>;
}

function SeparatorPreview() {
  return <Container width="reading">
    <Stack gap="4">
      <Stack gap="2"><Heading as="h3" size="3">Website refresh</Heading><p className="pk-text-muted">The first draft is ready for review.</p></Stack>
      <Inline gap="3" className="foundations-preview-metadata">
        <span>Alex Morgan</span><Separator orientation="vertical" /><span>Studio workspace</span>
      </Inline>
      <Separator decorative={false} />
      <Stack gap="2"><Heading as="h4" size="4">Navigation review</Heading><p>Confirm the menu structure and assign the remaining pages.</p><p className="pk-caption">Monday, 2 November · Design team</p></Stack>
    </Stack>
  </Container>;
}

function ReviewProject({ project, compact = false }: { project: { name: string; owner: string; detail: string }; compact?: boolean }) {
  return <Dialog>
    <DialogTrigger asChild>
      <Button variant="outline" aria-label={`Review project: ${project.name}`}>{compact ? "Review" : "Review project"}</Button>
    </DialogTrigger>
    <DialogContent size="sm">
      <DialogHeader><DialogTitle>{project.name}</DialogTitle><DialogDescription>Review with {project.owner}</DialogDescription></DialogHeader>
      <DialogBody><p>{project.detail}</p></DialogBody>
    </DialogContent>
  </Dialog>;
}

function MediaCardExample() {
  const [dimensions, setDimensions] = useState("");
  const file = "/evenkit-logo.png";
  return <Collapsible>
    <CollapsibleTrigger>Media card with file details</CollapsibleTrigger>
    <CollapsibleContent>
      <Popover>
        <Card className="foundations-preview-asset">
          <PopoverAnchor asChild>
            <CardMedia>
              <img src={file} alt="Evenkit logo" width={1254} height={1254} onLoad={({ currentTarget: image }) => {
                setDimensions(`${image.naturalWidth} × ${image.naturalHeight} pixels`);
              }} />
            </CardMedia>
          </PopoverAnchor>
          <CardFooter>
            <ButtonLink href={file} download size="sm">Download PNG</ButtonLink>
            <PopoverTrigger asChild><Button size="sm" variant="ghost">File details</Button></PopoverTrigger>
          </CardFooter>
        </Card>
        <PopoverContent side="bottom">
          <Stack gap="3">
            <PopoverTitle>evenkit-logo.png</PopoverTitle>
            <PopoverDescription><bdi dir="ltr">{dimensions || "PNG image"}</bdi></PopoverDescription>
            <PopoverClose asChild><Button size="sm" variant="outline">Close</Button></PopoverClose>
          </Stack>
        </PopoverContent>
      </Popover>
    </CollapsibleContent>
  </Collapsible>;
}

function CardPreview() {
  const projects = [
    { variant: "default", name: "Website refresh", detail: "Review the page structure and first content draft before the next design round.", owner: "Alex Morgan", status: "In review" },
    { variant: "elevated", name: "Research library", detail: "A shared home for interview notes, findings and the questions still open.", owner: "Noor Aziz", status: "In progress" },
    { variant: "outline", name: "Annual review", detail: "Bring the year's project outcomes together for the team review.", owner: "Sam Rivera", status: "Planned" },
    { variant: "ghost", name: "Workspace guide", detail: "Keep the team's decisions and working agreements easy to find.", owner: "Robin Chen", status: "Draft" },
  ] as const;
  return <Stack gap="6"><Grid gap="6">{projects.map(project =>
    <Card key={project.variant} variant={project.variant}>
      <CardHeader>
        <Inline justify="between" className="foundations-preview-card-label"><Badge tone={project.variant === "default" ? "accent" : "neutral"}>{project.status}</Badge><span className="pk-caption">{project.variant}</span></Inline>
        <h3>{project.name}</h3>
      </CardHeader>
      <CardBody><p className="pk-text-muted">{project.detail}</p></CardBody>
      <CardFooter className="foundations-preview-card-footer">
        <Inline gap="2"><Avatar name={project.owner} size="sm" decorative /><span className="foundations-preview-owner">{project.owner}</span></Inline>
        <ReviewProject project={project} />
      </CardFooter>
    </Card>
  )}</Grid><MediaCardExample /></Stack>;
}

function HeaderPreview() {
  const [drafts, setDrafts] = useState(0);
  const [reviews, setReviews] = useState(0);
  return <Stack gap="6">
    <PageHeader title="Studio projects" headingAs="h2"
      breadcrumbs={<Breadcrumbs items={[{ id: "workspace", label: "Studio workspace" }, { id: "projects", label: "Projects" }]} />}
      description="Track project owners and outstanding reviews."
      metadata={<><AvatarGroup size="sm" label="Workspace members" max={3} avatars={[{ name: "Alex Morgan" }, { name: "Noor Aziz" }, { name: "Sam Rivera" }]} /><span>3 members</span></>}
      actions={<Button startIcon={<PlusIcon />} onClick={() => setDrafts(count => count + 1)}>Create project</Button>} />
    {drafts > 0 && <LiveStatus>{drafts} {drafts === 1 ? "project draft" : "project drafts"} created in this preview.</LiveStatus>}
    <Separator />
    <SectionHeader className="foundations-preview-reviews" title="Open reviews" headingAs="h3" description="Reviews waiting for a decision from the team."
      metadata={<Badge aria-live="polite" aria-label={`${reviews} open reviews`}>{reviews}</Badge>}
      actions={<Button variant="outline" onClick={() => setReviews(value => value + 1)}>Add review</Button>} />
  </Stack>;
}

function ActionGroupPreview() {
  const [message, setMessage] = useState("Save the draft to enable publishing.");
  const [preview, setPreview] = useState(false);
  const [state, setState] = useState<"Draft" | "Saved" | "Published" | "Archived">("Draft");
  const archived = state === "Archived";
  const published = state === "Published";
  return <Stack gap="4">
    <Inline justify="between"><Stack gap="1"><Heading as="h3" size="4">Website refresh</Heading><p className="pk-text-muted">Project brief</p></Stack><Badge>{state}</Badge></Inline>
    <div className="foundations-preview-action-bar">
      <ActionGroup label="Draft actions">
        <Button disabled={archived || published} onClick={() => { setState("Saved"); setMessage("Draft saved. You can now publish the brief."); }}>Save draft</Button>
        <IconButton label="Preview" size="md" variant="outline" aria-pressed={preview} onClick={() => { setPreview(!preview); setMessage(preview ? "Preview closed." : "Preview opened."); }}><EyeIcon /></IconButton>
        <Separator orientation="vertical" />
        <IconButton label={archived ? "Restore draft" : "Archive"} size="md" onClick={() => { setState(archived ? "Draft" : "Archived"); setMessage(archived ? "Draft restored." : "Draft archived. Restore it to make changes."); }}>{archived ? <Undo2Icon /> : <ArchiveIcon />}</IconButton>
        <Button disabled={state !== "Saved"} variant="outline" onClick={() => { setState("Published"); setMessage("Brief published in this preview."); }}>Publish</Button>
      </ActionGroup>
      <LiveStatus className="foundations-preview-status">{message}</LiveStatus>
    </div>
    {preview && <Prose><h4>Project brief</h4><p>Make invoices easier to find by adding a direct link from Billing. Alex will test the new navigation with the design team.</p></Prose>}
  </Stack>;
}

function AccessibilityPreview() {
  const [updates, setUpdates] = useState(0);
  return <Container width="reading"><Stack gap="6"><SkipLink href="#foundations-skip-target">Skip to example content</SkipLink><Stack gap="2"><Heading as="h3" size="4">Move through the page</Heading><p className="pk-text-muted">Press <Kbd>Tab</Kbd> to reveal the skip link, then <Kbd>Enter</Kbd> to jump to the content below.</p></Stack><section id="foundations-skip-target" tabIndex={-1} className="foundations-preview-target" aria-label="Example content"><Inline justify="between"><Stack gap="1"><Heading as="h3" size="4">Example content</Heading><p className="pk-text-muted">Add a project to try the status announcement.</p></Stack><Button variant="outline" startIcon={<PlusIcon />} onClick={() => setUpdates(value => value + 1)}>Add<VisuallyHidden> project</VisuallyHidden></Button></Inline><Separator /><LiveStatus className="foundations-preview-status">{updates ? `${updates} project ${updates === 1 ? "update" : "updates"} recorded.` : "No updates yet."}</LiveStatus></section><p className="pk-caption">The button includes a hidden project label. Updates are announced without moving focus.</p></Stack></Container>;
}

function avatarSample() {
  const style = getComputedStyle(document.documentElement);
  const bg = style.getPropertyValue("--pk-color-accent").trim();
  const fg = style.getPropertyValue("--pk-color-on-accent").trim();
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="${bg}"/><circle cx="24" cy="18" r="8" fill="${fg}"/><path d="M8 48V40a16 16 0 0132 0v8" fill="${fg}"/></svg>`)}`;
}

function AvatarPreview() {
  const [src, setSrc] = useState<string | undefined>(undefined);
  const [message, setMessage] = useState("Initials are shown until an image loads.");
  const sizes = [{ name: "Alex Morgan", size: "sm", label: "Compact" }, { name: "Sam Rivera", size: "md", label: "Default" }, { name: "Noor Aziz", size: "lg", label: "Profile" }] as const;
  return <Stack gap="6"><Inline className="foundations-preview-profile" gap="3" wrap={false}><Avatar name="Alex Morgan" {...(src ? { src } : {})} size="lg" /><Stack gap="1"><Heading as="h3" size="4">Alex Morgan</Heading><p className="pk-text-muted">Project owner · Website refresh</p></Stack></Inline><Stack gap="3"><ActionGroup label="Avatar image examples"><Button variant="outline" onClick={() => { setSrc("data:image/png;base64,invalid"); setMessage("The unavailable image falls back to initials."); }}>Use missing image</Button><Button variant="outline" onClick={() => { setSrc(avatarSample()); setMessage("The sample image replaces the initials after loading."); }}>Use sample image</Button><Button variant="ghost" onClick={() => { setSrc(undefined); setMessage("Initials restored."); }}>Use initials</Button></ActionGroup><LiveStatus className="foundations-preview-status">{message}</LiveStatus></Stack><div className="foundations-preview-display-section"><Inline justify="between"><Stack gap="1"><Heading as="h4" size="4">Project team</Heading><p className="pk-text-muted">Five people working on the next review.</p></Stack><AvatarGroup label="Project team" max={3} avatars={[{ name: "Alex Morgan" }, { name: "Sam Rivera" }, { name: "Noor Aziz" }, { name: "Robin Chen" }, { name: "Ellis Taylor" }]} /></Inline></div><Inline gap="8" align="end" className="foundations-preview-avatar-sizes">{sizes.map(avatar => <Stack gap="2" key={avatar.size}><Avatar name={avatar.name} size={avatar.size} /><span className="pk-caption">{avatar.label}</span></Stack>)}</Inline></Stack>;
}

function TagsPreview() {
  const initial = ["Design", "Research", "Research interviews with regional design partners"];
  const [tags, setTags] = useState(initial);
  const [selected, setSelected] = useState<readonly string[]>(["Design"]);
  const [message, setMessage] = useState("Choose or remove a project tag.");
  const resetRef = useRef<HTMLButtonElement>(null);
  return <Stack gap="6"><Inline justify="between"><Stack gap="1"><Heading as="h3" size="4">Project labels</Heading><p className="pk-text-muted">Choose the labels used to organize this project.</p></Stack><span className="pk-caption">{selected.length} selected</span></Inline><TagGroup aria-label="Project tags">{tags.map(tag => <Tag key={tag} tone="accent" selected={selected.includes(tag)} onSelectedChange={next => { setSelected(values => next ? [...values, tag] : values.filter(value => value !== tag)); setMessage(`${tag} ${next ? "selected" : "unselected"}.`); }} onRemove={() => { resetRef.current?.focus(); setTags(values => values.filter(value => value !== tag)); setSelected(values => values.filter(value => value !== tag)); setMessage(`${tag} removed.`); }}>{tag}</Tag>)}<Tag>Read only</Tag><Tag disabled onSelectedChange={() => undefined}>Unavailable</Tag></TagGroup><Inline justify="between" className="foundations-preview-tags-footer"><LiveStatus className="foundations-preview-status">{message}</LiveStatus><Button ref={resetRef} variant="outline" onClick={() => { setTags(initial); setSelected(["Design"]); setMessage("Project tags restored."); }}>Reset tags</Button></Inline><Stack gap="3"><Heading as="h4" size="4">Review labels</Heading><TagGroup dir="rtl" aria-label="Right-to-left tags"><Tag tone="success">تمت المراجعة</Tag><Tag tone="warning">بانتظار الرد</Tag></TagGroup><p className="pk-caption">Labels follow the reading direction of their group.</p></Stack></Stack>;
}

function DataListPreview() {
  const [shared, setShared] = useState(false);
  return <Container width="reading"><Stack gap="6"><Inline justify="between"><Stack gap="1"><Heading as="h3" size="4">Project record</Heading><p className="pk-text-muted">The details behind the next review.</p></Stack><Badge tone="accent">In review</Badge></Inline><DataList aria-label="Project details"><DataListItem term="Project">Website refresh</DataListItem><DataListItem term="Owner"><Inline gap="2"><Avatar name="Alex Morgan" size="sm" decorative />Alex Morgan</Inline></DataListItem><DataListItem term="Review date"><time dateTime="2026-11-02" dir="auto">2 November 2026</time></DataListItem><DataListItem term="Contact">{shared ? "alex@example.test" : <span className="foundations-preview-data-note">Not shared</span>}</DataListItem><DataListItem term="Notes"><p className="foundations-preview-data-note">Confirm the research findings and prepare the first draft for the next review.</p></DataListItem></DataList><Inline justify="between" className="foundations-preview-data-footer"><span className="pk-caption">{shared ? "The sample address is visible." : "Contact details are hidden."}</span><Button variant="outline" onClick={() => setShared(value => !value)}>{shared ? "Hide sample contact" : "Show sample contact"}</Button></Inline></Stack></Container>;
}

function ListItemPreview() {
  const projects = [{ name: "Website refresh", owner: "Alex Morgan", detail: "Review the page structure and the first content draft.", due: "2 November" }, { name: "Research library for regional customer interviews", owner: "Noor Aziz", detail: "Confirm the research findings before sharing the next draft.", due: "5 November" }];
  return <Stack gap="6"><Inline justify="between"><Stack gap="1"><Heading as="h3" size="4">Ready for review</Heading><p className="pk-text-muted">Projects waiting for the next decision.</p></Stack><span className="pk-caption">2 projects</span></Inline><ul className="foundations-preview-list foundations-preview-records">{projects.map(project => <li key={project.name}><ListItem media={<Avatar name={project.owner} decorative />} title={project.name} description={project.detail} metadata={<><Badge tone="accent">In review</Badge><span>{project.owner}</span><span>Due {project.due}</span></>} actions={<ReviewProject project={project} compact />} /></li>)}</ul></Stack>;
}

function KbdPreview() {
  return <Container width="reading"><Stack gap="6"><Stack gap="1"><Heading as="h3" size="4">Keyboard shortcuts</Heading><p className="pk-text-muted">Compare the keys for each platform. These examples do not register shortcuts.</p></Stack><ul className="foundations-preview-list foundations-preview-shortcuts"><li><Stack gap="1"><span className="foundations-preview-shortcut-title">Open command menu</span><span className="pk-caption">macOS</span></Stack><Inline dir="ltr" gap="1" wrap={false}><Kbd aria-label="Command">⌘</Kbd><Kbd>K</Kbd></Inline></li><li><Stack gap="1"><span className="foundations-preview-shortcut-title">Open command menu</span><span className="pk-caption">Windows and Linux</span></Stack><Inline dir="ltr" gap="1" wrap={false}><Kbd>Ctrl</Kbd><Kbd>K</Kbd></Inline></li><li><Stack gap="1"><span className="foundations-preview-shortcut-title">Move to the previous control</span><span className="pk-caption">All platforms</span></Stack><Inline dir="ltr" gap="1" wrap={false}><Kbd>Shift</Kbd><Kbd>Tab</Kbd></Inline></li></ul></Stack></Container>;
}

export function FoundationsPreview({ id }: { id: string }) {
  const previews = {
    typography: <TypographyPreview />,
    "layout-widths": <WidthPreview />,
    "layout-groups": <LayoutPreview />,
    separator: <SeparatorPreview />,
    card: <CardPreview />,
    "page-header": <HeaderPreview />,
    toolbar: <ActionGroupPreview />,
    accessibility: <AccessibilityPreview />,
    avatar: <AvatarPreview />,
    tags: <TagsPreview />,
    "data-list": <DataListPreview />,
    "list-item": <ListItemPreview />,
    kbd: <KbdPreview />,
  };
  return <div className="foundations-preview">{previews[id as keyof typeof previews] ?? <TypographyPreview />}</div>;
}
