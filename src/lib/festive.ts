/**
 * Новогоднее оформление сайта: гирлянда в шапке, колпак на логотипе, снег на главной, блок «К Новому году».
 * Включается само с 10 декабря по 15 января включительно (по московскому времени), правки кода не нужны.
 * Вне дат его можно посмотреть по параметру `?ny-yes` в адресе любой страницы (только эта страница, без cookie).
 */

/** Москва: UTC+3 круглый год. */
const MSK_OFFSET_MS = 3 * 60 * 60 * 1000;

/** Сезон: с 10 декабря по 15 января включительно (решение владельца 2026-12-09). */
const START = { month: 12, day: 10 };
const END = { month: 1, day: 15 };

export function isFestiveSeason(now: Date = new Date()): boolean {
  const msk = new Date(now.getTime() + MSK_OFFSET_MS);
  const month = msk.getUTCMonth() + 1;
  const day = msk.getUTCDate();
  if (month === START.month) return day >= START.day;
  if (month === END.month) return day <= END.day;
  return false;
}

/** Параметр адреса для принудительного показа вне дат: `/?ny-yes`. */
export const FESTIVE_FORCE_PARAM = "ny-yes";

/**
 * Включено ли оформление. Порядок: FESTIVE=off в .env (выключено всегда) → параметр `?ny-yes` или FESTIVE=on → даты.
 */
export function festiveEnabled(override: "on" | "off" | null, now: Date = new Date(), params?: URLSearchParams): boolean {
  if (override === "off") return false;
  if (override === "on" || params?.has(FESTIVE_FORCE_PARAM)) return true;
  return isFestiveSeason(now);
}

/** Ссылки блока «К Новому году» на главной. */
export const FESTIVE_LINKS = [
  { href: "/salaty-na-novyy-god", title: "Салаты на Новый год", note: "Оливье, шуба и новые идеи к столу", icon: "lucide:salad" },
  { href: "/salaty-prazdnichnye", title: "Праздничные салаты", note: "Нарядные салаты для гостей", icon: "lucide:utensils-crossed" },
  { href: "/novogodnie-recepty", title: "Новогодние рецепты", note: "Закуски, горячее и десерты", icon: "lucide:tree-pine" },
] as const;

/** Детерминированный генератор (одинаковый снег при каждом рендере, без расхождений в кэше). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Snowflake {
  /** Позиция по горизонтали, % ширины. */
  left: number;
  /** Диаметр, px. */
  size: number;
  /** Время падения, с. */
  duration: number;
  /** Задержка (отрицательная: снег уже идёт при загрузке), с. */
  delay: number;
  /** Амплитуда покачивания, px. */
  sway: number;
  /** Непрозрачность 0..1 (дальние снежинки мельче и бледнее). */
  opacity: number;
  /** Положение при reduced-motion, % высоты. */
  rest: number;
}

export function makeSnowflakes(count: number, seed = 2027): Snowflake[] {
  const rnd = mulberry32(seed);
  const round = (v: number, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
  return Array.from({ length: count }, (_, i) => {
    const depth = rnd(); // 0 — далеко, 1 — близко
    const duration = round(9 + (1 - depth) * 9 + rnd() * 3, 1);
    return {
      // Равномерно по ширине с небольшим разбросом, чтобы не было пустых полос
      left: round(((i + 0.2 + rnd() * 0.6) / count) * 100),
      size: round(2.5 + depth * 3.5, 1),
      duration,
      delay: -round(rnd() * duration, 1),
      sway: Math.round(4 + rnd() * 10),
      opacity: round(0.45 + depth * 0.5),
      rest: Math.round(5 + rnd() * 90),
    };
  });
}
