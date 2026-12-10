#!/usr/bin/env python3
"""Builds docs/ from content.py: one app shell served at every route (/, /about/, /case/<slug>/, /story/<slug>/),
plus /lab/, /privacy/, 404.html, js/data.js, sitemap, robots and llms.txt.   Run:  python3 build/build.py"""
import hashlib, html, json, os, re, shutil, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
SITE = ROOT / "docs"   # GitHub Pages serves main /docs
sys.path.insert(0, str(HERE))
import content as C  # noqa: E402

B = C.BASE
E = html.escape


def media(slug):
    d = SITE / "media" / slug
    have = lambda f: (d / f).exists()
    m = {"dir": B + "media/%s/" % slug}
    m["p"] = [f for f in ("p1.jpg", "p2.jpg", "p3.jpg", "p4.jpg") if have(f)]
    m["d"] = [f for f in ("d1.jpg", "d2.jpg", "d3.jpg", "d4.jpg", "d5.jpg") if have(f)]
    m["film"] = "film.mp4" if have("film.mp4") else ""
    m["dfilm"] = "dfilm.mp4" if have("dfilm.mp4") else ""
    return m


def small(f):
    return re.sub(r"\.jpg$", "-s.jpg", f)


# ---------- the data the scripts read ----------
def build_data():
    works = []
    for w in C.works:
        w = dict(w)
        w["media"] = media(w["slug"])
        works.append(w)
    exps = []
    for x in C.experiments:
        exps.append(dict(x, client=C.site["name"], type="Code experiment", group="experiment", l="A", year="2026",
                         ind="", url=B + "lab/#" + x["slug"], tags=["Code", "Experiment"],
                         text=[x["t"] + ".", x["info"]], info=[x["info"], "Plays in the Lab, and in the box at the bottom of every page."]))
    # stories: every work and experiment, in index order, with its slides
    stories = []
    for w in works:
        m = w["media"]
        slides = []
        if m["p"]:
            slides.append({"k": "img", "src": m["dir"] + m["p"][0], "sm": m["dir"] + small(m["p"][0])})
        slides.append({"k": "text"})
        if m["film"]:
            slides.append({"k": "video", "src": m["dir"] + m["film"], "poster": m["dir"] + "film.jpg"})
        for f in m["p"][1:]:
            slides.append({"k": "img", "src": m["dir"] + f, "sm": m["dir"] + small(f)})
        cover = slides[0] if slides[0]["k"] == "img" else None
        d0 = m["d"][0] if m["d"] else ""
        stories.append({"slug": w["slug"], "t": w["t"], "client": w["client"], "type": w["type"], "group": w["group"], "l": w["l"],
                        "year": w["year"], "ind": w["ind"], "url": w["url"], "case": bool(w.get("case")), "tags": w["tags"],
                        "text": w["text"], "info": w["info"], "slides": slides,
                        "cover": cover["src"] if cover else "", "coverS": cover["sm"] if cover else "",
                        "film": (m["dir"] + m["film"]) if m["film"] else "", "filmPoster": (m["dir"] + "film.jpg") if m["film"] else "",
                        "dcover": (m["dir"] + d0) if d0 else "", "dcoverS": (m["dir"] + small(d0)) if d0 else "",
                        "dfilm": (m["dir"] + "dfilm.mp4") if m["dfilm"] else "", "dfilmPoster": (m["dir"] + "dfilm.jpg") if m["dfilm"] else ""})
    for x in exps:
        stories.append({"slug": x["slug"], "t": x["t"], "client": x["client"], "type": x["type"], "group": "experiment", "l": "A",
                        "year": x["year"], "ind": "", "url": x["url"], "case": False, "tags": x["tags"], "text": x["text"],
                        "info": x["info"], "slides": [{"k": "lab", "exp": x["slug"]}, {"k": "text"}], "cover": "", "coverS": "",
                        "film": "", "filmPoster": "", "dcover": "", "dcoverS": "", "dfilm": "", "dfilmPoster": "", "exp": x["slug"]})
    cases = {}
    for slug, cs in C.cases.items():
        w = next(x for x in works if x["slug"] == slug)
        m = w["media"]
        blocks = []
        for b in cs["blocks"]:
            if b[0] == "text":
                blocks.append({"c": "text", "role": b[1], "v": b[2], "text": b[3]})
            elif b[0] == "media":
                f = b[2]
                ok = (SITE / "media" / slug / f).exists()
                blocks.append({"c": "media", "size": str(b[1]), "src": m["dir"] + f, "r": b[3], "video": f.endswith(".mp4"),
                               "poster": m["dir"] + f.replace(".mp4", ".jpg") if f.endswith(".mp4") else "", "ok": ok})
            elif b[0] == "box":
                blocks.append({"c": "box", "tone": b[1], "text": b[2]})
            elif b[0] == "slides":
                blocks.append({"c": "slides", "size": str(b[1]), "src": [m["dir"] + f for f in b[2] if (SITE / "media" / slug / f).exists()], "r": b[3]})
        hero = m["dir"] + ("dfilm.mp4" if m["dfilm"] else (m["d"][0] if m["d"] else ""))
        cases[slug] = {"slug": slug, "t": w["t"], "head": cs["head"], "facts": cs["facts"], "url": w["url"], "blocks": blocks,
                       "hero": hero, "heroVideo": bool(m["dfilm"]), "heroPoster": m["dir"] + "dfilm.jpg",
                       "heroPhone": m["dir"] + (m["film"] or (m["p"][0] if m["p"] else "")), "heroPhonePoster": m["dir"] + "film.jpg",
                       "bgTop": cs.get("bgTop", ""), "bgPage": cs.get("bgPage", "")}
    data = {
        "base": B, "email": C.EMAIL, "site": C.site, "socials": C.socials,
        "letters": C.LETTERS, "short": C.LETTER_SHORT, "services": C.SERVICES,
        "stories": stories, "cases": cases, "caseOrder": [w["slug"] for w in works if w.get("case")],
        "listIntro": C.list_intro, "about": C.about, "footer": C.footer,
        "clients": [{"name": w["client"], "slug": w["slug"]} for w in C.clients],
        "industries": sorted({w["ind"] for w in C.works}),
        "experiments": C.experiments,
    }
    return data


# ---------- the shell ----------
MARK = ('<svg class="mark at-12" viewBox="0 0 148 80" role="img" aria-label="%s">'
        '<path d="M3 40a37 37 0 0 1 74 0Z"/><path d="M71 40a37 37 0 0 0 74 0Z"/></svg>')


def head(title, desc, path, extra=""):
    url = C.DOMAIN + B + path
    return """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{t}</title>
<meta name="description" content="{d}">
<link rel="canonical" href="{u}">
<meta property="og:type" content="website"><meta property="og:title" content="{t}"><meta property="og:description" content="{d}"><meta property="og:url" content="{u}">
<meta name="theme-color" content="#FFFCF2" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#252422" media="(prefers-color-scheme: dark)">
<link rel="icon" href="{b}favicon.svg" type="image/svg+xml">
<link rel="preload" href="{b}fonts/GeneralSans-Variable.woff2" as="font" type="font/woff2" crossorigin>
{x}</head>
""".format(t=E(title), d=E(desc), u=E(url), b=B, x=extra)


def header(home_href):
    s = C.site
    return """<header class="site-head">
  <span class="at-1"><a class="h-t" href="{b}" aria-label="{n}, to the project list">{n}</a></span>
  <span class="meta-num at-3 hd-x" id="clock" title="{tz}">00:00:00</span>
  <span class="meta-num at-4 hd-x" id="counter" title="{cl}">00000000000</span>
  <nav class="menu at-7" aria-label="Projects">
    <a class="menu-k" href="{b}">Projects:</a>
    <button type="button" class="nav-link" data-view="abcd" aria-pressed="true">List</button>
    <button type="button" class="nav-link" data-view="grid" aria-pressed="false">Grid</button>
    <button type="button" class="nav-link" data-view="sphere" aria-pressed="false">3D</button>
  </nav>
  <nav class="menu at-10" aria-label="Me"><button type="button" class="nav-link" data-view="about" aria-pressed="false">About</button><a class="nav-link" href="{b}lab/">Lab</a></nav>
  <span class="at-11 hd-x"><span class="est-sq">■</span>Est. <span class="year">{est}</span></span>
  {mark}
</header>
""".format(b=B, n=E(s["name"]), tz=E(s["tz_label"]), cl=E(s["counter_label"]), est=s["est"], mark=MARK % E(s["name"]))


def lab_box():
    return """    <div class="lab" id="lab">
      <canvas id="labCanvas"></canvas><pre class="lab-ascii" id="labText" hidden></pre>
      <div class="lab-ui" id="labUI"></div><i class="lab-ring" id="labRing" aria-hidden="true"></i>
      <button type="button" class="lab-shuffle" id="labShuffle">🔀 Shuffle</button>
      <a class="lab-all" href="{b}lab/">All experiments →</a>
    </div>""".format(b=B)


def footer():
    s, f = C.site, C.footer
    soc = dict(C.socials)
    return """  <footer class="foot">
    <div class="foot-head">
    <div class="foot-top">
      <a class="foot-ig" href="{ig}" target="_blank" rel="noopener">Instagram</a>
      <a class="foot-li" href="{li}" target="_blank" rel="noopener">LinkedIn</a>
      <span class="foot-tag">{tag}</span>
    </div>
    <div class="foot-logo" aria-label="{n}"><span>{wm}</span></div>
    <div class="foot-info">
      <p class="foot-c1">{n}<br><span>{city}, Malaysia</span><br><br><a href="mailto:{em}">{em}</a><br><br><a href="{b}privacy/">Privacy</a></p>
      <p class="foot-c2">{role}<br><span>Kuala Lumpur · Johor Bahru</span><br><br><a href="{gh}" target="_blank" rel="noopener">GitHub</a><br><a href="{be}" target="_blank" rel="noopener">Behance</a></p>
      <p class="foot-about">{about}</p>
    </div>
    </div>
{lab}
  </footer>
""".format(ig=soc["Instagram"], li=soc["LinkedIn"], gh=soc["GitHub"], be=soc["Behance"], tag=E(f["tag"]), n=E(s["name"]),
           wm=E(s["wordmark"]), city=E(s["city"]), em=C.EMAIL, b=B, role=E(s["role"]), about=E(f["about"]), lab=lab_box())


def about_html():
    a = C.about
    soc = dict(C.socials)
    me = ('%s <a class="ab-ext" href="mailto:%s" aria-label="Copy my address">↗</a>' % (E(C.site["name"]), C.EMAIL))
    heads = "\n".join('    <div class="ab-h tx" role="heading" aria-level="1" data-bs="%d">%s</div>' % (i, E(h).replace("\n", "<br>"))
                      for i, h in enumerate(a["heads"]))
    intros = "\n".join('      <p class="ab-intro%s tx" data-bs="%s">%s</p>' % (" ab-intro-plain" if plain else " ab-intro-bs", bs, t.replace("{me}", me))
                       for bs, plain, t in a["intros"])
    clients = "".join('<li class="tx"><a href="%scase/%s/" data-case="%s">%s</a></li>' % (B, w["slug"], w["slug"], E(w["client"])) for w in C.clients)
    tools = "".join('<li class="tx">%s</li>' % E(t) for t in a["tools"])
    inds = "".join('<li class="tx">%s</li>' % E(t) for t in sorted({w["ind"] for w in C.works}))
    work = "\n".join('      <p class="ab-txt tx" data-bs="%s">%s</p>' % (bs, E(t)) for bs, t in a["work_texts"])
    steps = "\n".join("""  <section class="ab-sec ab-step" id="ab-step%d">
    <p class="ab-letter tx">%d</p>
    <div class="ab-body"><p class="ab-txt tx">%s – %s</p></div>
  </section>""" % (i + 1, i + 1, E(n), E(t)) for i, (n, t) in enumerate(a["steps"]))
    rates = "\n".join("""  <section class="ab-sec ab-price" id="ab-rate-%d">
    <p class="ab-letter ab-letter-wide tx">%s</p>
    <div class="ab-body">
      <p class="ab-txt tx">%s</p>
      <div class="ab-prices"><p class="ab-pr-k tx">Details</p>%s</div>
    </div>
  </section>""" % (i + 1, E(n), E(t), "".join('<p class="ab-pr tx"><span>%s</span> <span>%s</span></p>' % (E(k), E(v)) for k, v in rows))
                      for i, (n, t, rows) in enumerate(a["rates"]))
    faq = "\n".join("""  <section class="ab-sec ab-price" id="ab-q-%d">
    <p class="ab-letter ab-letter-wide tx">%s</p>
    <div class="ab-body"><p class="ab-txt tx">%s</p></div>
  </section>""" % (i + 1, E(q), E(t)) for i, (q, t) in enumerate(a["faq"]))
    letters = "\n".join("""  <section class="ab-sec ab-abcd-sec" id="ab-%s" data-l="%s">
    <p class="ab-letter tx">%s</p>
    <div class="ab-body"><p class="ab-txt tx">%s</p><div class="ab-list"><p class="ab-k tx">%s</p><div class="ab-rows" data-kind="%s"></div></div></div>
  </section>""" % (L.lower(), L, L, E(t), E(C.LETTERS[L]), L) for L, t in a["letters"].items())
    return """<section class="about" id="about" aria-label="About {n}" data-bs="1">
  <canvas class="ab-trail" aria-hidden="true"></canvas>
  <div class="ab-bar">
    <label class="ab-bs">
      <input type="range" id="abBs" min="0" max="3" step="0.01" value="1" aria-label="Less or more words">
      <span class="ab-bs-ends"><span>Less</span><span>More</span></span>
    </label>
    <a class="ab-go ab-go-studio tx" href="#ab-top">The person</a>
    <span class="ab-abcd" id="abAbcd"></span>
    <a class="ab-go ab-go-contact tx" href="#ab-contact">Contact</a>
  </div>

  <div class="ab-top" id="ab-top">
{heads}
    <div class="ab-intros">
{intros}
    </div>
  </div>

  <div class="ab-info" id="ab-contact">
    <div><p class="ab-k tx">Based in</p><p class="tx ab-hang"><i>▼</i><a class="ab-map" href="https://www.google.com/maps/search/?api=1&amp;query=Kuala+Lumpur" target="_blank" rel="noopener">Kuala Lumpur,</a> <a class="ab-map" href="https://www.google.com/maps/search/?api=1&amp;query=Johor+Bahru" target="_blank" rel="noopener">Johor Bahru</a></p></div>
    <div>
      <p class="ab-k tx">Contact</p>
      <p class="tx"><i>→</i><a href="mailto:{em}">{em}</a></p>
      <p class="tx"><i>@</i><a href="{ig}" target="_blank" rel="noopener">shazwan.sites</a></p>
      <p class="ab-k ab-gap tx">Follow</p>
      <p class="tx"><i>✶</i><a href="{ig}" target="_blank" rel="noopener">Instagram</a></p>
      <p class="tx"><i></i><a href="{li}" target="_blank" rel="noopener">LinkedIn</a></p>
      <p class="tx"><i></i><a href="{gh}" target="_blank" rel="noopener">GitHub</a></p>
      <p class="tx"><i></i><a href="{be}" target="_blank" rel="noopener">Behance</a></p>
    </div>
    <div><p class="ab-k tx">Clients</p><ul class="ab-ul" id="aboutClients">{clients}</ul></div>
    <div><p class="ab-k tx">Built with</p><ul class="ab-ul">{tools}</ul><p class="ab-k ab-gap tx">Industries</p><ul class="ab-ul">{inds}</ul></div>
  </div>

  <div class="ab-media">
    <div class="ab-box">
      <p class="ab-box-hd tx">{boxh}</p>
      <div class="ab-box-ft">
        <div class="ab-box-cols">
          <p class="tx">{n}<br><span class="m">{city}, Malaysia</span><br><br><span class="m">{em}</span><br><br><a class="m" href="{b}privacy/">Privacy</a></p>
          <p class="tx">{role}<br><span class="m">Kuala Lumpur · Johor Bahru</span><br><br><span class="m">@shazwan.sites</span></p>
        </div>
        <div class="ab-box-row tx"><a href="{li}" target="_blank" rel="noopener">LinkedIn</a><a href="{ig}" target="_blank" rel="noopener">Instagram</a><span class="ab-org">GitHub: zebwan</span><span class="ab-est">■ Est {est}</span></div>
      </div>
    </div>
    <img class="ab-photo" src="{b}img/portrait.jpg" alt="Shazwan Norisham" loading="lazy" width="850" height="1000">
  </div>

  <section class="ab-sec" id="ab-work">
    <p class="ab-letter ab-letter-wide tx">Working with me</p>
    <div class="ab-body">
{work}
      <div class="ab-list"><p class="ab-k tx">What I do</p><div class="ab-rows" data-kind="S"></div></div>
    </div>
  </section>
{steps}
  <section class="ab-sec ab-term" id="ab-rates">
    <p class="ab-letter ab-letter-wide tx">Rates</p>
  </section>
{rates}
  <section class="ab-sec ab-price ab-price-end">
    <div class="ab-body"><p class="ab-txt tx">{rend}</p></div>
  </section>
  <section class="ab-sec ab-term" id="ab-questions">
    <p class="ab-letter ab-letter-wide tx">Questions</p>
  </section>
{faq}
  <section class="ab-sec ab-term ab-hd-sec" id="ab-abcd">
    <div class="ab-hd" id="abHd" aria-label="A B C D"></div>
  </section>
{letters}
</section>
""".format(n=E(C.site["name"]), heads=heads, intros=intros, em=C.EMAIL, ig=soc["Instagram"], li=soc["LinkedIn"], gh=soc["GitHub"],
           be=soc["Behance"], clients=clients, tools=tools, inds=inds, boxh=E(a["box_head"]), city=E(C.site["city"]),
           b=B, role=E(C.site["role"]), est=C.site["est"], work=work, steps=steps, rates=rates, rend=E(a["rates_end"]),
           faq=faq, letters=letters)


def noscript(data):
    items = "".join('<li><a href="%sstory/%s/">%s</a>, %s, %s</li>' % (B, s["slug"], E(s["t"]), E(s["type"]), s["year"]) for s in data["stories"])
    cases = "".join('<li><a href="%scase/%s/">%s, case study</a></li>' % (B, c, E(data["cases"][c]["t"])) for c in data["caseOrder"])
    return ('<noscript><div style="padding:120px 16px;font-size:24px;line-height:1.2;max-width:40em"><h1>%s is a web designer and developer in %s.</h1>'
            '<p>%s</p><h2>Case studies</h2><ul>%s</ul><h2>All work</h2><ul>%s</ul><p><a href="mailto:%s">%s</a></p>'
            '<p><a href="%sllms.txt">In plain text</a> · <a href="%slab/">Lab</a> · <a href="%sprivacy/">Privacy</a></p></div></noscript>'
            % (E(C.site["name"]), E(C.site["where"]), E(C.site["line"]), cases, items, C.EMAIL, C.EMAIL, B, B, B))


def shell(data, title, desc, path, ver):
    s = C.site
    css = '<link rel="stylesheet" href="{b}css/site.css?v={v}">\n<link rel="stylesheet" href="{b}css/stage.css?v={v}">\n<link rel="stylesheet" href="{b}css/lab.css?v={v}">\n'.format(b=B, v=ver)
    boot = ("<script>(function(){var d=document.documentElement,p=location.pathname,b=%s;"
            "var front=(p===b||p===b+'index.html')&&!location.hash&&!/(^|&)nohello/.test(location.search.slice(1));"
            "var lab=/\\/lab\\/?$/.test(document.referrer||'');if(lab)d.classList.add('from-lab');"
            "if(front&&!lab)d.classList.add('hello');"
            "try{var c=sessionStorage.getItem('sp-bg');if(c&&lab){d.style.setProperty('--carry',c);d.classList.add('carry');sessionStorage.removeItem('sp-bg')}}catch(e){}"
            "})();</script>\n") % json.dumps(B)
    return (head(title, desc, path, css + boot) + "<body>\n"
            + '<div class="hello-hero" id="hello" aria-hidden="true"><p class="h-a"><span>%s</span></p><p class="h-b">%s</p></div>\n' % (E(s["name"]), E(s["tagline"]))
            + header(B)
            + """
<main class="stage" id="stage" aria-label="Work archive">
  <div class="marks" id="marks" aria-hidden="true"></div>
  <div class="world" id="world"></div>
  <div class="infos" id="infos" aria-hidden="true"></div>
  <div class="intro" id="intro" aria-hidden="true"><i></i></div>
  <canvas class="sph" id="sph" aria-hidden="true"></canvas>
  <div class="lens" aria-hidden="true"></div>
  <div class="labels" id="labels" aria-hidden="true"></div>
</main>
""" + noscript(data) + """
<section class="matrix" id="matrix" aria-label="Index"><div class="mx-title" id="mxTitle" role="heading" aria-level="1"><span class="mx-tx mx-a">%s</span> <span class="mx-tx mx-b">%s</span></div><div class="halves" id="halves"></div>
%s</section>
<section class="case" id="case" aria-label="Case study">
  <div class="cs-band" aria-hidden="true"></div>
  <div class="cs-bar"><button type="button" class="cs-back">← All work</button><span class="cs-count"></span><button type="button" class="cs-next"></button></div>
  <div class="cs-body"></div>
</section>
""" % (E(s["tagline"]), E(s["line"]), footer())
            + about_html()
            + """
<div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Story">
  <div class="lb-back" id="lbBack"></div>
  <div class="lb-stage" id="lbStage">
    <div class="lb-nb lb-nb-prev" id="lbPrev" aria-hidden="true"></div>
    <div class="lb-frame" id="lbFrame">
      <div class="lb-strip" id="lbStrip"></div>
      <div class="lb-bars" id="lbBars"></div>
      <button type="button" class="lb-ic lb-fs" id="lbFs" aria-label="Full screen"><svg class="ic-out" viewBox="0 0 19 19"><path d="M1 6V1h5M13 1h5v5M18 13v5h-5M6 18H1v-5"/></svg><svg class="ic-in" viewBox="0 0 19 19"><path d="M6 1v5H1M18 6h-5V1M13 18v-5h5M1 13h5v5"/></svg></button>
      <button type="button" class="lb-ic lb-close" id="lbX" aria-label="Close"><svg viewBox="0 0 19 19"><path d="M2 2l15 15M17 2L2 17"/></svg></button>
      <div class="lb-ui" id="lbUi">
        <button type="button" class="lb-pill lb-snd" id="lbSnd" aria-label="Sound" aria-pressed="false" hidden>♫</button>
        <a class="lb-pill lb-link" id="lbLink" href="#" hidden></a>
        <button type="button" class="lb-pill lb-i" id="lbI" aria-label="Info" aria-expanded="false">i</button>
      </div>
      <div class="lb-drawer" id="lbDrawer" aria-hidden="true"><i class="lb-grab" id="lbGrab"></i><div class="lb-dr" id="lbDr"></div></div>
    </div>
    <div class="lb-nb lb-nb-next" id="lbNext" aria-hidden="true"></div>
  </div>
</div>
<div class="peek" id="peek" aria-hidden="true"><img alt=""><video muted playsinline loop></video></div>
<div class="cursor" id="cursor" aria-hidden="true"><span></span></div>
<div class="sr-live" id="srLive" aria-live="polite"></div>
"""
            + '<script src="{b}js/data.js?v={v}"></script>\n<script src="{b}js/lab.js?v={v}"></script>\n<script src="{b}js/stage.js?v={v}"></script>\n<script src="{b}js/core.js?v={v}"></script>\n<script src="{b}js/list.js?v={v}"></script>\n<script src="{b}js/story.js?v={v}"></script>\n<script src="{b}js/about.js?v={v}"></script>\n<script src="{b}js/case.js?v={v}"></script>\n<script src="{b}js/app.js?v={v}"></script>\n'.format(b=B, v=ver)
            + "</body>\n</html>\n")


def write(rel, text):
    p = SITE / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding="utf-8")


def version(data=None):
    h = hashlib.sha1()
    if data is not None:   # the content too, so a change to data.js alone still gets a fresh ?v=
        h.update(json.dumps(data, sort_keys=True).encode())
    for f in ("css/site.css", "css/stage.css", "css/lab.css", "js/app.js", "js/core.js", "js/list.js", "js/story.js", "js/about.js", "js/case.js", "js/stage.js", "js/lab.js", "js/labpage.js", "js/pages.js"):
        p = SITE / f
        if p.exists():
            h.update(p.read_bytes())
    return h.hexdigest()[:8]


def lab_page(data, ver):
    """/lab/: one experiment full screen, the header over it. lab.js (window.LabPage) fills it."""
    s = C.site
    css = '<link rel="stylesheet" href="{b}css/site.css?v={v}">\n<link rel="stylesheet" href="{b}css/lab.css?v={v}">\n'.format(b=B, v=ver)
    boot = "<script>(function(){var d=document.documentElement;try{var c=sessionStorage.getItem('sp-bg');if(c){d.style.setProperty('--carry',c);d.classList.add('carry');sessionStorage.removeItem('sp-bg')}}catch(e){}})();</script>\n"
    return (head("Lab: code experiments by " + s["name"], "Small code experiments by " + s["name"] + ": grids, type, particles, a flock and a drawing tool.", "lab/", css + boot)
            + '<body class="labpage" data-view="lab">\n' + header(B).replace('aria-pressed="true">List', 'aria-pressed="false">List')
            + """<main class="lp" id="lp">
  <canvas class="lp-canvas" id="lpCanvas"></canvas><pre class="lab-ascii lp-ascii" id="lpText" hidden></pre>
  <div class="lab-ui lp-ui" id="lpUI"></div>
  <div class="lp-pills">
    <button type="button" class="lp-pill lp-choose" id="lpChoose" aria-expanded="false">Choose experiment</button>
    <div class="lp-list" id="lpList" hidden></div>
    <div class="lp-pill lp-info" id="lpInfo"></div>
  </div>
</main>
<div class="cursor" id="cursor" aria-hidden="true"><span></span></div>
"""
            + '<script src="{b}js/data.js?v={v}"></script>\n<script src="{b}js/lab.js?v={v}"></script>\n<script src="{b}js/labpage.js?v={v}"></script>\n'.format(b=B, v=ver)
            + "</body>\n</html>\n")


def privacy_page(ver):
    s = C.site
    en, ms = C.privacy["en"], C.privacy["ms"]
    css = '<link rel="stylesheet" href="{b}css/site.css?v={v}">\n'.format(b=B, v=ver)
    body = lambda lang, t, ps, hid: '<article class="pv-doc" lang="%s"%s><h1 class="pv-h">%s</h1>%s</article>' % (
        lang, " hidden" if hid else "", E(t), "".join('<p class="pv-p">%s</p>' % E(p) for p in ps))
    return (head("Privacy · " + s["name"], "How this website handles your data: no cookies, no tracking, no analytics.", "privacy/", css)
            + '<body class="pvpage" data-view="privacy">\n' + header(B).replace('aria-pressed="true">List', 'aria-pressed="false">List')
            + '<main class="pv">\n<div class="pv-lang"><button type="button" data-lang="en" aria-pressed="true">English</button><button type="button" data-lang="ms" aria-pressed="false">Bahasa Melayu</button></div>\n'
            + body("en", en[0], en[1], False) + body("ms", ms[0], ms[1], True)
            + '\n<p class="pv-back"><a href="%s">← Back to the work</a></p>\n</main>\n' % B
            + '<script src="{b}js/data.js?v={v}"></script>\n<script src="{b}js/pages.js?v={v}"></script>\n'.format(b=B, v=ver)
            + "</body>\n</html>\n")


def main():
    data = build_data()
    ver = version(data)
    write("js/data.js", "// Made by build/build.py from build/content.py. Edit that, not this.\nwindow.SITE = " + json.dumps(data, ensure_ascii=False, indent=1) + ";\n")
    s = C.site
    pages = [("index.html", s["title"], s["description"], "")]
    pages.append(("about/index.html", "About · " + s["name"], "About " + s["name"] + ": how I work, what I build and what it costs.", "about/"))
    for c in data["caseOrder"]:
        cs = data["cases"][c]
        pages.append(("case/%s/index.html" % c, cs["t"] + ", case study · " + s["name"], cs["head"], "case/%s/" % c))
    for st in data["stories"]:
        pages.append(("story/%s/index.html" % st["slug"], st["t"] + " · " + s["name"], st["text"][1] if len(st["text"]) > 1 else st["t"], "story/%s/" % st["slug"]))
    for rel, t, d, path in pages:
        write(rel, shell(data, t, d, path, ver))
    write("404.html", shell(data, s["title"], s["description"], "", ver).replace('<link rel="canonical"', '<meta name="robots" content="noindex"><link rel="canonical"', 1))
    write("lab/index.html", lab_page(data, ver))
    write("privacy/index.html", privacy_page(ver))
    urls = [C.DOMAIN + B + p for _, _, _, p in pages] + [C.DOMAIN + B + "lab/", C.DOMAIN + B + "privacy/"]
    write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
          + "".join("  <url><loc>%s</loc></url>\n" % u for u in urls) + "</urlset>\n")
    write("robots.txt", "User-agent: *\nAllow: /\nSitemap: %s%ssitemap.xml\n" % (C.DOMAIN, B))
    lines = ["# %s" % s["name"], "", "> %s" % s["description"], "", "Email: %s" % C.EMAIL, "", "## Case studies"]
    lines += ["- [%s](%s%scase/%s/): %s" % (data["cases"][c]["t"], C.DOMAIN, B, c, data["cases"][c]["head"]) for c in data["caseOrder"]]
    lines += ["", "## All work"] + ["- [%s](%s%sstory/%s/): %s, %s. %s" % (st["t"], C.DOMAIN, B, st["slug"], st["type"], st["year"], st["url"]) for st in data["stories"]]
    lines += ["", "## Rates"] + ["- %s: %s" % (n, dict(rows)["Price"]) for n, _, rows in C.about["rates"]]
    write("llms.txt", "\n".join(lines) + "\n")
    write("favicon.svg", '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 148 148"><rect width="148" height="148" rx="28" fill="#252422"/>'
          '<g transform="translate(0 34)" fill="#EB5E28"><path d="M3 40a37 37 0 0 1 74 0Z"/><path d="M71 40a37 37 0 0 0 74 0Z"/></g></svg>\n')
    (SITE / ".nojekyll").write_text("")
    host = re.sub(r"^https?://", "", C.DOMAIN).strip("/")
    if B == "/" and "github.io" not in host:   # GitHub Pages custom domain
        (SITE / "CNAME").write_text(host + "\n")
    print("built", len(pages) + 3, "pages, version", ver)


if __name__ == "__main__":
    main()
