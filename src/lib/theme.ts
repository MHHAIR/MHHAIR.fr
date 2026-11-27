/**
 * Theme tokens. Components never hold a colour: everything goes through the CSS
 * variables generated here, so changing the theme is a data change, not a code change.
 */
import type { Univers } from "./univers";

export type ThemeTokens = {
  canvas: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  accentInk: string;
  accentSoft: string;
  inverse: string;
  inverseInk: string;
};

export type ThemePreset = "signature" | "nuit" | "studio";
export type ThemeRadius = "net" | "doux" | "rond";

export const PRESETS: Record<ThemePreset, { label: string; tokens: ThemeTokens }> = {
  signature: {
    label: "Signature (crème et caramel)",
    tokens: {
      canvas: "#f8f1e7",
      surface: "#efe3d3",
      ink: "#1d1410",
      muted: "#6b5a4d",
      accent: "#a8551f",
      accentInk: "#ffffff",
      accentSoft: "#dfa272",
      inverse: "#17110e",
      inverseInk: "#f5ebde",
    },
  },
  nuit: {
    label: "Nuit (espresso)",
    tokens: {
      canvas: "#15100d",
      surface: "#221913",
      ink: "#f5ebde",
      muted: "#b9a796",
      accent: "#dd9558",
      accentInk: "#15100d",
      accentSoft: "#dd9558",
      inverse: "#0c0907",
      inverseInk: "#f5ebde",
    },
  },
  studio: {
    label: "Studio (blanc et noir)",
    tokens: {
      canvas: "#ffffff",
      surface: "#f2efeb",
      ink: "#111111",
      muted: "#5c5753",
      accent: "#b3401b",
      accentInk: "#ffffff",
      accentSoft: "#e59a78",
      inverse: "#111111",
      inverseInk: "#f7f4f0",
    },
  },
};

const RADII: Record<ThemeRadius, string> = { net: "4px", doux: "14px", rond: "24px" };

/** Relative luminance (WCAG), used to pick a readable text colour on a custom accent. */
function luminance(hexColor: string) {
  const channels = [1, 3, 5].map((start) => {
    const value = parseInt(hexColor.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (channels[0] ?? 0) + 0.7152 * (channels[1] ?? 0) + 0.0722 * (channels[2] ?? 0);
}

export type ThemeSettings = {
  preset?: ThemePreset | null;
  presetHomme?: ThemePreset | null;
  accent?: string | null;
  radius?: ThemeRadius | null;
};

/** Each look has its own preset: `preset` for Femme, `presetHomme` for Homme. */
export function activePreset(settings: ThemeSettings | null | undefined, univers: Univers): ThemePreset {
  const chosen = univers === "homme" ? (settings?.presetHomme ?? "nuit") : (settings?.preset ?? "signature");
  return chosen in PRESETS ? chosen : "signature";
}

export function themeVariables(
  settings: ThemeSettings | null | undefined,
  univers: Univers = "femme",
): Record<string, string> {
  const tokens = { ...PRESETS[activePreset(settings, univers)].tokens };

  // The custom accent was picked against the Femme preset, so it only applies there.
  if (univers === "femme" && settings?.accent && /^#[0-9a-fA-F]{6}$/.test(settings.accent)) {
    tokens.accent = settings.accent;
    tokens.accentInk = luminance(settings.accent) > 0.4 ? "#15100d" : "#ffffff";
  }

  return {
    "--c-canvas": tokens.canvas,
    "--c-surface": tokens.surface,
    "--c-ink": tokens.ink,
    "--c-muted": tokens.muted,
    "--c-accent": tokens.accent,
    "--c-accent-ink": tokens.accentInk,
    "--c-accent-soft": tokens.accentSoft,
    "--c-inverse": tokens.inverse,
    "--c-inverse-ink": tokens.inverseInk,
    "--radius": RADII[settings?.radius ?? "doux"] ?? RADII.doux,
  };
}
