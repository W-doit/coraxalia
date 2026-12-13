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
const VIEW_H = 720;
const CX = VIEW_W / 2;
const CY = 640;
const SEAT_R = 34;
const INNER_RADIUS = 390;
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

/**
 * How many people stand in the front row.
 * Bajos are 2 in front and 3 behind when there are 5; tenors are 1 and 2 when there are 3.
 * A new singer is added and the rows are split again in that same proportion.
 */
function frontCount(count, frontShare, fullShare) {
  if (count <= 1) return count;
  const front = Math.ceil((count * frontShare) / fullShare);
  return Math.min(count - 1, Math.max(1, front));
}

function personName(member) {
  return String(member.name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function isNamed(member, token) {
  const name = personName(member);
  if (token === "bea") return name.includes("biobea") || name === "bea" || name.startsWith("bea ");
  if (token === "ana") return name === "ana" || name.startsWith("ana ");
  if (token === "maria") return name.startsWith("maria");
  if (token === "antonio martin") return name.includes("antonio martin");
  if (token === "pedro") return name.includes("pedro") || name.includes("bustos") || name.includes("pbustos");
  if (token === "francisco") return name.includes("francisco") || name.includes("paco");
  return name.includes(token);
}

function takeInOrder(items, plan) {
  const used = new Set();
  const ordered = [];
  plan.forEach((token) => {
    const found = items.find((member) => !used.has(member.id) && isNamed(member, token));
    if (!found) return;
    used.add(found.id);
    ordered.push(found);
  });
  return { ordered, rest: items.filter((member) => !used.has(member.id)) };
}

/** Contraltos: voice 2 in front, voice 1 on the second row. */
function rowsByVoice(items) {
  const front = items.filter((m) => String(m.cuerda || "").endsWith("2"));
  const back = items.filter((m) => !String(m.cuerda || "").endsWith("2"));
  if (!front.length) return [back, []];
  if (!back.length) return [front, []];
  return [front, back];
}

/**
 * Sopranos, from the outside toward the tenors.
 * Front: Azucena, Ana, Maria, Bea, Corina, Pepi.
 * Back: Celina, Pilar, Erna, Hana, Margaret, Lisette (Lisette stands next to the tenors).
 */
function allocateSopranos(items) {
  const frontPlan = takeInOrder(items, [
    "azucena",
    "ana",
    "maria",
    "bea",
    "corina",
    "pepi",
  ]);
  const backPlan = takeInOrder(frontPlan.rest, [
    "celina",
    "pilar",
    "erna",
    "hana",
    "margaret",
    "lisette",
  ]);
  const frontExtras = [];
  const backExtras = [];
  backPlan.rest.forEach((member) => {
    if (String(member.cuerda || "").endsWith("2")) frontExtras.push(member);
    else backExtras.push(member);
  });
  return [
    [...frontExtras, ...frontPlan.ordered],
    [...backExtras, ...backPlan.ordered],
  ];
}

/** One tenor in front (Francisco) and the others behind. */
function allocateTenors(items) {
  const frontPlan = takeInOrder(items, ["francisco"]);
  const backPlan = takeInOrder(frontPlan.rest, ["antonio martin", "pedro"]);
  if (!frontPlan.ordered.length) {
    const front = frontCount(items.length, 1, 3);
    return [items.slice(0, front), items.slice(front)];
  }
  return [frontPlan.ordered, [...backPlan.ordered, ...backPlan.rest]];
}

function allocateToTwoRows(items, sectionTitle) {
  if (!items.length) return [[], []];
  if (sectionTitle === "Sopranos") return allocateSopranos(items);
  if (sectionTitle === "Contraltos") return rowsByVoice(items);
  if (sectionTitle === "Bajos") {
    const front = frontCount(items.length, 2, 5);
    return [items.slice(0, front), items.slice(front)];
  }
  if (sectionTitle === "Tenores") return allocateTenors(items);
  return [items, []];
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
  const realMembers = filteredMembers.filter(
    (member) => !(member.isPlaceholder ?? member.placeholder)
  );
  const activeSections = CHOIR_SECTIONS.map((section) => ({
    ...section,
    people: realMembers.filter((m) => memberInSection(m, section)),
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

    const rows = allocateToTwoRows(section.people, section.title);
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
 * @param {(seat: {id:string,name:string,cuerda?:string}) => void} [props.onSeatClick]
 */
export default function ChoirSemicircle({
  members = [],
  attendanceByUserId = {},
  mode = "distribution",
  compact = false,
  showLegend = true,
  onSeatClick,
}) {
  const { seats, labels } = useMemo(
    () => buildSeats(members, attendanceByUserId, mode),
    [members, attendanceByUserId, mode]
  );

  const goingCount = seats.filter((s) => s.going).length;
  // Crop empty top/side space when compact (concert cards)
  const viewBox = compact ? "20 20 1060 690" : `0 0 ${VIEW_W} ${VIEW_H}`;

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
          <g
            key={seat.id}
            transform={`translate(${seat.x}, ${seat.y})`}
            className={onSeatClick ? "cursor-pointer" : undefined}
            role={onSeatClick ? "button" : undefined}
            tabIndex={onSeatClick ? 0 : undefined}
            onClick={onSeatClick ? () => onSeatClick(seat) : undefined}
            onKeyDown={
              onSeatClick
                ? (event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSeatClick(seat);
                    }
                  }
                : undefined
            }
          >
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
              fontSize="16"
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
              className="inline-block h-3 w-3 rounded-full"
              style={{
                background: `conic-gradient(${CHOIR_SECTIONS.filter(
                  (section) => !section.matchUnset
                )
                  .map(
                    (section, index, list) =>
                      `${section.color} ${(index / list.length) * 100}% ${
                        ((index + 1) / list.length) * 100
                      }%`
                  )
                  .join(", ")})`,
              }}
            />
            <span>Voy ({goingCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="inline-block h-3 w-3 rounded-full"
              style={{ backgroundColor: GREY }}
            />
            <span>No voy</span>
          </div>
        </div>
      )}
    </div>
  );
}
