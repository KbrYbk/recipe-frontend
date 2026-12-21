/**
 * Нативные кросс-документные View Transitions (@view-transition { navigation: auto }):
 * динамически назначаем view-transition-name: recipe-hero только на ту карточку,
 * по которой кликнули (или с которой вернулись), чтобы не было дубликатов имён на странице.
 */

type NavigationActivationLike = {
  from?: { url?: string | null } | null;
};

type PageRevealEventLike = Event & {
  viewTransition?: { finished: Promise<void> } | null;
};

const VT_NAME = "recipe-hero";

function clearActiveHero(): void {
  document.querySelectorAll<HTMLElement>("[data-vt-active]").forEach((el) => {
    el.style.viewTransitionName = "";
    delete el.dataset.vtActive;
  });
}

function markCardImage(img: HTMLElement | null): void {
  if (!img) return;
  clearActiveHero();
  img.style.viewTransitionName = VT_NAME;
  img.dataset.vtActive = "1";
}

function findCardImageByPath(pathname: string): HTMLElement | null {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  const links = document.querySelectorAll<HTMLAnchorElement>("[data-recipe-card] a[href]");
  for (const link of links) {
    try {
      const linkPath = new URL(link.href, location.origin).pathname.replace(/\/+$/, "") || "/";
      if (linkPath === normalized) {
        return link.closest("[data-recipe-card]")?.querySelector<HTMLElement>("[data-recipe-card-img]") ?? null;
      }
    } catch {
      // ignore invalid href
    }
  }
  return null;
}

// 1) Прямой переход: карточка рецепта → страница рецепта
document.addEventListener("click", (e) => {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  const target = e.target as Element | null;
  const link = target?.closest?.("[data-recipe-card] a[href]") as HTMLAnchorElement | null;
  if (!link || link.hostname !== location.hostname || link.target === "_blank") return;
  const card = link.closest("[data-recipe-card]");
  const img = card?.querySelector<HTMLElement>("[data-recipe-card-img]") ?? null;
  markCardImage(img);
});

// 2) Обратный переход: страница рецепта → каталог/главная (морфинг фото обратно в карточку)
window.addEventListener("pagereveal", (event) => {
  const e = event as PageRevealEventLike;
  if (!e.viewTransition) return;
  // На самой странице рецепта уже есть статический data-recipe-hero-photo — дублировать нельзя.
  if (document.querySelector("[data-recipe-hero-photo]")) return;

  const nav = (window as unknown as { navigation?: { activation?: NavigationActivationLike } }).navigation;
  const fromUrl = nav?.activation?.from?.url;
  if (!fromUrl) return;

  try {
    const from = new URL(fromUrl);
    if (from.origin !== location.origin) return;
    const img = findCardImageByPath(from.pathname);
    if (!img) return;
    markCardImage(img);
    e.viewTransition.finished.finally(clearActiveHero);
  } catch {
    // ignore
  }
});

// Страховка при возврате из BFCache
window.addEventListener("pageshow", clearActiveHero);
