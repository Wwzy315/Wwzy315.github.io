WELT WANG — PERSONAL WEBSITE (v2, one page)
===========================================

Everything now lives on a single, vertically scrolling page.
Sections: HOME (hero) → ABOUT → PROJECTS → PLAY (how can i help you) → CONTACT.

FILES
-----
index.html          The whole site
styles.css          Layout, type, 3D object styling, game window styles, responsive rules
script.js           Pointer repulsion, idle float, active nav, reveal-on-scroll, COPY QQ button
game.js             The ARCADE mini game (canvas, enemies, scoring, game over)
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
PLAY       #play  (the "how can i help you" section)
CONTACT    #contact

The sticky header highlights the section you are reading.

PLAY / HOW CAN I HELP YOU
-------------------------
A section before Contact for people who want to get in touch or play together.
It lists VALORANT, PUBG and APEX LEGENDS; each WEBSITE link opens that game's
official site in a new tab. The QQ number stays available in the COPY button
and in the Contact section.
Edit the game list in index.html (the .game-list) if you want to add or remove
games, and update the QQ number in the COPY button. The WEBSITE links point to
playvalorant.com, pubg.com and ea.com/games/apex-legends.

ARCADE / 01
-----------
At the bottom of the PLAY section there is a pixel-art mini game entry. Clicking
START GAME opens a portrait arcade window on the same page (no separate page).

Controls and rules:
- Move the mouse over the window, or drag a finger on touch: the ship follows
  the pointer on the x axis only. It fires automatically.
- Stars scroll downward to show forward flight; the ship stays near the bottom.
- Enemies spawn at random x positions and fly down. Each hit scores 1 point;
  hitting an enemy or its bullet ends the run.
- Before 15 points enemies do not shoot. At 15 points the HUD changes to
  "ENEMY FIRE ONLINE" and enemies start firing.
- As the score grows, enemies fall faster, spawn more often, fire more often and sometimes
  arrive in pairs (after 35 points).
- On game over, PLAY AGAIN resets the score and starts a new run; BACK closes
  the arcade and returns to the page.
- Close with the X, clicking outside the window, or Esc.

All game code is in game.js; the window markup is at the end of index.html
(#game-modal) and its styling is under "arcade modal" in styles.css.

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


CACHE BUSTING
-------------
The styles.css, script.js and game.js links in index.html end with ?v=...
When you change one of those files, bump the matching number (for example
?v=20261209) so browsers do not keep using the previous cached copy.
Current: styles.css?v=20261208, script.js?v=20261204, game.js?v=20261209.
