# ============================================================
# SHAZWAN PORTFOLIO: ALL SITE CONTENT
# Edit this file to change any text, link or picture, then run:  python3 build/build.py
# Media for each work lives in docs/media/<slug>/ (p1-p4 phone stills, film.mp4 phone scroll film,
# d1-d5 + dfilm.mp4 desktop, live sites only).
# ============================================================

import os
# Where the site lives. Now: https://zebwan.github.io/shazwanportfolio/
# Once the domain is connected: BASE = "/" and DOMAIN = "https://<the domain>", then rebuild and push.
BASE = os.environ.get("SP_BASE", "/shazwanportfolio/")
DOMAIN = os.environ.get("SP_DOMAIN", "https://zebwan.github.io")   # share links and the sitemap

EMAIL = "zebwan00@gmail.com"

site = {
    "name": "Shazwan Norisham",               # header, top left
    "first": "Shazwan",
    "wordmark": "SHAZWANSITES",                    # the giant footer logotype
    "tagline": "A web designer.",             # first screen line 2, List title
    "line": "Clean, modern websites for SMEs, brands and growing businesses.",   # List title, right half
    "role": "Web Designer & Developer",
    "city": "Kuala Lumpur",
    "where": "Kuala Lumpur and Johor Bahru, Malaysia",
    "tz": "Asia/Kuala_Lumpur",
    "tz_label": "Local time in Kuala Lumpur",
    "est": "2024",
    "counter_label": "Days since the first website",
    "counter_from": "2024-01-01",
    "title": "Shazwan Norisham, web designer and developer in Malaysia",
    "description": "Shazwan Norisham designs and builds clean, modern websites for SMEs, brands and growing businesses in Kuala Lumpur, Johor Bahru and beyond.",
}

socials = [
    ("Instagram", "https://www.instagram.com/shazwan.sites"),
    ("LinkedIn", "https://www.linkedin.com/in/mohd-shazwan-norisham-40b2aa284"),
    ("GitHub", "https://github.com/zebwan"),
    ("Behance", "https://behance.net/mohdzebwan"),
]

# The four letters of the index. Every work has one. Hover a letter to spell it out.
LETTERS = {"A": "Art direction", "B": "Business", "C": "Commerce", "D": "Dining"}
LETTER_SHORT = {"A": "Art", "B": "Business", "C": "Commerce", "D": "Dining"}

SERVICES = ["Landing pages", "Business websites", "Redesigns", "Web design", "Web development",
            "WordPress and Elementor", "Framer", "Custom code", "Motion and interaction", "Mobile-first layouts"]

# ---------------------------------------------------------------------------------------------
# WORKS. group: live | concept.  l: letter.  ind: industry.  text: the story's text slide (line 1 big, line 2 small).
# info: the story's info drawer.  case: True = has a case page (/case/<slug>).
# ---------------------------------------------------------------------------------------------
works = [
    dict(slug="aksb", t="AKSB Global", client="AKSB Global", type="Corporate website", group="live", l="B", year="2026",
         ind="Engineering", url="https://aksbglobal.com", case=True,
         tags=["Corporate", "Multi-page", "Motion"],
         text=["A corporate site for\nAKSB Global.", "Highway maintenance and engineering, told through five core scopes, the project portfolio and the certifications behind them."],
         info=["AKSB Global is a highway maintenance and engineering company. It needed a corporate website that shows the size of the work and makes it easy to see what the company actually does.",
               "The site is built around the five core business scopes, each with its own panel, followed by the infrastructure portfolio and a moving strip of certifications.",
               "Smooth scrolling, line-by-line text reveals and a blue-first palette keep it calm and serious, with orange saved for the enquiry button."]),
    dict(slug="bungkus", t="Bungkus Production", client="Bungkus Production", type="Studio website", group="live", l="B", year="2026",
         ind="Creative", url="https://bungkusproduction.my", case=True,
         tags=["Studio", "Film", "Web"],
         text=["A home for\nBungkus Production.", "A production house for film, social content and websites. The work up front, the services one tap away, enquiries straight to WhatsApp."],
         info=["Bungkus Production makes films, social content and websites for brands. The site had to show both sides of the studio without feeling like two businesses.",
               "Five pages: Home, Work, Services, About and Contact. The work leads, every service sits on one page with its own anchor, and enquiries go straight to WhatsApp.",
               "A light palette with the studio's orange, and the B mark with its red play triangle carried through the whole site."]),
    dict(slug="niners", t="9NERS Studio", client="9NERS Detailing Studio", type="Business website", group="live", l="B", year="2026",
         ind="Automotive", url="https://9nersstudio.com", case=True,
         tags=["Detailing", "Services", "Booking"],
         text=["A detailing studio\nin Johor Bahru.", "Services first: every package, its price and a WhatsApp button, one tap away. Black and hot pink, as the studio asked."],
         info=["9NERS Detailing Studio details cars and bikes in Johor Bahru. The studio wanted its services online first, with the product shop to follow later.",
               "Each service opens like an accordion to show its tiers, durations and prices, with its own WhatsApp button, so a customer can book straight from the package they want.",
               "Black and hot pink, no moving text and no curly fonts: the brief was clear about what the studio did and didn't like. A before-and-after slider shows the work on the home page."]),
    dict(slug="motosaka", t="Motosaka", client="Motosaka Detailing", type="Business website", group="live", l="B", year="2026",
         ind="Automotive", url="https://motosakadetailing.com", case=True,
         tags=["Detailing", "Monochrome", "One page"],
         text=["Motorcycle detailing,\nin black and white.", "A monochrome site for a motorcycle detailing studio in Skudai, Johor Bahru: services, prices and reviews in one long, calm page."],
         info=["Motosaka Detailing is a motorcycle detailing studio in Skudai, Johor Bahru.",
               "The site is a single long page in black and white: the services and their prices, the studio's reviews, and the way to get in touch, with nothing in between.",
               "Every text, price and picture lives in one content file, so updating a package is a one-line change."]),
    dict(slug="nelfar", t="Nelfar Zulkifli", client="Nelfar Zulkifli", type="Personal website", group="live", l="B", year="2026",
         ind="Property", url="https://nelfarzulkifli.com", case=True,
         tags=["Personal", "Property", "Portfolio"],
         text=["A personal site for\nNelfar Zulkifli.", "Property and strata management in Johor Bahru, told through her projects and years of field experience."],
         info=["Nelfar Zulkifli works in property and strata management in Johor Bahru.",
               "Her site is a personal portfolio: who she is, the developments she has managed and the experience behind them, laid out so a developer or a residents' committee can see her track record quickly.",
               "Built as a fast static site on its own domain."]),
    dict(slug="weekend-crumbs", t="Weekend Crumbs", client="Weekend Crumbs", type="Bakery concept", group="concept", l="D", year="2026",
         ind="Food and drink", url="https://zebwan.github.io/weekendcrumbs/",
         tags=["Bakery", "Concept"],
         text=["A neighbourhood bakery\nin Bangsar.", "Slow-fermented bread, kaya butter croissants and a proper cup of kopi."],
         info=["A neighbourhood bakery concept in Bangsar for slow-fermented bread, kaya butter croissants and a proper cup of kopi.",
               "A concept: the bakery is made up, the website is real and fully built."]),
    dict(slug="dins", t="Din's Smash Burgers", client="Din's Smash Burgers", type="Burger shop concept", group="concept", l="D", year="2026",
         ind="Food and drink", url="https://zebwan.github.io/dins-crave/",
         tags=["Burgers", "Concept"],
         text=["Loud burgers\nfrom SS2.", "A playful smash-burger concept with the full menu, the ingredients, five locations and a party-order form."],
         info=["A loud, playful smash-burger concept from SS2, PJ, with a full menu, ingredients, five locations and a party-order form.",
               "A concept: the burger shop is made up, the website is real and fully built."]),
    dict(slug="half-past-nine", t="Half Past Nine", client="Half Past Nine", type="Café concept", group="concept", l="D", year="2026",
         ind="Food and drink", url="https://zebwan.github.io/halfpastnine/",
         tags=["Café", "Concept"],
         text=["Slow mornings\nin TTDI.", "Small-batch coffee, hojicha, fresh bakes, monthly events and table booking."],
         info=["A slow-morning café concept in TTDI with small-batch coffee, hojicha, fresh bakes, monthly events and table booking.",
               "A concept: the café is made up, the website is real and fully built."]),
    dict(slug="fluffed", t="Fluffed Café", client="Fluffed Café", type="Cake ordering concept", group="concept", l="C", year="2026",
         ind="Food and drink", url="https://zebwan.github.io/fluffed-cafe/",
         tags=["Ordering", "Concept"],
         text=["Cakes, ordered\nin three taps.", "Pick a cake, pick a size, send the order over WhatsApp."],
         info=["A cake-ordering site for a neighbourhood café in Taman Paramount, PJ, where customers pick a cake and a size and send the order over WhatsApp.",
               "A concept: a design and build study, not a client project."]),
    dict(slug="embun", t="Embun", client="Embun", type="Skincare store concept", group="concept", l="C", year="2026",
         ind="Beauty", url="https://zebwan.github.io/embun/",
         tags=["Store", "Concept"],
         text=["Natural skincare,\nfrom Malaysia.", "A full store: the catalogue, collections, a journal and a mock checkout."],
         info=["A natural-skincare store concept for a Malaysian brand, with a full product catalogue, collections, a journal and a mock checkout.",
               "A concept: the brand is made up, the store is real and fully built."]),
    dict(slug="tatzmy", t="TatzMy Studio", client="TatzMy Studio", type="Tattoo studio concept", group="concept", l="A", year="2026",
         ind="Creative", url="https://zebwan.github.io/tatzmy/",
         tags=["Tattoo", "Concept"],
         text=["Custom tattoos in\nKuala Lumpur.", "Bornean tribal, oriental and fine-line work, with the artists and the booking up front."],
         info=["A custom tattoo studio concept in Kuala Lumpur covering Bornean tribal, oriental and fine-line work.",
               "A concept: the studio is made up, the website is real and fully built."]),
    dict(slug="chup", t="Chup Studio", client="Chup Studio", type="Fashion house concept", group="concept", l="A", year="2026",
         ind="Fashion", url="https://zebwan.github.io/chup/",
         tags=["Fashion", "Concept"],
         text=["A fashion house,\ncalm and bold.", "Calm layouts, bold type and smooth motion."],
         info=["A fashion-house concept built around calm layouts, bold typography and smooth motion.",
               "A concept: the label is made up, the website is real and fully built."]),
    dict(slug="imagify", t="Imagify", client="Imagify", type="Visual studio concept", group="concept", l="A", year="2026",
         ind="Creative", url="https://zebwan.github.io/imagify/",
         tags=["Studio", "Concept"],
         text=["A visual studio for\nidentity, image and film.", "Minimal on purpose: the work does the talking."],
         info=["A minimal visual-studio concept working across identity, image and film.",
               "A concept: the studio is made up, the website is real and fully built."]),
    dict(slug="seri-ampuan", t="Seri Ampuan", client="Seri Ampuan", type="Residence concept", group="concept", l="A", year="2026",
         ind="Property", url="https://zebwan.github.io/seri-ampuan/",
         tags=["Property", "Concept"],
         text=["Low-rise living\nin Penang.", "Long scroll transitions and full-bleed photography."],
         info=["A low-rise residence concept in Penang, carried by long scroll transitions and full-bleed photography.",
               "A concept: the development is made up, the website is real and fully built."]),
    dict(slug="meranti-works", t="Meranti Works", client="Meranti Works", type="Contractor concept", group="concept", l="B", year="2026",
         ind="Construction", url="https://zebwan.github.io/meranti-works/",
         tags=["Construction", "Concept"],
         text=["Build and renovate\nin the Klang Valley.", "A contractor site with service, project and location pages."],
         info=["A contractor and renovation company concept for the Klang Valley, with service, project and location pages.",
               "A concept: the company is made up, the website is real and fully built."]),
]

# Code experiments: the footer's Lab box and the /lab page. Each is also a story in the index.
experiments = [
    dict(slug="grid", t="Grid", info="A field of squares that round off around the pointer. Click to flip it."),
    dict(slug="line-type", t="Line Type", info="Letters drawn with horizontal lines that thicken inside the type. Write your own."),
    dict(slug="ascii", t="ASCII", info="The name as a field of characters, rolling sideways. Type your own message."),
    dict(slug="murmuration", t="Murmuration", info="Letters flock into the name and scatter from the pointer."),
    dict(slug="particles", t="Particles", info="A grid of plus shapes on springs. Press and drag to send ripples through it."),
    dict(slug="click-particles", t="Click Particles", info="Half circles pushed around by an invisible leader that follows the pointer. Click to scatter them."),
    dict(slug="draw", t="Draw", info="The name, stamped wherever the pointer goes."),
]

clients = [w for w in works if w["group"] == "live"]

# ---------------------------------------------------------------------------------------------
# CASE PAGES (live sites). Blocks, in order:
#   ("text", role, side, text)   role: body | heading | display | strap | info | detail; side: left | right
#   ("media", size, file, ratio) size: 12 | 6 | 3 | 2 | bleed; file in the work's media folder; ratio "16:10", "9:16", "orig"
#   ("box", tone, text)          tone: paper | ink | accent
#   ("slides", size, [files], ratio)
# ---------------------------------------------------------------------------------------------
def _phones(size=3):
    return [("media", size, "p%d.jpg" % i, "9:16") for i in (1, 2, 3, 4)]

cases = {
    "aksb": dict(
        head="Five scopes, one company, a site that shows the size of the work.",
        facts=[("Client", "AKSB Global"), ("Year", "2026"), ("Scope", "Design and build, multi-page"), ("Industry", "Highway maintenance and engineering")],
        blocks=[("text", "body", "right", "AKSB Global maintains highways and runs engineering works. The old site didn't show the scale of that work. The new one leads with it."),
                ("media", 12, "dfilm.mp4", "16:10"),
                ("media", 6, "d2.jpg", "16:10"), ("media", 6, "d3.jpg", "16:10"),
                ("text", "heading", "left", "Five core scopes, each with its own panel."),
                *_phones(3),
                ("box", "ink", "Blue first. Orange only on the button that starts an enquiry."),
                ("slides", 12, ["d4.jpg", "d5.jpg", "d1.jpg"], "16:10"),
                ("text", "body", "left", "Smooth scrolling and line-by-line reveals give the pages a steady pace. The certifications run as a slow strip that can be dragged."),
                ("media", 6, "film.mp4", "9:16"), ("media", 6, "p2.jpg", "9:16")]),
    "bungkus": dict(
        head="Film, social and web under one roof, without feeling like two businesses.",
        facts=[("Client", "Bungkus Production"), ("Year", "2026"), ("Scope", "Design and build, five pages"), ("Industry", "Film and digital production")],
        blocks=[("text", "body", "right", "Bungkus Production makes films, social content and websites. The site puts the work first and keeps every service one tap away."),
                ("media", 12, "dfilm.mp4", "16:10"),
                ("media", 6, "d2.jpg", "16:10"), ("media", 6, "d3.jpg", "16:10"),
                ("text", "heading", "left", "One services page, four anchors: film, social, web and edit."),
                *_phones(3),
                ("box", "accent", "Enquiries go straight to WhatsApp."),
                ("slides", 12, ["d4.jpg", "d5.jpg", "d1.jpg"], "16:10"),
                ("media", 6, "film.mp4", "9:16"), ("media", 6, "p3.jpg", "9:16")]),
    "niners": dict(
        head="Services first, a WhatsApp button on every package.",
        facts=[("Client", "9NERS Detailing Studio"), ("Year", "2026"), ("Scope", "Design and build"), ("Industry", "Car and bike detailing")],
        blocks=[("text", "body", "right", "9NERS details cars and bikes in Johor Bahru. The studio wanted its services online first and the product shop later, so the site was built around booking."),
                ("media", 12, "dfilm.mp4", "16:10"),
                ("media", 6, "d2.jpg", "16:10"), ("media", 6, "d3.jpg", "16:10"),
                ("text", "heading", "left", "Every service opens to show its tiers, durations and prices."),
                *_phones(3),
                ("box", "ink", "Black and hot pink. No moving text, no curly fonts."),
                ("slides", 12, ["d4.jpg", "d5.jpg", "d1.jpg"], "16:10"),
                ("media", 6, "film.mp4", "9:16"), ("media", 6, "p4.jpg", "9:16")]),
    "motosaka": dict(
        head="One long page in black and white.",
        facts=[("Client", "Motosaka Detailing"), ("Year", "2026"), ("Scope", "Design and build, one page"), ("Industry", "Motorcycle detailing")],
        blocks=[("text", "body", "right", "Motosaka Detailing cleans and protects motorcycles in Skudai, Johor Bahru. The site keeps to what a rider needs: the services, the prices, the reviews and the way to book."),
                ("media", 12, "dfilm.mp4", "16:10"),
                ("media", 6, "d2.jpg", "16:10"), ("media", 6, "d3.jpg", "16:10"),
                ("text", "heading", "left", "Monochrome, so the bikes bring the colour."),
                *_phones(3),
                ("box", "paper", "Every text, price and picture lives in one content file."),
                ("slides", 12, ["d4.jpg", "d5.jpg", "d1.jpg"], "16:10"),
                ("media", 6, "film.mp4", "9:16"), ("media", 6, "p2.jpg", "9:16")]),
    "nelfar": dict(
        head="A track record you can read in a minute.",
        facts=[("Client", "Nelfar Zulkifli"), ("Year", "2026"), ("Scope", "Design and build, own domain"), ("Industry", "Property and strata management")],
        blocks=[("text", "body", "right", "Nelfar Zulkifli works in property and strata management in Johor Bahru. Her site is a personal portfolio of the developments she has managed and the experience behind them."),
                ("media", 12, "dfilm.mp4", "16:10"),
                ("media", 6, "d2.jpg", "16:10"), ("media", 6, "d3.jpg", "16:10"),
                ("text", "heading", "left", "Projects and field experience, laid out for a quick read."),
                *_phones(3),
                ("box", "accent", "A fast static site on its own domain."),
                ("slides", 12, ["d4.jpg", "d5.jpg", "d1.jpg"], "16:10"),
                ("media", 6, "film.mp4", "9:16"), ("media", 6, "p3.jpg", "9:16")]),
}

# ---------------------------------------------------------------------------------------------
# LIST: the index's first column
# ---------------------------------------------------------------------------------------------
list_intro = [
    "Shazwan Norisham is a web designer and developer in Kuala Lumpur and Johor Bahru.",
    "I help SMEs, brands and growing businesses turn their ideas into clean, modern websites: planned properly, designed with care and built to work on every screen.",
]

# ---------------------------------------------------------------------------------------------
# ABOUT. bs = the Less/More slider step (0-3) a piece of text belongs to.
# ---------------------------------------------------------------------------------------------
about = {
    "heads": ["Clean websites.",
              "Clean websites\nthat are easy to trust.",
              "Digital experiences\nfor a changing world. Probably.",
              "I craft pixel-perfect journeys at the intersection\nof design, code and human potential."],
    "intros": [  # (bs steps, plain?, text). {me} = the name with its copy-address arrow
        ("0", True, "{me} Web designer and developer. Websites for SMEs, brands and growing businesses. One person, start to finish."),
        ("1", True, "{me}<br><br>Most small-business websites are either a template nobody finished or a project that never launched. I plan the structure, design the look and build the site myself, from the first chat to the day it goes live. No hand-offs. Nothing more complicated than it needs to be."),
        ("2 3", True, "{me} I work with SMEs, brands and growing businesses, from first concept to final build. One person, start to finish. No hand-offs."),
        ("2 3", False, "I leverage mobile-first, conversion-optimised digital ecosystems to unlock scalable growth across every touchpoint, empowering your brand's north star."),
        ("3", False, "Pixel-perfect. Future-proof. Built different, launched today."),
    ],
    "box_head": "Websites for SMEs, brands and growing businesses.",
    "tools": ["HTML, CSS and JavaScript", "WordPress", "Elementor", "Framer", "GSAP", "Supabase", "GitHub Pages"],
    "work_texts": [
        ("0", "You talk to the person doing the work, from the first message to the final file."),
        ("1 2 3", "You talk to the person doing the work, from the first message to the final file. A landing page takes about two weeks. A full website takes one to one and a half months."),
        ("2 3", "My end-to-end delivery model de-risks your digital transformation through agile, stakeholder-centric sprints."),
        ("3", "Five steps. Infinite possibilities."),
    ],
    "steps": [
        ("Understand", "What the website needs to do, who it is for, and what impression it should give."),
        ("Plan", "The sections, the content flow, references and structure, before any design."),
        ("Design", "The visual direction, layout, spacing and section style, consistent from top to bottom."),
        ("Build", "A responsive website with the right tool: custom code, WordPress, Framer, or a mix."),
        ("Refine", "The details, the mobile view and the final polish, until it is ready to go live."),
    ],
    "rates": [
        ("Landing page", "A one-page website that introduces your offer clearly. Good for new offers, portfolios, service pages, ads and small launches.",
         [("Price", "RM 1,200"), ("Timeline", "2 weeks"), ("Pages", "1"), ("Devices", "Desktop and mobile")]),
        ("Website, up to 6 pages", "A proper website for a business that needs more than one page: structured sections and organised content. Good for company profiles, clinics and studios.",
         [("Price", "RM 2,400"), ("Timeline", "1 to 1.5 months"), ("Pages", "Up to 6"), ("Devices", "Desktop and mobile")]),
        ("Website, up to 10 pages", "A bigger multi-page website for a business with more to show. Good for service businesses, agencies and studios.",
         [("Price", "RM 3,000"), ("Timeline", "1 to 1.5 months"), ("Pages", "Up to 10"), ("Devices", "Desktop and mobile")]),
        ("More than 10 pages", "Bigger sites get a custom quote after a first chat about what they need.",
         [("Price", "Custom quote"), ("Timeline", "After our first chat"), ("Pages", "11 and up"), ("Devices", "Desktop and mobile")]),
    ],
    "rates_end": "After our first chat I confirm the scope, the timeline and the price before any work starts.",
    "faq": [
        ("Tools", "I choose the right tool for each project: custom code when you want full design control, WordPress and Elementor when you want to manage the content yourself, and Framer for fast, interactive builds."),
        ("Redesigns", "If your website feels outdated, messy or hard to use, I clean up the layout, improve the flow and make the whole thing feel properly built again."),
        ("Editing", "On WordPress or another CMS you can update the content yourself. For custom-coded websites I hand over clean, organised code and help with updates whenever you need them."),
        ("Starting", "Email me a few details about your business and what you need. I'll reply with first thoughts, a rough scope and clear next steps. No pressure, no jargon."),
    ],
    "letters": {  # the A B C D section at the end of About
        "A": "Sites where the look carries the message: fashion, studios, property. Big pictures, strong type and slow motion.",
        "B": "Websites for working businesses: what they do, what it costs and how to get in touch, without the noise.",
        "C": "Stores and ordering: a catalogue, a cart, or a cake picked in three taps and sent over WhatsApp.",
        "D": "Cafés, bakeries and burger shops: the menu, the mood and the way to the table.",
    },
}

footer = {
    "tag": "A Web Designer.",
    "about": "A web designer. Building clean, modern websites with SMEs, brands and growing businesses.",
}

privacy = {
    "en": ("Privacy",
           ["This website does not use cookies, does not track you and has no analytics.",
            "There are no forms. Email addresses on the site are copied to your clipboard when you click them; nothing is sent anywhere.",
            "The site is hosted on GitHub Pages. GitHub may keep standard server logs (such as IP addresses) for security, under its own privacy statement.",
            "The project pictures and films are screenshots and recordings of websites I designed and built.",
            "Questions: " + EMAIL + "."]),
    "ms": ("Privasi",
           ["Laman web ini tidak menggunakan kuki, tidak menjejak anda dan tiada analitik.",
            "Tiada borang. Alamat e-mel di laman ini disalin ke papan klip apabila anda mengkliknya; tiada apa-apa dihantar ke mana-mana.",
            "Laman ini dihoskan di GitHub Pages. GitHub mungkin menyimpan log pelayan biasa (seperti alamat IP) untuk keselamatan, di bawah kenyataan privasinya sendiri.",
            "Gambar dan filem projek ialah tangkapan skrin dan rakaman laman web yang saya reka dan bina.",
            "Soalan: " + EMAIL + "."]),
}
