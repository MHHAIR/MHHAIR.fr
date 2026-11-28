/* The academy's logo in the admin, in place of Payload's own mark. */

const size = { width: 28, height: 28 } as const;

/** Small mark at the top of the side menu and in the breadcrumb. Black in light mode, white in dark. */
export function Icon() {
  return (
    <span style={{ display: "inline-flex", ...size }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- small local files, both themes */}
      <img src="/images/logo-noir.png" alt="MHHair" {...size} className="mh-brand mh-brand--light" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/logo-blanc.png" alt="MHHair" {...size} className="mh-brand mh-brand--dark" />
    </span>
  );
}

/** Larger version, shown on the screens Payload draws before the admin itself. */
export function Logo() {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 12 }}>
      <Icon />
      <span style={{ fontFamily: "var(--font-serif)", fontSize: 22, fontWeight: 600 }}>MHHair</span>
    </span>
  );
}
