// Sets the phase marker the stylesheet reads. Sound is not used on this site.
(function () {
  var root = document.documentElement;
  root.setAttribute("data-phase", "full");
  setTimeout(function () { root.classList.add("hero-go"); }, 14000);
  window.ZS = { play: function () {}, set: function () {} };
})();
