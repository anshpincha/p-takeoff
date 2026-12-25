"use strict";
// The landing page: the fields on the left, the latest in the field pointed at on the right, and the newsletter signup below it.

// Paste the form address from your newsletter service into action. Buttondown's is https://buttondown.com/api/emails/embed-subscribe/USERNAME
// email = what the service calls the address field: "email" for Buttondown, "email_address" for Kit.
// While action is empty the form says that signup is not open yet, and nothing is sent or saved.
const SIGNUP = { action: "", email: "email" };

function drawHome(heads) { // heads = the latest headlines of each field
  const was = $("#home nav .lit")?.hash.slice(1) || "major", typed = $("#home input")?.value || "";
  const all = ["major", ...IDS], say = h("p", { role: "status" }, "Newsletter published every morning. Completely free.");
  const lists = Object.fromEntries(all.map(f => [f, h("ol", {}, heads[f].map(i => h("li", {}, link(i.src[0].u, i.head), h("small", {}, day(i.d)))))]));
  const tabs = Object.fromEntries(all.map((f, k) => [f, h("a", { href: "#" + f, style: `--k:${k};--acc:var(--${f === "major" ? "brand" : "c-" + f})` }, nameOf(f))]));
  const show = f => { for (const x of all) { lists[x].classList.toggle("lit", x === f); tabs[x].classList.toggle("lit", x === f); } fitHome(); };
  for (const f of all) for (const t of ["pointerenter", "focus"]) tabs[f].addEventListener(t, () => show(f));
  const form = h("form", { action: SIGNUP.action || null, method: "post", target: "_blank", onsubmit: e => { if (!SIGNUP.action) { e.preventDefault(); say.textContent = "Not open yet. Your address was not saved."; } } }, say,
    h("div", {}, h("input", { type: "email", name: SIGNUP.email, required: true, autocomplete: "email", placeholder: "Email address", value: typed, "aria-label": "Email address for the newsletter" }), h("input", { type: "hidden", name: "embed", value: "1" }), h("button", {}, "Sign up")));
  $("#home").replaceChildren(h("nav", { "aria-label": "Fields" }, Object.values(tabs)),
    h("div", { class: "side" }, h("div", { class: "heads" }, Object.values(lists)), h("div", {}, h("h2", {}, SITE), form)));
  show(was); document.fonts.load('400 17px "Hanken Grotesk"').then(fitHome);
}
function fitHome() { // show only the headlines that fit whole
  const box = document.querySelector("#home .heads"), l = box?.querySelector(".lit"); if (!l) return;
  const rows = [...l.children]; rows.forEach(r => r.hidden = false); rows.map(r => r.offsetTop + r.offsetHeight > box.clientHeight).forEach((over, n) => rows[n].hidden = over);
}
addEventListener("resize", fitHome);
