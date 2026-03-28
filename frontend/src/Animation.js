/**
 * LINGAASYS ANIMATIONS
 * Drop into frontend/src/animations.js
 * Import once in main.jsx: import "./animations";
 *
 * Features:
 *  1. Scroll-triggered reveal  (IntersectionObserver)
 *  2. 3D card tilt             (mousemove)
 *  3. Button ripple            (click)
 *  4. Dynamic typography       (heading letter-split)
 *  5. Stat counter             (countUp on scroll)
 *  6. Notification bell wiggle
 *  7. Auto-apply scroll-reveal to page sections
 */

/* ────────────────────────────────────────────
   1. SCROLL-TRIGGERED REVEAL
   Add class="scroll-reveal" to any element.
   Optionally add data-delay="150" (ms).
──────────────────────────────────────────── */
function initScrollReveal() {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          const delay = parseInt(e.target.dataset.delay || "0", 10);
          setTimeout(() => e.target.classList.add("revealed"), delay);
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );

  // Observe existing elements
  const observeAll = () => {
    document.querySelectorAll(".scroll-reveal:not(.revealed)").forEach((el) => {
      io.observe(el);
    });
  };

  observeAll();

  // Re-run when DOM changes (React route changes)
  const mo = new MutationObserver(observeAll);
  mo.observe(document.body, { childList: true, subtree: true });
}

/* ────────────────────────────────────────────
   2. 3D CARD TILT ON HOVER
   Add class="card-3d" to stat/info cards.
──────────────────────────────────────────── */
function initTilt() {
  function applyTilt(e) {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const cx   = rect.left + rect.width  / 2;
    const cy   = rect.top  + rect.height / 2;
    const dx   = (e.clientX - cx) / (rect.width  / 2); // -1 to 1
    const dy   = (e.clientY - cy) / (rect.height / 2); // -1 to 1
    const rx   =  dy * 6;  // max 6deg X
    const ry   = -dx * 6;  // max 6deg Y
    const sz   = 1.02;

    card.style.transition = "transform 80ms ease";
    card.style.transform  = `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${sz})`;
  }

  function resetTilt(e) {
    const card = e.currentTarget;
    card.style.transition = "transform 350ms cubic-bezier(0.34,1.56,0.64,1)";
    card.style.transform  = "perspective(800px) rotateX(0deg) rotateY(0deg) scale(1)";
  }

  function attachTilt(el) {
    el.addEventListener("mousemove",  applyTilt);
    el.addEventListener("mouseleave", resetTilt);
  }

  const attachAll = () => {
    document.querySelectorAll(".card-3d:not([data-tilt])").forEach((el) => {
      el.dataset.tilt = "1";
      attachTilt(el);
    });
  };

  attachAll();
  const mo = new MutationObserver(attachAll);
  mo.observe(document.body, { childList: true, subtree: true });
}

/* ────────────────────────────────────────────
   3. BUTTON RIPPLE
   Add class="btn-ripple" to buttons.
──────────────────────────────────────────── */
function initRipple() {
  function createRipple(e) {
    const btn  = e.currentTarget;
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 2;
    const x    = e.clientX - rect.left - size / 2;
    const y    = e.clientY - rect.top  - size / 2;

    const ripple = document.createElement("span");
    ripple.className = "ripple-el";
    ripple.style.cssText = `
      width: ${size}px; height: ${size}px;
      left: ${x}px; top: ${y}px;
    `;
    btn.appendChild(ripple);
    ripple.addEventListener("animationend", () => ripple.remove());
  }

  const attachAll = () => {
    document.querySelectorAll(".btn-ripple:not([data-ripple])").forEach((btn) => {
      btn.dataset.ripple = "1";
      btn.addEventListener("click", createRipple);
    });
  };

  attachAll();
  const mo = new MutationObserver(attachAll);
  mo.observe(document.body, { childList: true, subtree: true });
}

/* ────────────────────────────────────────────
   4. DYNAMIC TYPOGRAPHY — heading letter split
   Add class="heading-animate" to headings.
   Each letter wraps in <span> with stagger.
──────────────────────────────────────────── */
function initHeadingAnimate() {
  const processed = new WeakSet();

  const processAll = () => {
    document.querySelectorAll(".heading-animate").forEach((el) => {
      if (processed.has(el)) return;
      processed.add(el);
      const text = el.textContent;
      el.textContent = "";
      el.style.display = "inline-block";
      [...text].forEach((char, i) => {
        const span = document.createElement("span");
        span.textContent = char === " " ? "\u00A0" : char;
        span.style.display = "inline-block";
        span.style.animation = `letter-drop 0.45s cubic-bezier(0.34,1.56,0.64,1) ${i * 40}ms both`;
        el.appendChild(span);
      });
    });
  };

  processAll();
  const mo = new MutationObserver(processAll);
  mo.observe(document.body, { childList: true, subtree: true });
}

/* ────────────────────────────────────────────
   5. STAT COUNTER — animates numbers up
   Add class="count-up" + data-target="42"
──────────────────────────────────────────── */
function initCountUp() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el     = e.target;
      const target = parseInt(el.dataset.target || el.textContent, 10);
      if (isNaN(target)) return;
      const dur    = 800;
      const start  = performance.now();
      io.unobserve(el);

      const tick = (now) => {
        const progress = Math.min((now - start) / dur, 1);
        // ease-out cubic
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(eased * target);
        if (progress < 1) requestAnimationFrame(tick);
        else el.textContent = target;
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.5 });

  const attachAll = () => {
    document.querySelectorAll(".count-up:not([data-counted])").forEach((el) => {
      el.dataset.counted = "1";
      io.observe(el);
    });
  };

  attachAll();
  const mo = new MutationObserver(attachAll);
  mo.observe(document.body, { childList: true, subtree: true });
}

/* ────────────────────────────────────────────
   6. AUTO-APPLY scroll-reveal to page cards
   Automatically wraps dashboard content
──────────────────────────────────────────── */
function autoTagScrollReveal() {
  const selectors = [
    ".bg-white.rounded-xl",
    ".bg-white.rounded-2xl",
    ".stat-card",
    ".invoice-card",
  ];

  const tagAll = () => {
    selectors.forEach((sel) => {
      document.querySelectorAll(`${sel}:not(.scroll-reveal)`).forEach((el, i) => {
        el.classList.add("scroll-reveal");
        el.dataset.delay = String(i * 60);
      });
    });
  };

  tagAll();
  const mo = new MutationObserver(tagAll);
  mo.observe(document.body, { childList: true, subtree: true });
}

/* ────────────────────────────────────────────
   7. NOTIFICATION BELL WIGGLE on new notifs
──────────────────────────────────────────── */
export function wiggleBell() {
  const bell = document.querySelector(".notif-bell");
  if (!bell) return;
  bell.classList.remove("has-new");
  void bell.offsetWidth; // reflow
  bell.classList.add("has-new");
  setTimeout(() => bell.classList.remove("has-new"), 700);
}

/* ────────────────────────────────────────────
   8. SMOOTH ROUTE TRANSITION (React SPA)
   Call before each route change.
──────────────────────────────────────────── */
export function pageTransition(callback) {
  const wrapper = document.querySelector(".page-wrapper");
  if (wrapper) {
    wrapper.style.opacity    = "0";
    wrapper.style.transform  = "translateY(10px)";
    wrapper.style.transition = "opacity 150ms ease, transform 150ms ease";
    setTimeout(() => {
      callback?.();
      wrapper.style.opacity    = "1";
      wrapper.style.transform  = "translateY(0)";
      wrapper.style.transition = "opacity 350ms ease, transform 350ms ease";
    }, 160);
  } else {
    callback?.();
  }
}

/* ────────────────────────────────────────────
   INIT ALL
──────────────────────────────────────────── */
function init() {
  // Respect reduced-motion preference
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  initScrollReveal();
  initTilt();
  initRipple();
  initCountUp();
  autoTagScrollReveal();
  // initHeadingAnimate(); // Enable if headings use .heading-animate class
}

// Run after first paint
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  requestAnimationFrame(init);
}

export default init;