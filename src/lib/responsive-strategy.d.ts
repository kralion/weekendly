export interface ViewportController {
  keyboard: () => number;
  destroy: () => void;
}

export interface ModalityController {
  destroy: () => void;
}

export function viewport(opts?: {
  root?: HTMLElement | null;
  threshold?: number;
}): ViewportController;

export function modality(opts?: { root?: HTMLElement | null }): ModalityController;

export function measure(
  el: Element,
  opts?: { min?: number; max?: number; name?: string; base?: number; test?: (el: Element) => boolean }
): { width: number; rem: string; query: string };

export function adapt(
  el: Element,
  points: Record<string, number>,
  opts?: {
    attr?: string;
    onChange?: (size: string) => void;
    animate?: boolean;
    root?: Element | Document;
    hysteresis?: number;
    keys?: string;
  }
): { size: string; destroy: () => void };

export function shift(
  root: Element,
  mutate: () => void,
  opts?: {
    duration?: number;
    easing?: string;
    keys?: string;
    fade?: boolean;
    arc?: boolean;
  }
): Animation[];

export function fluid(
  min: number,
  max: number,
  opts?: { from?: number; to?: number; unit?: "vw" | "cqi"; base?: number; precision?: number }
): string;
