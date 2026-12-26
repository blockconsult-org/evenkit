import type { CatalogSection } from "./catalog-navigation";

// These small diagrams are decorative. They inherit the palette without
// mounting a second set of interactive components on the directory page.
const ink = "var(--pk-color-fg)";
const paper = "var(--pk-color-surface)";
const accent = "var(--site-accent)";
const onAccent = "var(--pk-color-on-accent)";
const tint = "var(--drawing-tint)";
const line = "var(--drawing-line)";
const muted = "var(--drawing-muted)";

function Panel({ x = 44, y = 23, w = 132, h = 84, fill = paper }) {
  return <rect x={x} y={y} width={w} height={h} rx="10" fill={fill} stroke={line} className="catalog-art-panel" />;
}

function Bars({ x, y, w = 46 }: { x: number; y: number; w?: number }) {
  return <g fill={muted}>
    <rect x={x} y={y} width={w} height="5" rx="2.5" />
    <rect x={x} y={y + 11} width={w * .68} height="4" rx="2" opacity=".55" />
  </g>;
}

function Person({ x, y, color = accent }: { x: number; y: number; color?: string }) {
  return <g transform={`translate(${x} ${y})`}>
    <circle r="23" fill={color} stroke={paper} strokeWidth="3" />
    <circle cy="-5" r="6" fill={paper} />
    <path d="M-11 11a11 9 0 0 1 22 0a16 16 0 0 1-22 0" fill={paper} />
  </g>;
}

function Diagram({ id }: { id: string }) {
  switch (id) {
    case "foundations": return <>
      <g transform="rotate(-13 97 68)">
        <Panel x={54} y={25} w={73} h={79} />
        <text x="90" y="75" fill={ink} textAnchor="middle" fontSize="36" fontWeight="550" letterSpacing="-2">Aa</text>
      </g>
      <g transform="rotate(10 142 68)">
        <Panel x={118} y={25} w={46} h={82} />
        {[accent, "var(--drawing-mid)", tint].map((color, i) =>
          <rect key={color} x="124" y={31 + i * 24} width="34" height="22" rx="4" fill={color} />)}
      </g>
    </>;
    case "layout": return <>
      <Panel />
      <rect x="51" y="30" width="118" height="13" rx="4" fill={line} />
      <rect x="51" y="48" width="25" height="52" rx="4" fill={accent} />
      <rect x="81" y="48" width="88" height="25" rx="4" fill={tint} />
      <rect x="81" y="78" width="42" height="22" rx="4" fill={line} />
      <rect x="128" y="78" width="41" height="22" rx="4" fill={line} />
    </>;
    case "actions": return <>
      <g className="catalog-art-panel">
        <rect x="38" y="44" width="88" height="40" rx="10" fill={accent} />
        <path d="m55 64 5 5 9-10" fill="none" stroke={onAccent} strokeWidth="3" />
        <rect x="78" y="61" width="30" height="6" rx="3" fill={onAccent} />
        <rect x="137" y="51" width="47" height="26" rx="13" fill={accent} />
        <circle cx="171" cy="64" r="10" fill={onAccent} />
        <path d="m94 70 7 28 6-9 9 10 5-5-9-10 10-3Z" stroke={paper} strokeWidth="2" fill={ink} />
      </g>
    </>;
    case "forms": return <>
      <rect x="43" y="26" width="50" height="6" rx="3" fill={muted} />
      <rect x="40" y="39" width="140" height="32" rx="8" fill={paper} stroke={accent} strokeWidth="2" className="catalog-art-panel" />
      <path d="M53 48v14" stroke={accent} strokeWidth="2" />
      <rect x="40" y="80" width="16" height="16" rx="4" fill={accent} />
      <path d="m44 88 3 3 5-6" fill="none" stroke={onAccent} strokeWidth="2" />
      <rect x="64" y="86" width="75" height="5" rx="2.5" fill={muted} />
    </>;
    case "dates": return <>
      <Panel x={57} w={106} h={88} />
      <path d="M58 44h104" stroke={line} />
      <path d="M80 18v12m60-12v12" stroke={ink} strokeWidth="4" />
      <rect x="85" y="66" width="59" height="18" rx="9" fill={tint} />
      {Array.from({ length: 15 }, (_, i) =>
        <circle key={i} cx={72 + (i % 5) * 19} cy={57 + Math.floor(i / 5) * 18} r={i === 6 || i === 8 ? 8 : 2.5}
          fill={i === 6 || i === 8 ? accent : muted} />)}
    </>;
    case "navigation": return <>
      <Panel x={30} y={43} w={160} h={44} />
      <rect x="37" y="50" width="44" height="30" rx="6" fill={accent} />
      <path d="m51 64 8-7 8 7v9h-6v-6h-4v6h-6Z" fill={onAccent} />
      <path d="M95 58h30m-30 7h30m-30 7h20" stroke={muted} strokeWidth="3" />
      <circle cx="160" cy="65" r="10" fill={tint} />
      <circle cx="160" cy="65" r="4" fill={accent} />
    </>;
    case "overlays": return <>
      <Panel x={39} y={20} w={123} h={78} fill={tint} />
      <Panel x={64} y={38} w={117} h={71} />
      <Bars x={77} y={52} w={58} />
      <path d="m161 51 7 7m0-7-7 7" stroke={muted} strokeWidth="2" />
      <rect x="130" y="81" width="39" height="16" rx="5" fill={accent} />
    </>;
    case "feedback": return <>
      <g className="catalog-art-panel">
        <path d="M56 27h71q13 0 13 13v15q0 13-13 13H68L48 80v-14q-5-4-5-12V40q0-13 13-13Z" stroke={line} fill={paper} />
        <Bars x={58} y={40} w={58} />
        <path d="M107 57h56q13 0 13 13v13q0 8-6 12v13l-18-11h-45q-13 0-13-13V70q0-13 13-13Z" fill={accent} />
        {[121, 135, 149].map(x => <circle key={x} cx={x} cy="77" r="3.5" fill={onAccent} />)}
      </g>
    </>;
    case "data": return <>
      <Panel x={38} w={144} />
      <path d="M39 44h142M39 65h142M39 86h142M107 24v82m37-82v82" stroke={line} />
      {[33, 54, 75, 96].map(y => <g key={y} fill={y === 54 ? accent : muted}>
        <rect x="48" y={y - 4} width="8" height="8" rx="2" />
        <path d={`M65 ${y}h29m24 0h14m23 0h13`} stroke="currentColor" color={y === 54 ? accent : muted} strokeWidth="4" />
      </g>)}
    </>;
    case "reporting": return <>
      <Panel />
      {[18, 30, 25, 38, 48, 62].map((h, i) =>
        <rect key={h} x={56 + i * 19} y={96 - h} width="13" height={h} rx="3" fill={i === 5 ? accent : tint} />)}
      <path d="m52 65 29-19 20 8 26-20 12 1 20-16" stroke={accent} strokeWidth="3" fill="none" />
      <circle cx="159" cy="19" r="5" fill={accent} stroke={paper} strokeWidth="2" />
    </>;
    case "files": return <>
      <g transform="rotate(-10 101 63)">
        <Panel x={49} y={24} w={101} h={72} fill={tint} />
      </g>
      <g transform="rotate(8 120 67)">
        <Panel x={72} y={34} w={101} h={72} />
        <circle cx="144" cy="54" r="8" fill={tint} />
        <path d="m85 93 24-36 19 25 12-14 20 25Z" fill={accent} />
      </g>
    </>;
    case "workspace": return <>
      <Panel x={37} w={146} />
      {[47, 92, 137].map((x, i) => <g key={x}>
        <rect x={x} y="35" width="25" height="5" rx="2.5" fill={muted} />
        <rect x={x} y="48" width="36" height={i === 1 ? 30 : 20} rx="5" fill={i === 1 ? accent : tint} />
        {i !== 1 && <rect x={x} y="74" width="36" height="20" rx="5" fill={line} />}
      </g>)}
    </>;
    case "account": return <g className="catalog-art-panel">
      <Person x={70} y={65} color={muted} /><Person x={110} y={65} color={ink} /><Person x={150} y={65} />
    </g>;
    case "auth": return <>
      <Panel x={51} w={118} />
      <circle cx="110" cy="41" r="9" fill={tint} />
      <path d="m106 41 3 3 5-6" fill="none" stroke={accent} strokeWidth="2" />
      <rect x="64" y="56" width="92" height="16" rx="4" stroke={line} fill="none" />
      {[74, 81, 88, 95, 102, 109].map(x => <circle key={x} cx={x} cy="64" r="1.8" fill={muted} />)}
      <rect x="64" y="78" width="92" height="18" rx="5" fill={accent} />
      <path d="M103 87h14m-4-4 4 4-4 4" stroke={onAccent} strokeWidth="2" fill="none" />
    </>;
    case "website": return <>
      <Panel x={37} w={146} />
      <path d="M38 40h144" stroke={line} />
      {[48, 55, 62].map(x => <circle key={x} cx={x} cy="32" r="2" fill={muted} />)}
      <Bars x={51} y={56} w={52} />
      <rect x="51" y="79" width="33" height="11" rx="4" fill={accent} />
      <circle cx="144" cy="74" r="22" fill={tint} />
      <path d="m127 86 17-28 17 28Z" fill={accent} />
    </>;
  }
}

export function SectionArt({ section }: { section: CatalogSection }) {
  return <div className="catalog-art" aria-hidden="true">
    <svg viewBox="0 0 220 130" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Diagram id={section.id} />
    </svg>
  </div>;
}
