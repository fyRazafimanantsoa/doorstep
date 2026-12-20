import type { ReactNode } from "react";

const INK = "#17130f";
const PAPER = "#f5efe4";
const CREAM = "#faf5ec";
const AMBER = "#e9a35c";
const GREEN = "#2f7a45";

function Sparkle({ x, y, s = 1, fill = AMBER }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <path
      d={`M${x} ${y - 6 * s}l${1.6 * s} ${4.4 * s} ${4.4 * s} ${1.6 * s}-${4.4 * s} ${1.6 * s}-${1.6 * s} ${4.4 * s}-${1.6 * s}-${4.4 * s}-${1.6 * s} ${4.4 * s}-${1.6 * s}Z`}
      fill={fill}
    />
  );
}

function ArtFrame({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 220 150" fill="none" className="h-full w-full" aria-hidden="true">
      <ellipse cx="110" cy="134" rx="82" ry="8" fill={INK} opacity="0.07" />
      <circle cx="110" cy="134" rx="82" ry="8" fill={INK} opacity="0.07" />
      <circle cx="110" cy="76" r="62" fill={PAPER} />
      <circle cx="110" cy="76" r="62" stroke={AMBER} strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="3 7" />
      {children}
    </svg>
  );
}

function Door({
  x = 0,
  y = 0,
  fill = AMBER,
}: {
  x?: number;
  y?: number;
  fill?: string;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        d="M76 122V50a12 12 0 0 1 12-12h44a12 12 0 0 1 12 12v72"
        stroke={INK}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <rect x="88" y="48" width="44" height="76" rx="5" fill={fill} />
      <rect x="88" y="48" width="44" height="76" rx="5" stroke={INK} strokeWidth="2.5" />
      <path d="M88 66h44M88 108h44" stroke={INK} strokeOpacity="0.22" strokeWidth="2" />
      <circle cx="123" cy="88" r="3.2" fill={INK} />
      <path d="M62 124h96" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

function CalendarCard({ x = 24, y = 44 }: { x?: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width="58" height="56" rx="9" fill={CREAM} stroke={INK} strokeWidth="2.5" />
      <path d="M0 15h58" stroke={INK} strokeWidth="2.5" />
      <rect x="12" y="-5" width="5" height="12" rx="2.5" fill={INK} />
      <rect x="41" y="-5" width="5" height="12" rx="2.5" fill={INK} />
      <circle cx="14" cy="29" r="3.2" fill={AMBER} />
      <circle cx="29" cy="29" r="3.2" fill={AMBER} />
      <circle cx="44" cy="29" r="3.2" fill={INK} opacity="0.22" />
      <circle cx="14" cy="42" r="3.2" fill={INK} opacity="0.22" />
      <circle cx="29" cy="42" r="3.2" fill={AMBER} />
    </g>
  );
}

function PersonBadge({ x = 28, y = 48 }: { x?: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width="64" height="54" rx="12" fill={CREAM} stroke={INK} strokeWidth="2.5" />
      <circle cx="20" cy="20" r="8" fill={AMBER} stroke={INK} strokeWidth="2" />
      <path d="M6 44c0-9 6-14 14-14s14 5 14 14" fill={AMBER} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M40 20h14M40 28h10M40 36h14" stroke={INK} strokeOpacity="0.3" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  );
}

function AvatarBubble({ x = 148, y = 42 }: { x?: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cx="22" cy="22" r="22" fill={CREAM} stroke={INK} strokeWidth="2.5" />
      <circle cx="22" cy="17" r="7" fill={AMBER} stroke={INK} strokeWidth="2" />
      <path d="M9 38c1.5-8 6.5-11 13-11" fill={AMBER} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    </g>
  );
}

export type IllustrationKind =
  | "bookings"
  | "clients"
  | "income"
  | "search"
  | "not-found"
  | "success"
  | "settings";

export function Illustration({
  kind,
  className = "h-full w-full",
}: {
  kind: IllustrationKind;
  className?: string;
}) {
  if (kind === "bookings") {
    return (
      <ArtFrame>
        <Door x={16} />
        <CalendarCard />
        <Sparkle x={178} y={48} />
        <Sparkle x={40} y={30} s={0.7} fill={INK} />
        <circle cx="168" cy="98" r="4" fill={AMBER} opacity="0.7" />
      </ArtFrame>
    );
  }

  if (kind === "clients") {
    return (
      <ArtFrame>
        <Door x={16} />
        <PersonBadge />
        <AvatarBubble />
        <Sparkle x={188} y={96} s={0.8} />
        <Sparkle x={40} y={28} s={0.7} fill={INK} />
      </ArtFrame>
    );
  }

  if (kind === "income") {
    return (
      <ArtFrame>
        <Door x={16} />
        <g transform="translate(22 40)">
          <rect width="62" height="62" rx="12" fill={CREAM} stroke={INK} strokeWidth="2.5" />
          <rect x="12" y="36" width="9" height="14" rx="2.5" fill={INK} opacity="0.22" />
          <rect x="26" y="27" width="9" height="23" rx="2.5" fill={AMBER} />
          <rect x="40" y="16" width="9" height="34" rx="2.5" fill={INK} />
        </g>
        <g transform="translate(152 48)">
          <circle cx="18" cy="18" r="18" fill={AMBER} stroke={INK} strokeWidth="2" />
          <circle cx="18" cy="18" r="10" stroke={INK} strokeWidth="2" strokeDasharray="2.5 4" />
        </g>
        <Sparkle x={184} y={104} s={0.8} />
      </ArtFrame>
    );
  }

  if (kind === "search") {
    return (
      <ArtFrame>
        <Door x={34} />
        <g transform="translate(24 44)">
          <circle cx="24" cy="24" r="24" fill={CREAM} stroke={INK} strokeWidth="3" />
          <circle cx="24" cy="24" r="11" fill={AMBER} opacity="0.4" />
          <path d="M42 42l16 16" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
        </g>
        <Sparkle x={182} y={44} s={0.8} />
      </ArtFrame>
    );
  }

  if (kind === "not-found") {
    return (
      <ArtFrame>
        <path
          d="M80 122V52a12 12 0 0 1 12-12h36a12 12 0 0 1 12 12v70"
          stroke={INK}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="5 8"
        />
        <path d="M62 124h96" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <circle cx="110" cy="84" r="19" fill={AMBER} stroke={INK} strokeWidth="2.5" />
        <text
          x="110"
          y="92"
          textAnchor="middle"
          fontFamily="'Bricolage Grotesque', ui-sans-serif, sans-serif"
          fontSize="24"
          fontWeight="700"
          fill={INK}
        >
          ?
        </text>
        <Sparkle x={62} y={40} s={0.8} />
        <Sparkle x={162} y={46} s={0.6} fill={INK} />
        <circle cx="160" cy="104" r="4" fill={AMBER} opacity="0.7" />
      </ArtFrame>
    );
  }

  if (kind === "success") {
    return (
      <ArtFrame>
        <g opacity="0.9">
          <path d="M74 34l-8-10M110 26V12M146 34l8-10" stroke={AMBER} strokeWidth="3" strokeLinecap="round" />
        </g>
        <Door x={0} />
        <g transform="translate(144 42)">
          <circle cx="20" cy="20" r="20" fill={GREEN} stroke={CREAM} strokeWidth="3" />
          <path d="M12 20.5l5.5 5.5L28.5 14.5" stroke={CREAM} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <Sparkle x={48} y={44} s={0.9} />
        <Sparkle x={182} y={96} s={0.8} />
        <circle cx="42" cy="100" r="4" fill={GREEN} opacity="0.6" />
        <circle cx="168" cy="116" r="3.5" fill={AMBER} />
      </ArtFrame>
    );
  }

  // settings: a door with a small widget card
  return (
    <ArtFrame>
      <Door x={16} />
      <g transform="translate(22 46)">
        <rect width="62" height="50" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.5" />
        <path d="M20 14l4 10 10 4-10 4-4 10-4-10-10-4 10-4 4-10Z" fill={AMBER} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M40 20h14M40 28h10M14 41h36" stroke={INK} strokeOpacity="0.3" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <Sparkle x={182} y={48} s={0.8} />
      <circle cx="170" cy="100" r="4" fill={AMBER} opacity="0.7" />
    </ArtFrame>
  );
}

/** Small flat door for the sidebar card. No sparkles, fills or glow. */
export function SidebarArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 208 76" fill="none" className={className} aria-hidden="true">
      <path d="M10 64h188" stroke="#faf5ec" strokeOpacity="0.16" strokeWidth="1.5" strokeLinecap="round" />
      <g transform="translate(88 12)">
        <path
          d="M4 48V14a7 7 0 0 1 7-7h18a7 7 0 0 1 7 7v34"
          stroke="#faf5ec"
          strokeOpacity="0.7"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path d="M4 48h32" stroke="#faf5ec" strokeOpacity="0.7" strokeWidth="2" strokeLinecap="round" />
        <circle cx="27" cy="29" r="2" fill="#e9a35c" />
      </g>
    </svg>
  );
}

type ServiceKind =
  | "scissors"
  | "tooth"
  | "sparkle"
  | "wrench"
  | "book"
  | "paw"
  | "car"
  | "leaf"
  | "tag";

const SERVICE_PATHS: Record<ServiceKind, ReactNode> = {
  scissors: (
    <>
      <circle cx="6" cy="6.5" r="2.6" />
      <circle cx="6" cy="17.5" r="2.6" />
      <path d="M8.2 8L20 18M8.2 16L20 6" />
    </>
  ),
  tooth: (
    <path d="M12 5.2c-2-1.4-7-1.6-7 3.3 0 3.4 1.6 5 2.2 8 .5 2.6 1 4.5 2.5 4.5 1.6 0 1.3-4 2.3-4s.7 4 2.3 4c1.5 0 1.3-4 2.3 4c1.5 0 2-1.9 2.5-4.5.6-3 2.2-4.6 2.2-8 0-4.9-5-4.7-7-3.3Z" />
  ),
  tooth: (
    <path d="M12 5.2c-2-1.4-7-1.6-7 3.3 0 3.4 1.6 5 2.2 8 .5 2.6 1 4.5 2.5 4.5 1.6 0 1.3-4 2.3-4s.7 4 2.3 4c1.5 0 2-1.9 2.5-4.5.6-3 2.2-4.6 2.2-8 0-4.9-5-4.7-7-3.3Z" />
  ),
  sparkle: (
    <path d="M12 3l2 5.8 5.8 2-5.8 2L12 19l-2-6.2L4 10.8l6-2L12 3ZM18.5 16l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-.8-2.2-.8 2.2-.8" />
  ),
  wrench: (
    <path d="M14.5 6.5a4.2 4.2 0 0 0-5.4 5.4L4 17l3 3 5.1-5.1a4.2 4.2 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6Z" />
  ),
  book: (
    <>
      <path d="M4 5.5A2 2 0 0 1 6 3.5h13V19H6a2 2 0 0 0-2 2V5.5Z" />
      <path d="M4 21a2 2 0 0 0 2 2h13v-4M8 8h7M8 11.5h5" />
    </>
  ),
  paw: (
    <>
      <ellipse cx="6.2" cy="10" rx="2" ry="2.6" />
      <ellipse cx="10" cy="6.2" rx="2" ry="2.6" />
      <ellipse cx="14.4" cy="6.4" rx="2" ry="2.6" />
      <ellipse cx="18" cy="10.2" rx="2" ry="2.6" />
      <path d="M12.2 11.5c2.6 0 5.3 3 5.3 5.6 0 1.8-1.4 2.7-3 2.7-1 0-1.6-.5-2.3-.5s-1.3.5-2.3.5c-1.6 0-3-.9-3-2.7 0-2.6 2.7-5.6 5.3-5.6Z" />
  ),
  book: (
    <>
      <path d="M4 5.5A2 2 0 0 1 6 3.5h13V19H6a2 2 0 0 0-2 2V5.5Z" />
      <path d="M4 21a2 2 0 0 0 2 2h13v-4M8 8h7M8 11.5h5" />
    </>
  ),
  paw: (
    <>
      <ellipse cx="6.2" cy="10" rx="2" ry="2.6" />
      <ellipse cx="10" cy="6.2" rx="2" ry="2.6" />
      <ellipse cx="14.4" cy="6.4" rx="2" ry="2.6" />
      <ellipse cx="18" cy="10.2" rx="2" ry="2.6" />
      <path d="M12.2 11.5c2.6 0 5.3 3 5.3 5.6 0 1.8-1.4 2.7-3 2.7-1 0-1.6-.5-2.3-.5s-1.3.5-2.3.5c-1.6 0-3-.9-3-2.7 0-2.6 2.7-5.6 5.3-5.6Z" />
  ),
  car: (
    <>
      <path d="M4 13l1.6-4.4A2 2 0 0 1 7.5 7h9a2 2 0 0 1 1.9 1.6L20 13v5h-2.5v-1.5h-11V18H4v-5Z" />
      <path d="M4.5 13h15" />
      <circle cx="7.8" cy="15.2" r="1" fill="currentColor" stroke="none" />
      <circle cx="16.2" cy="15.2" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  leaf: (
    <>
      <path d="M19.5 4.5C11 4.5 5 8.6 5 14.4c0 2.1 1.6 4.6 4.6 4.6c5.9 0 9.9-6 9.9-14.5Z" />
      <path d="M4.5 19.5c2.5-4.5 6-7.5 10.5-10" />
    </>
  ),
  tag: (
    <>
      <path d="M3 12V4h8l9 9-8 8-9-9Z" />
      <circle cx="7.5" cy="8.5" r="1" />
    </>
  ),
};

function serviceKind(name: string): ServiceKind {
  const lower = name.toLowerCase();
  if (/(hair|cut|barber|beard|shave|salon|trim|braid|weave|makeup|nail|brow)/.test(lower)) return "scissors";
  if (/(dent|tooth|teeth|ortho)/.test(lower)) return "tooth";
  if (/(clean|wash|detail|laundry|tidy)/.test(lower)) return "sparkle";
  if (/(repair|fix|plumb|electric|roof|build|handy|install|lock|paint|garden)/.test(lower)) return "wrench";
  if (/(law|legal|consult|advice|tax|account|coach|tutor|lesson|class|train)/.test(lower)) return "book";
  if (/(pet|dog|cat|groom|vet)/.test(lower)) return "paw";
  if (/(car|auto|tyre|tire|mechanic|wash|drive)/.test(lower)) return "car";
  if (/(massage|spa|yoga|wellness|therap|beauty|facial|skin|health)/.test(lower)) return "leaf";
  return "tag";
}

export function ServiceIcon({
  name,
  className = "h-4 w-4",
}: {
  name: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {SERVICE_PATHS[serviceKind(name)]}
    </svg>
  );
}
