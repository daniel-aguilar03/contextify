import { files, links, palette, issueFor } from "@/data/sample";

interface Props {
  selected: string;
  choose: (name: string) => void;
  filtered?: boolean;
}

export default function SampleMap({ selected, choose, filtered }: Props) {
  return (
    <svg
      className="sample-map"
      viewBox="0 0 800 460"
      width="800"
      height="460"
      xmlns="http://www.w3.org/2000/svg"
      role="group"
      aria-label="Checkout file dependencies"
    >
      <defs>
        <pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="10" cy="10" r=".9" fill="#30374b" />
        </pattern>
        <radialGradient id="halo">
          <stop stopColor="#8364ff" stopOpacity=".24" />
          <stop offset="1" stopColor="#8364ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="460" fill="#10131e" />
      <rect width="800" height="460" fill="url(#dots)" />
      {links.map(([a, b]) => {
        const [from, x, y] = files[a],
          [to, u, v] = files[b];
        const lit = from === selected || to === selected;
        const path = `M ${x + 65} ${y} C ${(x + u) / 2 + 15} ${y}, ${(x + u) / 2 - 15} ${v}, ${u - 65} ${v}`;
        return (
          <g key={from + to}>
            <path
              d={path}
              stroke={lit ? "#9681f4" : "#434c65"}
              strokeWidth={lit ? 2.5 : 1.6}
              fill="none"
            />
            {lit && (
              <path
                className="flow"
                d={path}
                stroke="#ede7ff"
                strokeWidth="2.5"
                strokeDasharray="5 21"
                strokeLinecap="round"
                fill="none"
              />
            )}
          </g>
        );
      })}
      {files.map(([name, x, y]) => {
        const issue = issueFor(name);
        const color = palette[issue?.severity || "green"];
        const active = selected === name;
        return (
          <g
            key={name}
            transform={`translate(${x} ${y})`}
            opacity={filtered && !issue ? 0.32 : 1}
            className="map-node"
            role="button"
            tabIndex={0}
            aria-label={name}
            aria-pressed={active}
            onClick={() => choose(name)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                choose(name);
              }
            }}
          >
            {active && <ellipse rx="114" ry="93" fill="url(#halo)" pointerEvents="none" />}
            {active && (
              <rect x="-77" y="-29" width="154" height="58" rx="14" fill="#ac95ff" fillOpacity=".14" />
            )}
            <rect
              className="node-body"
              x="-71"
              y="-23"
              width="142"
              height="46"
              rx="9"
              fill={active ? "#30274d" : "#1c2232"}
              stroke={active ? "#bfaaff" : "#39445a"}
              strokeWidth={active ? 2 : 1}
            />
            <circle cx="-51" r="8" fill={color} opacity=".14" />
            <circle cx="-51" r="4" fill={color} />
            <text
              y="5"
              x="9"
              textAnchor="middle"
              fontSize="14"
              fontFamily="ui-monospace,monospace"
              fill={active ? "#ffffff" : "#e4e8f4"}
            >
              {name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
