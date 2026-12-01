import React, { useMemo } from "react";

export const CUERDA_LABELS = {
  soprano1: "Soprano 1",
  soprano2: "Soprano 2",
  contraalto1: "Contralto 1",
  contraalto2: "Contralto 2",
  tenor1: "Tenor 1",
  tenor2: "Tenor 2",
  bajo1: "Bajo 1",
  bajo2: "Bajo 2",
};

export const CHOIR_SECTIONS = [
  {
    title: "Sopranos",
    cuerdas: ["soprano1", "soprano2"],
    color: "#f97316",
  },
  {
    title: "Tenores",
    cuerdas: ["tenor1", "tenor2"],
    color: "#0d9488",
  },
  {
    title: "Bajos",
    cuerdas: ["bajo1", "bajo2"],
    color: "#475569",
  },
  {
    title: "Contraltos",
    cuerdas: ["contraalto1", "contraalto2"],
    color: "#6d28d9",
  },
  {
    title: "Otros",
    cuerdas: [null, undefined, ""],
    color: "#64748b",
    matchUnset: true,
  },
];

const VIEW_W = 1100;
const VIEW_H = 620;
const CX = VIEW_W / 2;
const CY = VIEW_H - 40;
const SEAT_R = 26;
const INNER_RADIUS = 210;
const ROW_GAP = 100;
const ANGLE_PAD = 0.18;
const SECTION_GAP = 0.08;
const ROWS_PER_SECTION = 2;
const GREY = "#94a3b8";
const GREY_SOFT = "#cbd5e1";

export function getInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Front row = cuerda *1 (soprano1, tenor1…); back row = cuerda *2 */
function allocateToTwoRows(items) {
  if (!items.length) return [[], []];
  const front = items.filter((m) => {
    const c = String(m.cuerda || "");
    return !c || c.endsWith("1");
  });
  const back = items.filter((m) => String(m.cuerda || "").endsWith("2"));
  const rest = items.filter((m) => {
    const c = String(m.cuerda || "");
    return c && !c.endsWith("1") && !c.endsWith("2");
  });
  return [[...front, ...rest], back];
}

function polar(cx, cy, radius, angle) {
  return {
    x: cx + radius * Math.cos(angle),
    y: cy - radius * Math.sin(angle),
  };
}

function memberInSection(member, section) {
  if (section.matchUnset) {
    return !member.cuerda || !CUERDA_LABELS[member.cuerda];
  }
  return section.cuerdas.includes(member.cuerda);
}

function buildSeats(filteredMembers, attendanceByUserId, mode) {
  const seats = [];
  const labels = [];
  const activeSections = CHOIR_SECTIONS.map((section) => ({
    ...section,
    people: filteredMembers.filter((m) => memberInSection(m, section)),
  })).filter((section) => section.people.length > 0);

  if (!activeSections.length) return { seats, labels };

  const start = Math.PI - ANGLE_PAD;
  const end = ANGLE_PAD;
  const usable =
    start - end - SECTION_GAP * Math.max(0, activeSections.length - 1);
  const totalPeople = activeSections.reduce((n, s) => n + s.people.length, 0);
  let angleCursor = start;

  activeSections.forEach((section, sectionIndex) => {
    const sectionSpan = (section.people.length / totalPeople) * usable;
    const sectionStart = angleCursor;
    const sectionEnd = angleCursor - sectionSpan;
    const mid = (sectionStart + sectionEnd) / 2;
    const labelPos = polar(CX, CY, INNER_RADIUS + ROW_GAP * 1.85, mid);
    labels.push({
      key: section.title,
      title: section.title,
      color: section.color,
      x: labelPos.x,
      y: labelPos.y,
    });

    const rows = allocateToTwoRows(section.people);
    const edgePad = Math.min(0.1, sectionSpan * 0.16);

    rows.forEach((rowPeople, rowIndex) => {
      if (!rowPeople.length) return;
      const radius = INNER_RADIUS + rowIndex * ROW_GAP;
      const n = rowPeople.length;
      rowPeople.forEach((member, i) => {
        const t = n === 1 ? 0.5 : i / (n - 1);
        const angle = sectionStart - edgePad - t * (sectionSpan - edgePad * 2);
        const { x, y } = polar(CX, CY, radius, angle);
        const rsvp = attendanceByUserId?.[member.id];
        // Attendance mode: everyone stays seated; only "Voy" gets color
        const going = mode === "attendance" ? rsvp === true : true;
        const fill =
          mode === "attendance" ? (going ? section.color : GREY) : section.color;
        const stroke =
          mode === "attendance"
            ? going
              ? section.color
              : GREY_SOFT
            : section.color;

        seats.push({
          ...member,
          initials: getInitials(member.name),
          x,
          y,
          color: fill,
          stroke,
          going,
          isPlaceholder: Boolean(member.isPlaceholder ?? member.placeholder),
          section: section.title,
          rsvp,
        });
      });
    });

    angleCursor = sectionEnd;
    if (sectionIndex < activeSections.length - 1) {
      angleCursor -= SECTION_GAP;
    }
  });

  return { seats, labels };
}

/**
 * @param {object} props
 * @param {Array<{id:string,name:string,cuerda?:string}>} props.members
 * @param {Record<string, boolean|undefined>} [props.attendanceByUserId]
 * @param {'distribution'|'attendance'} [props.mode]
 * @param {boolean} [props.compact]
 * @param {boolean} [props.showLegend]
 */
export default function ChoirSemicircle({
  members = [],
  attendanceByUserId = {},
  mode = "distribution",
  compact = false,
  showLegend = true,
}) {
  const { seats, labels } = useMemo(
    () => buildSeats(members, attendanceByUserId, mode),
    [members, attendanceByUserId, mode]
  );

  const goingCount = seats.filter((s) => s.going).length;
  // Crop empty top/side space when compact (concert cards)
  const viewBox = compact ? "60 150 980 450" : `0 0 ${VIEW_W} ${VIEW_H}`;

  return (
    <div className={`w-full overflow-x-auto ${compact ? "-mx-0.5" : ""}`}>
      <svg
        viewBox={viewBox}
        className={`mx-auto w-full ${compact ? "max-w-2xl" : "max-w-4xl"}`}
        role="img"
        aria-label={
          mode === "attendance"
            ? "Asistencia del coro en semicírculo"
            : "Distribución del coro en semicírculo"
        }
      >
        <ellipse
          cx={CX}
          cy={CY + 8}
          rx={INNER_RADIUS + ROW_GAP * 2.2}
          ry={28}
          fill="#f8fafc"
          stroke="#e2e8f0"
        />

        {Array.from({ length: ROWS_PER_SECTION }, (_, row) => (
          <path
            key={row}
            d={`M ${polar(CX, CY, INNER_RADIUS + row * ROW_GAP, Math.PI - ANGLE_PAD).x}
                ${polar(CX, CY, INNER_RADIUS + row * ROW_GAP, Math.PI - ANGLE_PAD).y}
               A ${INNER_RADIUS + row * ROW_GAP} ${INNER_RADIUS + row * ROW_GAP} 0 0 1
                ${polar(CX, CY, INNER_RADIUS + row * ROW_GAP, ANGLE_PAD).x}
                ${polar(CX, CY, INNER_RADIUS + row * ROW_GAP, ANGLE_PAD).y}`}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="2"
            strokeDasharray="6 8"
          />
        ))}

        <circle cx={CX} cy={CY - 8} r={10} fill="var(--brand)" opacity="0.9" />
        <text
          x={CX}
          y={CY + 28}
          textAnchor="middle"
          className="fill-slate-500"
          fontSize="13"
          fontWeight="600"
        >
          Director/a
        </text>

        {labels.map((label) => (
          <text
            key={label.key}
            x={label.x}
            y={label.y}
            textAnchor="middle"
            fontSize="14"
            fontWeight="700"
            fill={label.color}
          >
            {label.title}
          </text>
        ))}

        {seats.map((seat) => (
          <g key={seat.id} transform={`translate(${seat.x}, ${seat.y})`}>
            <title>
              {seat.isPlaceholder ? `Plaza libre · ${seat.name}` : seat.name}
              {seat.cuerda && CUERDA_LABELS[seat.cuerda]
                ? ` · ${CUERDA_LABELS[seat.cuerda]}`
                : ""}
              {mode === "attendance"
                ? seat.going
                  ? " · Voy"
                  : seat.isPlaceholder
                    ? " · Sin ocupar"
                    : " · Sin respuesta"
                : seat.isPlaceholder
                  ? " · Placeholder"
                  : ""}
            </title>
            <circle
              r={SEAT_R + 4}
              fill="#fff"
              stroke={seat.stroke}
              strokeWidth={seat.isPlaceholder && !seat.going ? 1.5 : 2.5}
              strokeDasharray={
                seat.isPlaceholder && !seat.going ? "4 3" : undefined
              }
            />
            <circle
              r={SEAT_R}
              fill={seat.color}
              opacity={seat.isPlaceholder && !seat.going ? 0.55 : 1}
            />
            <text
              textAnchor="middle"
              dominantBaseline="central"
              fill="#fff"
              fontSize="13"
              fontWeight="700"
              letterSpacing="0.5"
              opacity={seat.isPlaceholder && !seat.going ? 0.85 : 1}
            >
              {seat.initials}
            </text>
          </g>
        ))}
      </svg>

      {!seats.length && (
        <p className={`${compact ? "py-2" : "py-6"} text-center text-sm text-gray-500`}>
          No hay miembros para mostrar.
        </p>
      )}

      {showLegend && mode === "distribution" && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-sm">
          {CHOIR_SECTIONS.filter((s) => !s.matchUnset).map((section) => (
            <div key={section.title} className="flex items-center gap-2">
              <span
                className="inline-block h-3 w-3 rounded-full"
                style={{ backgroundColor: section.color }}
              />
              <span className="text-gray-600">{section.title}</span>
            </div>
          ))}
        </div>
      )}

      {showLegend && mode === "attendance" && (
        <div
          className={`flex flex-wrap items-center justify-center gap-3 text-gray-600 ${
            compact ? "mt-0.5 text-xs" : "mt-2 text-sm"
          }`}
        >
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full opacity-55"
              style={{ backgroundColor: GREY }}
            />
            <span>Plaza libre</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: GREY }}
            />
            <span>Miembro</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-orange-500" />
            <span>Voy ({goingCount})</span>
          </div>
        </div>
      )}
    </div>
  );
}
