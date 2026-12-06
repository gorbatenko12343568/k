(function () {
  "use strict";

  var GAMES = {
    nebelpfad:   { title: "Nebelpfad",   price: 14.99, img: "assets/img/cover-nebelpfad.svg" },
    kachelwerk:  { title: "Kachelwerk",  price: 9.99,  img: "assets/img/cover-kachelwerk.svg" }
  };

  var eur = { format: function (n) { return n.toFixed(2).replace(".", ",") + " €"; } };

  var memory = {};
  var store = {
    get: function (k, fallback) {
      try { var v = localStorage.getItem(k); return v === null ? fallback : JSON.parse(v); }
      catch (e) { return k in memory ? memory[k] : fallback; }
    },
    set: function (k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { memory[k] = v; }
    },
    remove: function (k) {
      try { localStorage.removeItem(k); } catch (e) { delete memory[k]; }
    }
  };

  var live = document.getElementById("live-status");
  function announce(msg) {
    if (!live) return;
    live.textContent = "";
    window.setTimeout(function () { live.textContent = msg; }, 50);
  }

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("main-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("open", !open);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("open");
        toggle.focus();
      }
    });
  }

  function getCart() {
    var c = store.get("kspiel-cart", []);
    return Array.isArray(c) ? c.filter(function (id) { return GAMES[id]; }) : [];
  }
  function setCart(c) { store.set("kspiel-cart", c); updateCount(); }
  function updateCount() {
    var n = getCart().length;
    document.querySelectorAll("[data-cart-count]").forEach(function (el) { el.textContent = n; });
    document.querySelectorAll("[data-cart-label]").forEach(function (el) {
      el.textContent = n === 1 ? "1 Spiel im Warenkorb" : n + " Spiele im Warenkorb";
    });
  }
  updateCount();

  document.querySelectorAll("[data-add-to-cart]").forEach(function (btn) {
    var id = btn.getAttribute("data-add-to-cart");
    var status = document.getElementById("status-" + id);
    btn.addEventListener("click", function () {
      var cart = getCart();
      var msg;
      if (cart.indexOf(id) === -1) {
        cart.push(id); setCart(cart);
        msg = GAMES[id].title + " liegt jetzt im Warenkorb.";
      } else {
        msg = GAMES[id].title + " ist bereits im Warenkorb. Eine Lizenz pro Person genügt.";
      }
      if (status) status.textContent = msg; else announce(msg);
    });
  });

  var cartRoot = document.getElementById("cart-root");
  if (cartRoot) {
    var list = document.getElementById("cart-list");
    var empty = document.getElementById("cart-empty");
    var summary = document.getElementById("cart-summary");
    var checkout = document.getElementById("checkout");

    var renderCart = function () {
      var cart = getCart();
      list.innerHTML = "";
      var sum = 0;
      cart.forEach(function (id) {
        var g = GAMES[id]; sum += g.price;
        var li = document.createElement("li");
        li.className = "cart-item";
        li.innerHTML =
          '<img src="' + g.img + '" alt="" width="112" height="63">' +
          '<div><h3>' + g.title + '</h3><span class="meta">Digitale Lizenz · Download für Windows, macOS, Linux</span></div>' +
          '<div><p class="price">' + eur.format(g.price) + '</p>' +
          '<button type="button" class="btn btn-ghost btn-small" data-remove="' + id + '">' + g.title + ' entfernen</button></div>';
        list.appendChild(li);
      });
      var has = cart.length > 0;
      empty.hidden = has; summary.hidden = !has; checkout.hidden = !has;
      document.getElementById("cart-sum").textContent = eur.format(sum);
      document.getElementById("cart-vat").textContent = eur.format(sum - sum / 1.2);
    };
    renderCart();

    list.addEventListener("click", function (e) {
      var b = e.target.closest("[data-remove]");
      if (!b) return;
      var id = b.getAttribute("data-remove");
      setCart(getCart().filter(function (x) { return x !== id; }));
      renderCart();
      announce(GAMES[id].title + " wurde aus dem Warenkorb entfernt.");
      var h = document.getElementById("cart-heading"); if (h) h.focus();
    });
  }

  function validate(form) {
    var errors = [];
    form.querySelectorAll("[data-validate]").forEach(function (input) {
      var err = document.getElementById(input.id + "-error");
      var msg = "";
      var label = input.getAttribute("data-label");
      if (input.type === "checkbox") {
        if (input.required && !input.checked) msg = input.getAttribute("data-msg") || "Bitte bestätigen Sie: " + label + ".";
      } else if (input.required && !input.value.trim()) {
        msg = "Bitte geben Sie " + label + " ein.";
      } else if (input.type === "email" && input.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value)) {
        msg = "Bitte geben Sie eine gültige E-Mail-Adresse ein, zum Beispiel name@beispiel.at.";
      }
      if (err) err.textContent = msg;
      input.setAttribute("aria-invalid", msg ? "true" : "false");
      if (msg) errors.push({ id: input.id, msg: msg });
    });
    var box = form.querySelector(".error-summary");
    if (box) {
      var ul = box.querySelector("ul");
      ul.innerHTML = "";
      errors.forEach(function (e) {
        var li = document.createElement("li");
        li.innerHTML = '<a href="#' + e.id + '">' + e.msg + "</a>";
        ul.appendChild(li);
      });
      box.hidden = errors.length === 0;
      if (errors.length) box.focus();
    }
    return errors.length === 0;
  }

  var checkoutForm = document.getElementById("checkout-form");
  if (checkoutForm) {
    checkoutForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate(checkoutForm)) return;
      var cart = getCart();
      var keys = cart.map(function (id) {
        var k = "KSP-" + Math.random().toString(36).slice(2, 6).toUpperCase() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
        return "<li>" + GAMES[id].title + ": <code class=\"key\">" + k + "</code></li>";
      });
      setCart([]);
      document.getElementById("cart-root").hidden = true;
      var done = document.getElementById("order-done");
      document.getElementById("order-keys").innerHTML = keys.join("");
      done.hidden = false;
      done.querySelector("h2").focus();
      track("Bestellung (simuliert)");
    });
  }

  var contactForm = document.getElementById("contact-form");
  if (contactForm) {
    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate(contactForm)) return;
      contactForm.hidden = true;
      var ok = document.getElementById("contact-done");
      ok.hidden = false;
      ok.querySelector("h2").focus();
    });
  }

  var dialog = document.getElementById("consent-dialog");
  var CONSENT_KEY = "kspiel-consent";

  function track(eventName) {
    var c = store.get(CONSENT_KEY, null);
    if (c && c.statistik) {
      console.info("[Mock-Analyse] Ereignis:", eventName, location.pathname);
    }
  }

  function applyConsent(c) {
    if (c && c.statistik) {
      try { document.cookie = "ks_stat_id=" + (store.get("ks-stat", null) || "mock" + Date.now()) + "; max-age=" + 60 * 60 * 24 * 180 + "; path=/; SameSite=Lax; Secure"; } catch (e) {}
      track("Seitenaufruf");
    } else {
      try { document.cookie = "ks_stat_id=; max-age=0; path=/"; } catch (e) {}
    }
  }

  function saveConsent(statistik) {
    var c = { notwendig: true, statistik: !!statistik, datum: new Date().toISOString(), version: 1 };
    store.set(CONSENT_KEY, c);
    applyConsent(c);
    if (dialog && dialog.open) dialog.close();
    announce(statistik ? "Einstellungen gespeichert: Statistik-Cookies erlaubt." : "Einstellungen gespeichert: nur notwendige Speicherung.");
    var s = document.getElementById("consent-current");
    if (s) s.textContent = statistik ? "Statistik erlaubt" : "Nur notwendige Speicherung";
  }

  function openConsent() {
    if (!dialog || typeof dialog.showModal !== "function") return;
    var c = store.get(CONSENT_KEY, null);
    var box = document.getElementById("consent-statistik");
    if (box) box.checked = !!(c && c.statistik);
    dialog.showModal();
    var t = document.getElementById("consent-title"); if (t) t.focus();
  }

  if (dialog) {
    var existing = store.get(CONSENT_KEY, null);
    if (existing) applyConsent(existing); else openConsent();

    dialog.addEventListener("cancel", function (e) { e.preventDefault(); saveConsent(false); });
    dialog.querySelector("[data-consent='reject']").addEventListener("click", function () { saveConsent(false); });
    dialog.querySelector("[data-consent='accept']").addEventListener("click", function () { saveConsent(true); });
    dialog.querySelector("[data-consent='save']").addEventListener("click", function () {
      saveConsent(document.getElementById("consent-statistik").checked);
    });
    document.querySelectorAll("[data-open-consent]").forEach(function (b) { b.addEventListener("click", openConsent); });
    var cur = document.getElementById("consent-current");
    if (cur) cur.textContent = existing ? (existing.statistik ? "Statistik erlaubt" : "Nur notwendige Speicherung") : "Noch keine Auswahl";
  }
})();
