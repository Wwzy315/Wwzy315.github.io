WELT WANG — PERSONAL WEBSITE (v2, one page)
===========================================

Everything now lives on a single, vertically scrolling page.
Sections: HOME (hero) → ABOUT → PROJECTS → CONTACT.

FILES
-----
index.html          The whole site
styles.css          Layout, type, 3D object styling, responsive rules
script.js           Pointer repulsion, idle float, active nav, reveal-on-scroll
assets/icons/*-3d.svg   Five 3D gaming/tech objects (controller, chip, VR, monitor, handheld)
assets/fonts/       Audiowide + Inter, bundled locally
assets/favicon.svg  Small W favicon

OPEN
----
Double-click index.html. No build step and no server needed.
Fonts are local, so it looks the same offline.

NAVIGATION
----------
HOME       returns to the very top of the page
ABOUT      #about
PROJECTS   #projects
CONTACT    #contact

The sticky header highlights the section you are reading.

3D OBJECTS + MOUSE INTERACTION
------------------------------
The objects float gently on their own. When the pointer comes near one, it is
pushed away with a springy motion and drifts back when the pointer leaves.
The effect is disabled for touch screens and for visitors who enable
"reduce motion" in their system settings.

PROJECTS
--------
The Projects section is intentionally only a text box (no project entries yet),
as requested. Replace the paragraph inside .project-box when you want to add work.

CONTACT
-------
The two lines at the bottom are editable in index.html:
  QQ：3852961625
  抖音：@补知道叫什么   bilibili：@补知道叫什么
The large "Welt Wang" behind them is decorative (.contact-mark).

CUSTOMISE
---------
- Colours, spacing and breakpoints: top of styles.css and the :root variables.
- Display type: Audiowide. Body text: Inter.
- Replace the copy directly in index.html.
- The 3D objects are plain SVG files; edit the artwork in assets/icons/.
- PHYSICS/feel: see script.js (reach, force, stiffness, damping).

RESPONSIVE
----------
Three layouts: desktop (> 980px), tablet (640–980px) and phone (< 640px).
The About object cluster is hidden on tablets/phones to keep reading comfortable.
