/* Chick on Road — i18n engine
   - Detects browser language on first visit
   - Loads /locales/<lang>.json
   - Applies strings via data-i18n / data-i18n-attr without a page reload
   - Falls back to English for any missing key
*/
(function(){
  "use strict";

  var SUPPORTED = ["en","es","fr","de","pt","zh"];
  var FALLBACK = "en";
  var STORAGE_KEY = "chickonroad_lang";
  var cache = {};

  function detectLang(){
    var stored = null;
    try{ stored = localStorage.getItem(STORAGE_KEY); }catch(e){}
    if(stored && SUPPORTED.indexOf(stored) !== -1) return stored;

    var nav = (navigator.languages && navigator.languages[0]) || navigator.language || FALLBACK;
    nav = nav.toLowerCase();
    if(nav.indexOf("zh") === 0) return "zh";
    var short = nav.split("-")[0];
    return SUPPORTED.indexOf(short) !== -1 ? short : FALLBACK;
  }

  function fetchLocale(lang){
    if(cache[lang]) return Promise.resolve(cache[lang]);
    return fetch("locales/" + lang + ".json")
      .then(function(res){
        if(!res.ok) throw new Error("locale not found: " + lang);
        return res.json();
      })
      .then(function(data){ cache[lang] = data; return data; });
  }

  function getPath(obj, path){
    return path.split(".").reduce(function(acc, key){
      return (acc && acc[key] !== undefined) ? acc[key] : undefined;
    }, obj);
  }

  function applyStrings(dict, fallbackDict){
    document.querySelectorAll("[data-i18n]").forEach(function(el){
      var key = el.getAttribute("data-i18n");
      var val = getPath(dict, key);
      if(val === undefined) val = getPath(fallbackDict, key);
      if(val === undefined) return;
      if(Array.isArray(val)){
        el.innerHTML = val.map(function(line){ return "<p>" + line + "</p>"; }).join("");
      } else {
        el.innerHTML = val;
      }
    });

    document.querySelectorAll("[data-i18n-attr]").forEach(function(el){
      var spec = el.getAttribute("data-i18n-attr");
      spec.split(";").forEach(function(pair){
        pair = pair.trim();
        if(!pair) return;
        var parts = pair.split(":");
        var attr = parts[0].trim();
        var key = parts[1].trim();
        var val = getPath(dict, key);
        if(val === undefined) val = getPath(fallbackDict, key);
        if(val !== undefined) el.setAttribute(attr, val);
      });
    });

    document.querySelectorAll("[data-i18n-repeat]").forEach(function(el){
      var key = el.getAttribute("data-i18n-repeat");
      var items = getPath(dict, key) || getPath(fallbackDict, key);
      if(!items) return;
      var tplName = el.getAttribute("data-template");
      var renderer = window.ChickRenderers && window.ChickRenderers[tplName];
      if(renderer){ el.innerHTML = items.map(renderer).join(""); }
    });
  }

  function setHtmlLang(lang){
    document.documentElement.setAttribute("lang", lang === "zh" ? "zh-CN" : lang);
    document.documentElement.setAttribute("dir", "ltr");
  }

  function updateLangUI(lang, dict){
    document.querySelectorAll("[data-lang-current]").forEach(function(el){
      el.textContent = (dict.meta && dict.meta.short) || lang.toUpperCase();
    });
    document.querySelectorAll(".lang-menu button").forEach(function(btn){
      btn.setAttribute("aria-checked", btn.getAttribute("data-lang") === lang ? "true" : "false");
    });
  }

  function loadLang(lang, opts){
    opts = opts || {};
    var fallbackPromise = cache[FALLBACK] ? Promise.resolve(cache[FALLBACK]) : fetchLocale(FALLBACK);
    return Promise.all([fetchLocale(lang).catch(function(){ return null; }), fallbackPromise])
      .then(function(results){
        var dict = results[0] || results[1];
        var fallbackDict = results[1];
        applyStrings(dict, fallbackDict);
        setHtmlLang(lang);
        updateLangUI(lang, dict);
        document.dispatchEvent(new CustomEvent("chick:langchange", { detail: { lang: lang, dict: dict } }));
        if(!opts.silent){
          try{ localStorage.setItem(STORAGE_KEY, lang); }catch(e){}
        }
        window.ChickI18n.current = lang;
        window.ChickI18n.dict = dict;
      });
  }

  window.ChickI18n = {
    supported: SUPPORTED,
    current: FALLBACK,
    dict: null,
    init: function(){
      var lang = detectLang();
      return loadLang(lang, { silent: true });
    },
    setLang: function(lang){
      if(SUPPORTED.indexOf(lang) === -1) return Promise.resolve();
      return loadLang(lang);
    }
  };
})();
