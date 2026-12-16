/* =====================================================================
   DigiAgentic — CTA popup form
   Opens a short enquiry form (Name, Mobile, Email optional, Query) when a
   visitor clicks any "Book a discovery call" / contact / audit CTA, instead
   of navigating away. Submits to the existing contact API, so leads land in
   the same admin inbox.

   Loaded on every page. Self-contained: injects its own styles + markup.
   CTAs it hijacks: <a> with class button-primary / button-light /
   footer-cta-link whose href ends in "#contact", plus the audit CTA buttons
   (class audit-btn / services-cta-button).
   ===================================================================== */
(function () {
  "use strict";

  var API_URL = "https://api.digiagentic.in/api/contact/submit/";
  var MAX_WORDS = 150;   // limit for "Your query"
  var SELECTOR =
    'a.button-primary[href$="#contact"],' +
    'a.button-light[href$="#contact"],' +
    'a.footer-cta-link[href$="#contact"],' +
    'a.svc-hero-back[href$="#contact"],' +
    'a[href$="#contact/"],' +          // links saved in the CMS with an extra slash
    'a.audit-btn,' +
    'a.services-cta-button';

  /* ---------- styles ---------- */
  var css =
    '.cta-modal{position:fixed;inset:0;z-index:4000;display:flex;align-items:flex-start;justify-content:center;padding:clamp(12px,6vh,80px) 16px 16px;overflow-y:auto}' +
    '.cta-modal[hidden]{display:none}' +
    '.cta-modal-backdrop{position:fixed;inset:0;background:rgba(13,13,18,.55);backdrop-filter:blur(3px)}' +
    '.cta-modal-box{position:relative;width:100%;max-width:400px;background:#fff;border-radius:16px;padding:20px 20px 18px;box-shadow:0 30px 70px rgba(13,13,18,.4);font-family:"Lora",Georgia,serif}' +
    '.cta-modal-close{position:absolute;top:6px;right:6px;width:44px;height:44px;border:none;background:transparent;font-size:1.7rem;line-height:1;color:#6b7186;cursor:pointer;border-radius:8px}' +
    '.cta-modal-close:hover{color:#212467;background:#f5f6fa}' +
    '.cta-modal-box h2{margin:0 40px 2px 0;color:#212467;font-family:"Poppins",Arial,sans-serif;font-size:1.15rem;font-weight:700;letter-spacing:-.02em;line-height:1.2}' +
    '.cta-modal-sub{margin:0 0 12px;color:#6b7186;font-size:.86rem;line-height:1.45}' +
    '.cta-modal-form{display:flex;flex-direction:column;gap:10px}' +
    '.cta-modal-form label{display:block;font-family:"Poppins",Arial,sans-serif;font-size:.78rem;font-weight:600;color:#212467}' +
    '.cta-modal-form input,.cta-modal-form textarea{font-family:"Lora",Georgia,serif;font-size:16px;line-height:1.4;color:#0d0d12;margin-top:3px;padding:8px 12px;border:1px solid rgba(33,36,103,.22);border-radius:9px;background:#fff;display:block;width:100%;box-sizing:border-box}' +
    '.cta-modal-form input:focus,.cta-modal-form textarea:focus{outline:none;border-color:#208281;box-shadow:0 0 0 3px rgba(32,130,129,.15)}' +
    '.cta-modal-form textarea{resize:vertical;min-height:62px}' +
    '.cta-req{color:#c0392b}' +
    '.cta-count{float:right;font-weight:400;color:#6b7186}' +
    '.cta-count.over{color:#c0392b;font-weight:600}' +
    '.cta-modal-form ::placeholder{color:#6b7186;opacity:.75}' +
    '.cta-hp{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}' +
    '.cta-modal-submit{margin-top:2px;width:100%;min-height:46px;border:none;border-radius:8px;background:#fbc731;color:#212467;font-family:"Poppins",Arial,sans-serif;font-size:.92rem;font-weight:700;cursor:pointer;transition:transform .15s ease,box-shadow .15s ease;box-shadow:0 8px 18px rgba(33,36,103,.14)}' +
    '.cta-modal-submit:hover{transform:translateY(-1px);box-shadow:0 12px 24px rgba(33,36,103,.2)}' +
    '.cta-modal-submit:disabled{opacity:.6;cursor:default;transform:none}' +
    '.cta-modal-status{margin:6px 0 0;font-family:"Poppins",Arial,sans-serif;font-size:.86rem;font-weight:600;line-height:1.5}' +
    '.cta-modal-status.ok{color:#208281}.cta-modal-status.err{color:#c0392b}' +
    '.cta-modal-done{text-align:center;padding:14px 0 6px}' +
    '.cta-modal-done .cta-tick{width:54px;height:54px;margin:0 auto 14px;border-radius:50%;background:#208281;display:flex;align-items:center;justify-content:center;color:#fff;font-size:1.7rem}' +
    '.cta-modal-done h2{margin:0 0 8px}';

  /* ---------- markup ---------- */
  var contentHTML =
    '<h2 id="cta-modal-title"></h2>' +
    '<p class="cta-modal-sub">We’ll call you back within 24 hours. No obligation.</p>' +
    '<form class="cta-modal-form" novalidate>' +
      '<label>Name <span class="cta-req" aria-hidden="true">*</span><input name="name" type="text" autocomplete="name" required maxlength="200" /></label>' +
      '<label>Mobile number <span class="cta-req" aria-hidden="true">*</span><input name="phone" type="tel" autocomplete="tel" placeholder="+91 98765 43210" required maxlength="24" /></label>' +
      '<label>Email <span style="font-weight:400;color:#6b7186">(optional)</span><input name="email" type="email" autocomplete="email" /></label>' +
      '<label>Your query <span class="cta-req" aria-hidden="true">*</span><span class="cta-count">0/' + MAX_WORDS + ' words</span><textarea name="message" rows="2" required></textarea></label>' +
      '<input class="cta-hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" />' +
      '<button type="submit" class="cta-modal-submit">Submit</button>' +
      '<p class="cta-modal-status" role="status" aria-live="polite" hidden></p>' +
    '</form>';

  var html =
    '<div class="cta-modal-backdrop" data-cta-close></div>' +
    '<div class="cta-modal-box" role="dialog" aria-modal="true" aria-labelledby="cta-modal-title">' +
      '<button type="button" class="cta-modal-close" data-cta-close aria-label="Close">&times;</button>' +
      '<div class="cta-modal-content"></div>' +
    '</div>';

  var modal, lastFocus, prevOverflow;

  function build() {
    var style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);

    modal = document.createElement("div");
    modal.className = "cta-modal";
    modal.hidden = true;
    modal.innerHTML = html;
    document.body.appendChild(modal);

    modal.addEventListener("click", function (e) {
      if (e.target.hasAttribute("data-cta-close")) close();
    });
  }

  // Render a fresh form into the modal. Called on every open, so the form
  // comes back blank even after a previous successful submission replaced it
  // with the thank-you message.
  function renderForm() {
    var content = modal.querySelector(".cta-modal-content");
    content.innerHTML = contentHTML;
    content.querySelector(".cta-modal-form").addEventListener("submit", submit);
    content.querySelector('[name="message"]').addEventListener("input", updateCount);
  }

  // Indian mobile numbers are saved as 10 digits. Any other number needs its
  // country code (+44...), so the team can always call back. Returns "" if invalid.
  function cleanPhone(raw) {
    var digits = raw.replace(/\D/g, "");
    var plus = /^\s*(\+|00)/.test(raw);
    var indian = digits.replace(/^(0091|91)(?=[6-9]\d{9}$)/, "");
    if (/^[6-9]\d{9}$/.test(indian) && (!plus || /^(0091|91)/.test(digits))) return indian;
    if (!plus) return "";
    digits = digits.replace(/^00/, "");
    if (/^91/.test(digits) && digits.length !== 12) return "";
    return /^[1-9]\d{7,14}$/.test(digits) ? "+" + digits : "";
  }

  function countWords(text) {
    var words = text.trim().match(/\S+/g);
    return words ? words.length : 0;
  }

  function updateCount(e) {
    var n = countWords(e.target.value);
    var count = modal.querySelector(".cta-count");
    count.textContent = n + "/" + MAX_WORDS + " words";
    count.classList.toggle("over", n > MAX_WORDS);
  }

  function open(sourceLabel, isAudit) {
    if (!modal) build();
    renderForm();
    modal.querySelector("#cta-modal-title").textContent = isAudit ? "Get your free audit" : "Book a discovery call";
    lastFocus = document.activeElement;
    // record which page/CTA the lead came from (shows in the admin inbox)
    modal.setAttribute("data-source", sourceLabel || document.title || location.pathname);
    prevOverflow = document.documentElement.style.overflow;
    modal.hidden = false;
    document.documentElement.style.overflow = "hidden";
    var first = modal.querySelector('input[name="name"]');
    if (first) setTimeout(function () { first.focus(); }, 30);
  }

  function close() {
    if (!modal) return;
    modal.hidden = true;
    document.documentElement.style.overflow = prevOverflow || "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function submit(e) {
    e.preventDefault();
    var form = e.target;
    var els = form.elements;
    var status = form.querySelector(".cta-modal-status");
    var btn = form.querySelector(".cta-modal-submit");

    function show(msg, ok) {
      status.textContent = msg;
      status.className = "cta-modal-status " + (ok ? "ok" : "err");
      status.hidden = false;
    }

    var name = (els["name"].value || "").trim();
    var phone = cleanPhone(els["phone"].value || "");
    var email = (els["email"].value || "").trim();
    var message = (els["message"].value || "").trim();

    if (name.length < 2) { show("Please enter your name.", false); els["name"].focus(); return; }
    if (!phone) { show("Please enter a valid mobile number. Outside India, add your country code, like +44.", false); els["phone"].focus(); return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { show("Please enter a valid email, or leave it blank.", false); els["email"].focus(); return; }
    if (message.length < 3) { show("Please tell us briefly what you need.", false); els["message"].focus(); return; }
    if (countWords(message) > MAX_WORDS) { show("Please keep your query to " + MAX_WORDS + " words or fewer.", false); els["message"].focus(); return; }

    var payload = {
      name: name,
      phone: phone,
      email: email,
      message: message,
      // keep within the server's 200-char limit on service_interest
      service_interest: (modal.getAttribute("data-source") || "").slice(0, 180),
      website: els["website"] ? els["website"].value : ""
    };

    var orig = btn.textContent;
    btn.disabled = true; btn.textContent = "Sending…";
    status.hidden = true;

    fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        if (res.ok && res.d && res.d.success) {
          var box = modal.querySelector(".cta-modal-content");
          box.innerHTML =
            '<div class="cta-modal-done">' +
              '<div class="cta-tick" aria-hidden="true">✓</div>' +
              '<h2>Submitted successfully!</h2>' +
              '<p class="cta-modal-sub">Thank you. We’ll call you back within 24 hours.</p>' +
              '<button type="button" class="cta-modal-submit" data-cta-close>Close</button>' +
            '</div>';
          var done = box.querySelector("[data-cta-close]");
          if (done) done.focus();
        } else {
          show("Something went wrong. Please try again, or email info@digiagentic.in.", false);
        }
      })
      .catch(function () {
        show("Could not send right now. Please email info@digiagentic.in.", false);
      })
      .finally(function () { btn.disabled = false; btn.textContent = orig; });
  }

  /* ---------- wire up the CTA buttons (event delegation) ---------- */
  document.addEventListener("click", function (e) {
    var link = e.target.closest ? e.target.closest(SELECTOR) : null;
    if (!link) return;
    e.preventDefault();
    var label = ((link.textContent || "").trim() + "  —  " + location.pathname).slice(0, 180);
    open(label, link.matches(".audit-btn") || /audit/i.test(link.textContent));
  });

  /* ---------- keyboard: Escape closes, Tab trapped inside the modal ---------- */
  document.addEventListener("keydown", function (e) {
    if (!modal || modal.hidden) return;
    if (e.key === "Escape") { close(); return; }
    if (e.key === "Tab") {
      var nodes = modal.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled])');
      var f = [];
      for (var i = 0; i < nodes.length; i++) { if (nodes[i].tabIndex !== -1) f.push(nodes[i]); }
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();
