/**
 * Contact page form (/contact/): sends the enquiry to the API without leaving
 * the page. The browser checks required fields before "submit" fires.
 */
(function () {
  "use strict";

  var form = document.querySelector(".contact-section--page .contact-form");
  if (!form) return;
  var status = form.querySelector(".form-status");
  var button = form.querySelector('button[type="submit"]');

  function show(text, ok) {
    status.textContent = text;
    status.classList.toggle("is-error", !ok);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var label = button.innerHTML;
    var data = {};
    new FormData(form).forEach(function (value, key) { data[key] = value.trim(); });
    button.disabled = true;
    button.textContent = "Sending…";
    show("", true);

    fetch(form.action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    })
      .then(function (res) {
        if (res.status === 429) throw new Error("Too many enquiries from this connection. Please email info@digiagentic.in.");
        if (!res.ok) throw new Error("Please check your details and try again, or email info@digiagentic.in.");
        form.reset();
        show("Thank you. We have your enquiry and will reply within 24 hours.", true);
      })
      .catch(function (err) {
        show(err instanceof TypeError ? "Could not send right now. Please email info@digiagentic.in." : err.message, false);
      })
      .then(function () {
        button.disabled = false;
        button.innerHTML = label;
      });
  });
})();
