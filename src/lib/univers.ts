/**
 * The visitor picks the light or the dark theme with the sun / moon switch in the header.
 * It changes colours only: photos and catalogue are the same in both.
 * The values keep their first names ("femme" = light, "homme" = dark) because the cookie
 * and the theme settings already store them.
 */
export type Univers = "femme" | "homme";

export const UNIVERS_COOKIE = "univers";

export const UNIVERS_OPTIONS: { value: Univers; label: string }[] = [
  { value: "femme", label: "Thème clair" },
  { value: "homme", label: "Thème sombre" },
];

export function parseUnivers(value: unknown): Univers {
  return value === "homme" ? "homme" : "femme";
}
