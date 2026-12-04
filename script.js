/* ============================================================
   Interactions
   1. sticky header + active section nav
   2. reveal on scroll
   3. copy the QQ number from the play panel
   4. 3D objects: idle float + pointer repulsion with spring
   ============================================================ */

(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- header state ---------- */

  const header = document.querySelector(".site-header");
  const onScrollHeader = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  onScrollHeader();
  window.addEventListener("scroll", onScrollHeader, { passive: true });

  /* ---------- active navigation ---------- */

  const navLinks = Array.from(document.querySelectorAll(".nav a"));
  const sections = navLinks.map((link) => {
    const href = link.getAttribute("href");
    return href === "#top" ? document.getElementById("home") : document.querySelector(href);
  });

  let navTick = false;
  const updateActive = () => {
    navTick = false;
    const probe = window.scrollY + window.innerHeight * 0.4;
    let index = 0;

    sections.forEach((section, i) => {
      if (section && section.offsetTop <= probe) index = i;
    });

    const atBottom =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 4;
    if (atBottom) index = sections.length - 1;

    navLinks.forEach((link, i) => {
      if (i === index) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!navTick) {
        navTick = true;
        window.requestAnimationFrame(updateActive);
      }
    },
    { passive: true }
  );
  updateActive();

  /* ---------- reveal on scroll ---------- */

  const revealItems = Array.from(document.querySelectorAll(".reveal"));

  if (!reduceMotion && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    revealItems.forEach((el) => io.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- copy QQ ---------- */

  const copyButtons = Array.from(document.querySelectorAll("[data-copy]"));

  const copyText = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        /* fall back to the selection method below */
      }
    }

    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.top = "-1000px";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();

    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (error) {
      copied = false;
    }
    field.remove();
    return copied;
  };

  copyButtons.forEach((button) => {
    const label = button.querySelector("span") || button;
    const original = label.textContent;
    let resetTimer;

    button.addEventListener("click", async () => {
      const copied = await copyText(button.dataset.copy || "");

      if (copied) {
        label.textContent = "COPIED ✓";
        button.classList.add("is-copied");
        button.setAttribute("title", "QQ number copied");
      } else {
        const number = document.querySelector(".play-contact-number");
        if (number) {
          const range = document.createRange();
          range.selectNodeContents(number);
          const selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
        }
        label.textContent = "PRESS CTRL+C";
        button.setAttribute("title", "The number is selected — press Ctrl+C");
      }

      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        label.textContent = original;
        button.classList.remove("is-copied");
        button.removeAttribute("title");
      }, 2200);
    });
  });

  /* ---------- floating 3D objects ---------- */

  const objectEls = Array.from(document.querySelectorAll(".obj"));
  if (!objectEls.length) return;

  const objects = objectEls.map((el, i) => {
    const styles = window.getComputedStyle(el);
    const baseRotation = parseFloat(styles.getPropertyValue("--r")) || 0;
    return {
      el,
      baseRotation,
      phase: i * 1.73,
      bob: 3.5 + (i % 3) * 1.5,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0
    };
  });

  const pointer = { x: -9999, y: -9999, active: false };

  if (finePointer && !reduceMotion) {
    window.addEventListener(
      "pointermove",
      (event) => {
        pointer.x = event.clientX;
        pointer.y = event.clientY;
        pointer.active = true;
      },
      { passive: true }
    );
    document.addEventListener("pointerleave", () => {
      pointer.active = false;
    });
    window.addEventListener("blur", () => {
      pointer.active = false;
    });
  }

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  let last = performance.now();

  const frame = (now) => {
    const delta = Math.min(48, now - last);
    last = now;
    const time = now / 1000;

    // keep the motion frame-rate independent-ish
    const stiffness = clamp(0.09 * (delta / 16.67), 0.04, 0.14);

    for (const item of objects) {
      const parent = item.el.offsetParent || item.el.parentElement;
      const parentRect = parent.getBoundingClientRect();
      const centerX = parentRect.left + item.el.offsetLeft;
      const centerY = parentRect.top + item.el.offsetTop;

      let targetX = 0;
      let targetY = 0;

      if (pointer.active) {
        const dx = centerX - pointer.x;
        const dy = centerY - pointer.y;
        const distance = Math.hypot(dx, dy);
        const reach = 130 + item.el.offsetWidth * 0.28;

        if (distance < reach && distance > 1) {
          const falloff = 1 - distance / reach;
          const force = falloff * falloff * (40 + item.el.offsetWidth * 0.12);
          targetX = (dx / distance) * force;
          targetY = (dy / distance) * force;
        }
      }

      item.vx += (targetX - item.x) * stiffness;
      item.vy += (targetY - item.y) * stiffness;
      item.vx *= 0.87;
      item.vy *= 0.87;
      item.x = clamp(item.x + item.vx, -110, 110);
      item.y = clamp(item.y + item.vy, -110, 110);

      const bob = reduceMotion ? 0 : Math.sin(time * 0.85 + item.phase) * item.bob;
      const sway = reduceMotion ? 0 : Math.cos(time * 0.62 + item.phase) * 1.1;
      const drag = item.x * 0.045;

      item.el.style.transform =
        "translate(calc(-50% + " +
        item.x.toFixed(2) +
        "px), calc(-50% + " +
        (item.y + bob).toFixed(2) +
        "px)) rotate(" +
        (item.baseRotation + sway + drag).toFixed(2) +
        "deg)";
    }

    window.requestAnimationFrame(frame);
  };

  if (!reduceMotion || finePointer) {
    window.requestAnimationFrame(frame);
  }
})();
