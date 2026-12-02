/**
 * Баннер о cookie (src/components/shared/CookieConsent.astro): показывается, пока не нажато «Принято!», не пролистана страница или не прошло 15 секунд.
 * На загрузку Яндекс Метрики не влияет — она подключается сразу inline-скриптом в <head> (src/layouts/Layout.astro).
 */
import { readString, writeString } from "../lib/client/storage";
import { COOKIE_ACCEPTED_KEY, isCookieBannerAccepted } from "../lib/cookieBanner";

function init(): void {
  const banner = document.getElementById("cookie-banner");
  if (!banner || isCookieBannerAccepted(readString)) return;

  requestAnimationFrame(() => banner.classList.remove("hidden", "translate-y-10", "opacity-0"));

  let closed = false;
  const close = (): void => {
    if (closed) return;
    closed = true;
    window.removeEventListener("scroll", onScroll);
    window.clearTimeout(timer);
    writeString(COOKIE_ACCEPTED_KEY, "true");
    banner.classList.add("translate-y-10", "opacity-0");
    window.setTimeout(() => banner.remove(), 500);
    // Прилипающая реклама (src/scripts/ads.js) ждёт этого события, чтобы не лечь поверх плашки
    window.dispatchEvent(new Event("swageda:cookie-banner-closed"));
  };

  // В тексте плашки сказано «оставаясь с нами, вы соглашаетесь»: если человек листает дальше
  // или провёл на странице 15 секунд, плашка закрывается сама.
  const onScroll = (): void => {
    if (window.scrollY > 400) close();
  };
  const timer = window.setTimeout(close, 15000);
  window.addEventListener("scroll", onScroll, { passive: true });

  banner.querySelector("[data-consent-accept]")?.addEventListener("click", close, { once: true });
}

init();
