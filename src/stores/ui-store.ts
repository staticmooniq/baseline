import { create } from "zustand";

export type ThemeMode = "dark" | "light";
export type AccentPreset = "cobalt" | "emerald" | "amber" | "violet" | "rose";

export interface TutorPageContext {
  lessonSlug?: string;
  symbol?: string;
  portfolioId?: string;
  blueprintId?: string;
}

interface UiState {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  accent: AccentPreset;
  setAccent: (accent: AccentPreset) => void;
  smoothMotion: boolean;
  setSmoothMotion: (enabled: boolean) => void;
  tutorOpen: boolean;
  setTutorOpen: (open: boolean) => void;
  tutorContext: TutorPageContext;
  setTutorContext: (ctx: TutorPageContext) => void;
  tourOpen: boolean;
  setTourOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  theme: "dark",
  setTheme: (theme) => set({ theme }),
  accent: "emerald",
  setAccent: (accent) => set({ accent }),
  smoothMotion: true,
  setSmoothMotion: (smoothMotion) => set({ smoothMotion }),
  tutorOpen: false,
  setTutorOpen: (tutorOpen) => set({ tutorOpen }),
  tutorContext: {},
  setTutorContext: (tutorContext) => set({ tutorContext }),
  tourOpen: false,
  setTourOpen: (tourOpen) => set({ tourOpen }),
}));
