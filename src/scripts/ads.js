// Yandex Context JS — загружаем один раз, строго один экземпляр
(function () {
  var s = document.createElement("script");
  s.src = "https://yandex.ru/ads/system/context.js";
  s.async = true;
  document.head.appendChild(s);
})();

window.initAdSlot = function (containerId, id, isFeed, refreshInterval) {
  // Защита от повторного рендера этого же экземпляра
  var _rendered = false;
  var _adRefreshTriggered = false;

  function renderAd() {
    var container = document.getElementById(containerId);
    if (!container) return;

    // Если контейнер уже содержит рекламу или процесс рендеринга
    if (container.children.length > 0 || container.dataset.rendering === "true") return;

    // Уже успешно отрендили — не повторяем
    if (_rendered && !_adRefreshTriggered) return;

    container.dataset.rendering = "true";

    window.yaContextCb = window.yaContextCb || [];
    window.yaContextCb.push(function () {
      try {
        var isFeedBlock = isFeed === true || isFeed === "true";
        if (isFeedBlock && typeof window.Ya.Context.AdvManager.renderFeed === "function") {
          window.Ya.Context.AdvManager.renderFeed({ blockId: id, renderTo: containerId });
        } else {
          window.Ya.Context.AdvManager.render({ blockId: id, renderTo: containerId, async: true });
        }
        _rendered = true;
        _adRefreshTriggered = false;
      } catch (e) {
        console.error("Yandex Ad Render Error [" + id + "]:", e);
        container.dataset.rendering = "false";
        _rendered = false;
      }
    });
  }

  function startAdRefresh() {
    if (refreshInterval && refreshInterval > 0) {
      setInterval(function () {
        var container = document.getElementById(containerId);
        if (_rendered && container && container.children.length > 0) {
          _adRefreshTriggered = true;
          container.innerHTML = "";
          container.dataset.rendering = "false";
          _rendered = false;
          renderAd();
        }
      }, refreshInterval * 1000);
    }
  }

  var fallbackTimer = setTimeout(function () {
    var container = document.getElementById(containerId);
    if (container && container.children.length === 0 && container.dataset.rendering !== "true") {
      renderAd();
    }
  }, 3000);

  // IntersectionObserver для ленивой загрузки
  var observer = null;
  try {
    observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            clearTimeout(fallbackTimer);
            renderAd();
            if (refreshInterval && refreshInterval > 0) {
              startAdRefresh();
            }
            observer.unobserve(entry.target);
          }
        });
      },
      {
        rootMargin: "200px",
      },
    );
  } catch (e) {
    // Fallback для старых браузеров — рендерим сразу
    clearTimeout(fallbackTimer);
    renderAd();
    if (refreshInterval && refreshInterval > 0) {
      startAdRefresh();
    }
  }

  if (observer) {
    var el = document.getElementById(containerId);
    if (el) {
      observer.observe(el);
    }
  }
};

// Запускаем инициализацию, когда DOM готов
(function () {
  function run() {
    document.querySelectorAll("[data-ad-slot]").forEach(function (el) {
      window.initAdSlot(el.id, el.dataset.adSlot, el.dataset.adFeed, parseInt(el.dataset.adRefresh || "0", 10));
    });
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", run) : run();
})();

// Fullscreen и FloorAd
(function () {
  var configEl = document.getElementById("ya-global-ads");
  if (!configEl) return;

  var fullscreenId = configEl.dataset.fullscreen;
  var floorId = configEl.dataset.floor;

  var fullscreenDesktopId = configEl.dataset.fullscreenDesktop;
  var floorDesktopId = configEl.dataset.floorDesktop;
  var topId = configEl.dataset.top;
  var inImageId = configEl.dataset.inImage;
  var inImageClass = configEl.dataset.inImageClass || "image-zoom";
  var inImageLimit = parseInt(configEl.dataset.inImageLimit || "2", 10);

  window.yaContextCb = window.yaContextCb || [];
  window.yaContextCb.push(function () {
    // Платформу определяет сам Яндекс: у десктопа и мобильной версии отдельные блоки
    var platform = "touch";
    try {
      if (window.Ya.Context.AdvManager.getPlatform() === "desktop") platform = "desktop";
    } catch (e) {}

    var fsId = platform === "desktop" ? fullscreenDesktopId : fullscreenId;
    var flId = platform === "desktop" ? floorDesktopId : floorId;
    // На широких экранах уже висят боковые баннеры - Floor Ad там не показываем, чтобы не наслаивался
    try {
      if (platform === "desktop" && window.matchMedia("(min-width: 1480px)").matches) flId = null;
    } catch (e) {}

    if (fsId) {
      try {
        window.Ya.Context.AdvManager.render({ blockId: fsId, type: "fullscreen", platform: platform });
      } catch (e) {}
    }

    // Прилипающие блоки (Floor Ad, Top Ad) ждут, пока закроется плашка про cookie, чтобы не лежать друг на друге
    var renderSticky = function () {
      if (flId) {
        try {
          window.Ya.Context.AdvManager.render({ blockId: flId, type: "floorAd", platform: platform });
        } catch (e) {}
      }
      // Top Ad - только мобильная версия
      if (topId && platform !== "desktop") {
        try {
          window.Ya.Context.AdvManager.render({ blockId: topId, type: "topAd" });
        } catch (e) {}
      }
    };
    var cookiePending = false;
    try {
      cookiePending = !!document.getElementById("cookie-banner") && localStorage.getItem("swageda:cookie-accepted") !== "true" && localStorage.getItem("swageda:cookie-consent") !== "accepted";
    } catch (e) {}
    if (!cookiePending) {
      renderSticky();
    } else {
      var stickyDone = false;
      var stickyOnce = function () {
        if (stickyDone) return;
        stickyDone = true;
        renderSticky();
      };
      window.addEventListener("swageda:cookie-banner-closed", stickyOnce, { once: true });
      window.setTimeout(stickyOnce, 25000);
    }
  });

  // In-Image: стандартный код Яндекса, реклама поверх фото рецепта (не больше inImageLimit на страницу)
  if (inImageId) {
    var renderInImageAd = function (imageId) {
      return new Promise(function (resolve, reject) {
        window.yaContextCb.push(function () {
          window.Ya.Context.AdvManager.render({
            renderTo: imageId,
            blockId: inImageId,
            type: "inImage",
            onRender: resolve,
            onError: reject,
            altCallback: reject,
          });
        });
      });
    };
    var renderInImage = function (counter, images) {
      if (counter <= 0 || !images.length) return;
      var image = images.shift();
      if (!image.id) image.id = "yandex_rtb_" + inImageId + "-" + Math.random().toString(16).slice(2);
      var go = function () {
        renderInImageAd(image.id)
          .then(function () {
            renderInImage(counter - 1, images);
          })
          .catch(function () {
            renderInImage(counter, images);
          });
      };
      if (image.tagName === "IMG" && !image.complete) {
        image.addEventListener("load", go, { once: true });
      } else {
        go();
      }
    };
    var startInImage = function () {
      // Главное фото рецепта не занимаем - реклама только на фото шагов
      renderInImage(inImageLimit, Array.prototype.slice.call(document.querySelectorAll("." + inImageClass + ":not([data-no-in-image])")));
    };
    if (document.readyState === "complete") startInImage();
    else window.addEventListener("load", startInImage, { once: true });
  }
})();
