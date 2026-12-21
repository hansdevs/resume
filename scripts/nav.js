(function () {
  var nav = document.getElementById("nav");
  if (!nav) return;
  var burger = nav.querySelector(".nav__burger");
  var links = nav.querySelector(".nav__links");
  if (!burger || !links) return;

  function isOpen() {
    return nav.classList.contains("is-open");
  }

  function setOpen(open) {
    nav.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  nav.classList.add("nav--burger");
  setOpen(false);

  burger.addEventListener("click", function () { setOpen(!isOpen()); });
  links.addEventListener("click", function (ev) {
    if (ev.target.closest("a")) setOpen(false);
  });
  document.addEventListener("click", function (ev) {
    if (isOpen() && !nav.contains(ev.target)) setOpen(false);
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape" || !isOpen()) return;
    setOpen(false);
    burger.focus();
  });
})();
