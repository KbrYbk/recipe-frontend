import { prefersReducedMotion } from "./spring";

/** Короткий тактильный отклик на Android (Chrome); безопасно игнорируется там, где Vibration API недоступен. */
export function haptic(pattern: number | number[] = 10): void {
  if (prefersReducedMotion()) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // ignore
  }
}

/** Имитация броска кубика для «Удиви меня»: 4 затухающих отскока с лёгким рандомом пауз (~240 мс). */
export function hapticDiceRoll(): void {
  const jitter = (base: number, spread: number) => Math.max(15, Math.round(base + (Math.random() * 2 - 1) * spread));
  haptic([14, jitter(90, 15), 10, jitter(55, 10), 7, jitter(30, 8), 5]);
}
