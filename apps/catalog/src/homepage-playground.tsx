import { useRef, useState } from "react";
import { themeNames, themes } from "@evenkit/tokens";
import {
  AvatarGroup, Badge, Button, Checkbox, CheckIcon, PlusIcon, Progress, Select,
  SelectField, TextField, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
  TrendingUpIcon,
} from "@evenkit/ui";
import type { CatalogPreferences } from "./use-catalog-preferences";

function ThemeControls({ theme, mode, shape, onThemeChange, onShapeChange }: CatalogPreferences) {
  return <div className="home-settings">
    <span className="home-theme-name" role="status">{themes[theme].name}</span>
    <div className="home-swatches" role="group" aria-label="Choose a theme">
      <TooltipProvider>
        {themeNames.map(id => {
          const { name, modes } = themes[id];
          return <Tooltip key={id}>
            <TooltipTrigger asChild>
              <button type="button" aria-label={`Apply ${name}`} aria-pressed={id === theme}
                onClick={() => onThemeChange(id)} style={{ color: modes[mode].accent }}>
                <span aria-hidden="true" />
              </button>
            </TooltipTrigger>
            <TooltipContent>{name}</TooltipContent>
          </Tooltip>;
        })}
      </TooltipProvider>
    </div>
    <Select aria-label="Corner style" value={shape}
      options={[{ value: "rounded", label: "Rounded" }, { value: "square", label: "Square" }]}
      onValueChange={value => onShapeChange(value === "square" ? "square" : "rounded")} />
  </div>;
}

const taskNames = ["Choose a theme", "Build the first screen", "Check keyboard navigation"];

function Checklist() {
  const [tasks, setTasks] = useState([true, true, false]);
  const complete = tasks.filter(Boolean).length;
  const done = complete === taskNames.length;

  return <article className="home-demo home-checklist">
    <div className="home-demo-title">
      <h3>Launch checklist</h3>
      <Badge tone={done ? "success" : "accent"} dot>{done ? "Complete" : "In progress"}</Badge>
    </div>
    <Progress label="Tasks completed" value={complete} max={tasks.length} valueText={`${complete} of ${tasks.length}`} />
    <div className="home-tasks">
      {taskNames.map((label, index) => <Checkbox key={label} label={label} checked={tasks[index]}
        onCheckedChange={checked => setTasks(current => current.map((value, i) => i === index ? checked === true : value))} />)}
    </div>
    <div className="home-team">
      <span>Project team</span>
      <AvatarGroup label="Example team" size="sm"
        avatars={[{ name: "Alex Morgan" }, { name: "Sam Rivera" }, { name: "Jamie Chen" }]} />
    </div>
  </article>;
}

function ProjectForm() {
  const nameRef = useRef<HTMLInputElement>(null);
  const [projectName, setProjectName] = useState("Autumn launch");
  const [visibility, setVisibility] = useState("team");
  const [created, setCreated] = useState(false);
  const [error, setError] = useState("");

  return <article className="home-demo home-project">
    <h3>New project</h3>
    <form noValidate onSubmit={event => {
      event.preventDefault();
      if (!projectName.trim()) {
        setError("Enter a project name.");
        nameRef.current?.focus();
        return;
      }
      setCreated(true);
    }}>
      <TextField ref={nameRef} label="Project name" name="projectName" required value={projectName} error={error}
        onChange={event => { setProjectName(event.target.value); setError(""); setCreated(false); }} />
      <SelectField label="Visibility" name="visibility" value={visibility}
        onValueChange={value => { setVisibility(value); setCreated(false); }}
        options={[{ value: "team", label: "Everyone on the team" }, { value: "private", label: "Only me" }]} />
      <Button type="submit" fullWidth startIcon={<PlusIcon size="sm" />}>Create project</Button>
    </form>
    <p role="status" data-created={created || undefined}>
      {created ? <><CheckIcon size="sm" />{projectName.trim()} created in this preview.</> : "This example runs locally in your browser."}
    </p>
  </article>;
}

const activity = [
  {
    label: "Last 7 days", value: "week", total: "6,418", growth: "8.2%",
    dates: ["May 25", "May 27", "May 29", "May 31"],
    line: "M0 102 C23 102 27 47 50 47 S77 65 100 65 128 86 150 86 171 34 200 34 227 47 250 47 280 14 300 14",
  },
  {
    label: "Last 30 days", value: "month", total: "24,892", growth: "12.4%",
    dates: ["May 2", "May 12", "May 22", "May 31"],
    line: "M0 101 Q9 90 18 90 C35 90 37 63 55 74 S79 101 97 82 113 43 134 50 152 77 176 61 203 17 221 24 236 60 256 49 278 6 300 12",
  },
  {
    label: "Last 90 days", value: "quarter", total: "72,461", growth: "16.3%",
    dates: ["Mar 3", "Apr 2", "May 2", "May 31"],
    line: "M0 89 Q14 94 32 70 C47 51 71 85 85 79 S118 40 136 62 158 85 171 58 194 60 214 41 240 19 252 30 277 42 300 6",
  },
] as const;

function Activity() {
  const [period, setPeriod] = useState("month");
  const report = activity.find(item => item.value === period) ?? activity[1];
  return <article className="home-demo home-report">
    <div className="home-demo-title">
      <h3>Page views</h3>
      <Select controlSize="sm" aria-label="Reporting period" value={period} options={activity} onValueChange={setPeriod} />
    </div>
    <div className="home-figure" aria-live="polite">
      <strong>{report.total}</strong>
      <Badge tone="success" icon={<TrendingUpIcon size="sm" />}>+{report.growth}</Badge>
    </div>
    <p>Compared to the previous period</p>
    <div className="home-chart">
      <svg viewBox="0 0 300 120" preserveAspectRatio="none" role="img"
        aria-label={`${report.label} of page views, trending upwards.`}>
        <defs>
          <linearGradient id="home-fill" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".24" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".015" />
          </linearGradient>
        </defs>
        <path d="M0 10H300 M0 46H300 M0 82H300 M0 118H300" stroke="var(--pk-color-border)" strokeDasharray="3 4" />
        <path d={`${report.line} V120 H0 Z`} fill="url(#home-fill)" />
        <path d={report.line} fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div>{report.dates.map(date => <span key={date}>{date}</span>)}</div>
    </div>
  </article>;
}

export function Playground(preferences: CatalogPreferences) {
  return <section className="home-playground" id="home-themes" aria-labelledby="home-themes-title">
    <div className="home-container">
      <div className="home-heading">
        <h2 id="home-themes-title">Live playground</h2>
        <ThemeControls {...preferences} />
      </div>
      <div className="home-columns">
        <Activity />
        <Checklist />
        <ProjectForm />
      </div>
    </div>
  </section>;
}
