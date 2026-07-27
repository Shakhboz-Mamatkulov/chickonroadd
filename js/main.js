(function(){
  "use strict";

  var ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 13l4 4L19 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_PLUS = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  var ICON_EGG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C8 2 4 10 4 15a8 8 0 0 0 16 0c0-5-4-13-8-13Z"/></svg>';

  function starRow(n){
    var out = "";
    for(var i=0;i<5;i++) out += i < n ? "★" : "☆";
    return out;
  }

  function initials(name){
    return name.split(" ").map(function(p){ return p[0]; }).slice(0,2).join("").toUpperCase();
  }

  window.ChickRenderers = {
    features: function(f){
      return (
        '<article class="feature-card">' +
          '<span class="tag tag--outline">' + f.tag + '</span>' +
          '<h4>' + f.title + '</h4>' +
          '<p>' + f.body + '</p>' +
        '</article>'
      );
    },
    characters: function(c){
      return (
        '<article class="char-card">' +
          '<div class="char-art">' + (window.ChickArt.characters[c.id] || "") + '</div>' +
          '<div class="char-body">' +
            '<h3>' + c.name + '</h3>' +
            '<span class="char-role">' + c.role + '</span>' +
            '<p>' + c.bio + '</p>' +
          '</div>' +
        '</article>'
      );
    },
    locations: function(l, idx){
      var dots = "";
      for(var i=1;i<=5;i++) dots += '<span class="' + (i <= l.difficulty ? "on" : "") + '"></span>';
      return (
        '<article class="loc-card">' +
          '<div class="loc-marker">' + (idx+1) + '</div>' +
          (window.ChickArt.locations[l.id] || "") +
          '<h4>' + l.name + '</h4>' +
          '<p>' + l.body + '</p>' +
          '<div class="difficulty" role="img" aria-label="' + l.difficultyLabel + '">' + dots + '</div>' +
        '</article>'
      );
    },
    reviews: function(r){
      return (
        '<figure class="review-card">' +
          '<div class="review-stars" aria-label="' + r.stars + ' / 5">' + starRow(r.stars) + '</div>' +
          '<blockquote class="review-quote">' + r.quote + '</blockquote>' +
          '<figcaption class="review-person">' +
            '<span class="review-avatar">' + initials(r.name) + '</span>' +
            '<span><span class="review-name">' + r.name + '</span><br><span class="review-loc">' + r.location + '</span></span>' +
          '</figcaption>' +
        '</figure>'
      );
    },
    faq: function(item){
      return (
        '<details class="faq-item">' +
          '<summary class="faq-q">' + item.q + ICON_PLUS + '</summary>' +
          '<div class="faq-a">' + item.a + '</div>' +
        '</details>'
      );
    }
  };

  document.addEventListener("DOMContentLoaded", function(){
    var yearEl = document.getElementById("year");
    if(yearEl) yearEl.textContent = new Date().getFullYear();

    /* mobile nav */
    var navToggle = document.querySelector(".nav-toggle");
    if(navToggle){
      navToggle.addEventListener("click", function(){
        var open = document.body.classList.toggle("nav-open");
        navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
      document.querySelectorAll(".nav-links a").forEach(function(a){
        a.addEventListener("click", function(){ document.body.classList.remove("nav-open"); });
      });
    }

    /* language menu */
    var langBtn = document.querySelector(".lang-btn");
    var langMenu = document.querySelector(".lang-menu");
    if(langBtn && langMenu){
      langBtn.addEventListener("click", function(){
        var open = langMenu.classList.toggle("open");
        langBtn.setAttribute("aria-expanded", open ? "true" : "false");
      });
      document.addEventListener("click", function(e){
        if(!langMenu.contains(e.target) && !langBtn.contains(e.target)){
          langMenu.classList.remove("open");
          langBtn.setAttribute("aria-expanded", "false");
        }
      });
      langMenu.querySelectorAll("button[data-lang]").forEach(function(btn){
        btn.addEventListener("click", function(){
          window.ChickI18n.setLang(btn.getAttribute("data-lang"));
          langMenu.classList.remove("open");
          langBtn.setAttribute("aria-expanded", "false");
          langBtn.focus();
        });
      });
    }

    /* faq category tabs */
    var tabs = document.querySelectorAll(".faq-tab");
    var groups = document.querySelectorAll(".faq-group");
    function activateTab(tab){
      tabs.forEach(function(t){ t.setAttribute("aria-selected", "false"); });
      groups.forEach(function(g){ g.classList.remove("active"); });
      tab.setAttribute("aria-selected", "true");
      var target = document.getElementById(tab.getAttribute("aria-controls"));
      if(target) target.classList.add("active");
    }
    tabs.forEach(function(tab, i){
      tab.addEventListener("click", function(){ activateTab(tab); });
      if(i === 0) activateTab(tab);
    });
    document.addEventListener("chick:langchange", function(){
      if(tabs.length) activateTab(tabs[0]);
    });

    /* gallery lightbox */
    var lightbox = document.getElementById("lightbox");
    var lightboxInner = document.getElementById("lightbox-inner");
    document.querySelectorAll(".gallery-tile").forEach(function(tile){
      tile.addEventListener("click", function(){
        lightboxInner.innerHTML = tile.querySelector("svg").outerHTML +
          '<p class="lightbox-caption">' + tile.querySelector("figcaption").textContent + '</p>';
        lightbox.classList.add("open");
        lightbox.querySelector(".lightbox-close").focus();
      });
    });
    document.querySelectorAll("[data-close-lightbox]").forEach(function(btn){
      btn.addEventListener("click", function(){ lightbox.classList.remove("open"); });
    });
    if(lightbox){
      lightbox.addEventListener("click", function(e){
        if(e.target === lightbox) lightbox.classList.remove("open");
      });
      document.addEventListener("keydown", function(e){
        if(e.key === "Escape") lightbox.classList.remove("open");
      });
    }

    /* newsletter (front-end only, no backend in this build) */
    var newsletterForm = document.getElementById("newsletter-form");
    if(newsletterForm){
      newsletterForm.addEventListener("submit", function(e){
        e.preventDefault();
        var note = document.getElementById("newsletter-note");
        var dict = window.ChickI18n.dict;
        if(note && dict && dict.newsletter) note.textContent = dict.newsletter.success;
        newsletterForm.reset();
      });
    }
  });
})();
