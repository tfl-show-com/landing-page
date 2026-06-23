(function () {
  'use strict';

  var WIDGET_SCRIPT_ID = 'agentix-widget-script';
  var WIDGET_CONTAINER_SELECTOR = '.form-card';

  function normalizeLang(lng) {
    return lng && String(lng).startsWith('es') ? 'es' : 'en';
  }

  function applyTranslations() {
    if (!window.i18next) return;

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (key) el.textContent = i18next.t(key);
    });

    document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-html');
      if (key) el.innerHTML = i18next.t(key);
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-placeholder');
      if (key) el.placeholder = i18next.t(key);
    });

    document.querySelectorAll('[data-i18n-attr]').forEach(function (el) {
      var spec = el.getAttribute('data-i18n-attr');
      if (!spec) return;
      spec.split(',').forEach(function (pair) {
        var parts = pair.split(':');
        var attr = parts[0].trim();
        var key = parts[1].trim();
        el.setAttribute(attr, i18next.t(key));
      });
    });

    updateMeta();
    updateLangSwitcher();
  }

  function updateMeta() {
    document.title = i18next.t('meta.title');
    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', i18next.t('meta.description'));
    document.documentElement.lang = normalizeLang(i18next.language);
  }

  function updateLangSwitcher() {
    var current = normalizeLang(i18next.language);
    document.querySelectorAll('[data-set-lang]').forEach(function (btn) {
      var lang = btn.getAttribute('data-set-lang');
      btn.classList.toggle('is-active', lang === current);
    });
  }

  function syncWidgetLang() {
    var script = document.getElementById(WIDGET_SCRIPT_ID);
    if (!script) return;

    var lang = normalizeLang(i18next.language);
    if (script.getAttribute('data-lang') === lang) return;

    var container = script.closest(WIDGET_CONTAINER_SELECTOR);
    if (!container) return;

    var scriptSrc = script.src || script.getAttribute('src') || 'https://voice-dev.agentixvanguard.com/widget.js';
    var formFine = container.querySelector('.form-fine');

    Array.from(container.children).forEach(function (child) {
      if (
        child.id !== WIDGET_SCRIPT_ID &&
        !child.classList.contains('form-fine') &&
        !child.classList.contains('social-proof-bar')
      ) {
        child.remove();
      }
    });

    script.remove();

    var newScript = document.createElement('script');
    newScript.id = WIDGET_SCRIPT_ID;
    newScript.src = scriptSrc;
    newScript.setAttribute('data-tenant', 'tfl-show');
    newScript.setAttribute('data-mode', 'card');
    newScript.setAttribute('data-lang', lang);
    newScript.setAttribute('data-endpoint', 'https://voice-dev.agentixvanguard.com/lead');
    newScript.setAttribute('data-config-url', 'https://voice-dev.agentixvanguard.com/widget/config?tenant=tfl-show');

    if (formFine) {
      container.insertBefore(newScript, formFine);
    } else {
      container.appendChild(newScript);
    }
  }

  function bindLangSwitcher() {
    document.querySelectorAll('[data-set-lang]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var lang = btn.getAttribute('data-set-lang');
        if (lang) i18next.changeLanguage(lang);
      });
    });
  }

  function initI18n() {
    Promise.all([
      fetch('locales/en.json').then(function (r) { return r.json(); }),
      fetch('locales/es.json').then(function (r) { return r.json(); }),
    ]).then(function (locales) {
      return i18next
        .use(i18nextBrowserLanguageDetector)
        .init({
          resources: {
            en: { translation: locales[0] },
            es: { translation: locales[1] },
          },
          supportedLngs: ['en', 'es'],
          fallbackLng: 'en',
          interpolation: { escapeValue: false },
          detection: {
            order: ['localStorage', 'navigator'],
            caches: ['localStorage'],
            lookupLocalStorage: 'i18nextLng',
          },
        });
    }).then(function () {
      applyTranslations();
      bindLangSwitcher();
      syncWidgetLang();

      i18next.on('languageChanged', function () {
        applyTranslations();
        syncWidgetLang();
      });

      window.tflI18nReady = true;
      document.dispatchEvent(new CustomEvent('tflI18nReady'));
    }).catch(function (err) {
      console.error('i18n init failed:', err);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initI18n);
  } else {
    initI18n();
  }
})();
