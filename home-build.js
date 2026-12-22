// Zibura home page (zibura.com/). Markup is in home.html, styles in home.css, scripts in home.js.
// The page opens with the brand story and points visitors to The Link waitlist and Zi Republic.
const fs = require("fs");
const path = require("path");

exports.install = function ({ TR, write, layout, find, BUILD_V }) {
  // <!--zi-iris:R--> becomes the master iris emblem (iris.js) at outer radius R, so the home page draws the same rings as the Zi Card.
  const ZI = require("./iris.js");
  const markup = fs.readFileSync(find("home.html"), "utf8").replace(/<!--zi-iris:(\d+)-->/g, (m, r) => ZI.paths(+r).map((d) => `<path d="${d}"/>`).join(""));
  for (const f of ["zh-duo.jpg", "zh-hands.jpg", "zh-woman.jpg", "zh-group-outline.webp", "secret-bg-blue.jpg"]) write("assets/" + f, fs.readFileSync(find(f)));
  write("assets/home.css", fs.readFileSync(find("home.css")));
  write("assets/home.js", fs.readFileSync(find("home.js")));
  const page = layout({
    title: TR("zhome.meta-title", "Zibura | Your expression, your world"),
    description: TR("zhome.meta-description", "Zibura is a lifestyle brand for personal expression, with a little country of its own called Zi Republic. Join the waitlist to hear what happens next."),
    page: "home",
    body: markup
  });
  write(
    "index.html",
    page
      .replace('<body data-page="home">', '<body data-page="home" class="zhome">')
      .replace("</head>", `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,200..800&family=Caveat:wght@400..700&display=swap">\n<link rel="stylesheet" href="/assets/home.css?v=${BUILD_V}">\n</head>`)
      .replace("</body>", `<script src="/assets/home.js?v=${BUILD_V}" defer></script>\n</body>`)
  );
};
