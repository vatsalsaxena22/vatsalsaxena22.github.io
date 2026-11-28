const skillElement = document.querySelector(".skills .box");

// Fetch both skills
Promise.all([fetch("./data/skills.json").then((response) => response.json())])
  .then(([skills]) => {
    // Generate HTML for skills
    const skillsHTML = skills.skills
      .map(
        (element) => `
        <div class="skills-item">
        <img class="${element.animation}" src="./images/skills/${element.image}" alt="${element.alt}">
        <h2>${element.skillName}</h2>
        </div>
      `,
      )
      .join("");

    // Update the DOM
    skillElement.innerHTML += skillsHTML;
  })
  .catch((error) => console.error("Error fetching data:", error));

// Custom cursor stays on the document layer, independent of the sticky header.
const cursor = document.querySelector(".cursor");
const cursorInner = document.querySelector(".cursor2");
const finePointer = matchMedia("(hover: hover) and (pointer: fine)");

if (cursor && cursorInner && finePointer.matches) {
  document.documentElement.classList.add("has-custom-cursor");
  let cursorFrame = 0;
  let pointerX = 0;
  let pointerY = 0;

  document.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (cursorFrame) return;

    cursorFrame = requestAnimationFrame(() => {
      cursor.style.left = `${pointerX}px`;
      cursor.style.top = `${pointerY}px`;
      cursorInner.style.left = `${pointerX}px`;
      cursorInner.style.top = `${pointerY}px`;
      cursor.classList.add("is-visible");
      cursorInner.classList.add("is-visible");
      cursorFrame = 0;
    });
  }, { passive: true });

  document.addEventListener("pointerdown", () => {
    cursor.classList.add("click");
    cursorInner.classList.add("cursorinnerhover");
  });
  document.addEventListener("pointerup", () => {
    cursor.classList.remove("click");
    cursorInner.classList.remove("cursorinnerhover");
  });

  document.addEventListener("pointerover", (event) => {
    if (event.target.closest("a, button")) cursor.classList.add("hover");
  });
  document.addEventListener("pointerout", (event) => {
    if (event.target.closest("a, button") && !event.relatedTarget?.closest("a, button")) {
      cursor.classList.remove("hover");
    }
  });
}

// Loading

document.addEventListener("DOMContentLoaded", function () {
  const loadingScreen = document.getElementById("loadingScreen");

  // Simulate loading time - adjust as needed
  setTimeout(function () {
    // Hide the loading screen after animation completes
    loadingScreen.classList.add("hidden");
  }, 1500); // Wait for animation to finish before hiding

  // Fallback to ensure loading screen disappears
  window.addEventListener("load", function () {
    setTimeout(function () {
      loadingScreen.classList.add("hidden");
    }, 1500);
  });
});




// Runs after script.js. Skills, cursor and loader code there stay as they are.
const $ = (s, r = document) => r.querySelector(s);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const skillsReady = fetch("./data/skills.json")
  .then((r) => r.json())
  .then((d) => d.skills.map((s) => s.skillName))
  .catch(() => []);

function enableCarouselDrag(track) {
  const viewport = track.closest(".projects-marquee");
  if (!viewport || viewport.dataset.dragEnabled) return;
  viewport.dataset.dragEnabled = "true";

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let pointerStart = null;
  let dragging = false;
  let suppressClick = false;
  let previousFrame = 0;

  viewport.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointerStart = { id: event.pointerId, x: event.clientX, scrollLeft: viewport.scrollLeft };
    dragging = false;
    suppressClick = false;
  });

  viewport.addEventListener("pointermove", (event) => {
    if (!pointerStart || pointerStart.id !== event.pointerId) return;
    const deltaX = event.clientX - pointerStart.x;
    if (!dragging && Math.abs(deltaX) < 5) return;
    if (!dragging) {
      dragging = true;
      viewport.classList.add("is-dragging");
      viewport.setPointerCapture(event.pointerId);
    }
    const cycleWidth = track.querySelector(".projects-group")?.offsetWidth || track.scrollWidth / 2;
    const requestedScroll = pointerStart.scrollLeft - deltaX;
    viewport.scrollLeft = !reducedMotion.matches && cycleWidth > 0
      ? ((requestedScroll % cycleWidth) + cycleWidth) % cycleWidth
      : requestedScroll;
    event.preventDefault();
  });

  const finishDrag = (event) => {
    if (!pointerStart || pointerStart.id !== event.pointerId) return;
    if (dragging && viewport.hasPointerCapture(event.pointerId)) {
      viewport.releasePointerCapture(event.pointerId);
    }
    suppressClick = dragging;
    dragging = false;
    pointerStart = null;
    viewport.classList.remove("is-dragging");
  };

  viewport.addEventListener("pointerup", finishDrag);
  viewport.addEventListener("pointercancel", finishDrag);
  viewport.addEventListener("click", (event) => {
    if (!suppressClick) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClick = false;
  }, true);
  viewport.addEventListener("dragstart", (event) => event.preventDefault());

  function autoScroll(now) {
    if (!previousFrame) previousFrame = now;
    const elapsed = Math.min(now - previousFrame, 40);
    previousFrame = now;
    const cycleWidth = track.querySelector(".projects-group")?.offsetWidth || track.scrollWidth / 2;
    const paused = dragging || viewport.matches(":hover") || viewport.contains(document.activeElement);

    if (!reducedMotion.matches && !paused && cycleWidth > 0) {
      viewport.scrollLeft += elapsed * 0.09;
      if (viewport.scrollLeft >= cycleWidth) viewport.scrollLeft -= cycleWidth;
    }
    requestAnimationFrame(autoScroll);
  }

  requestAnimationFrame(autoScroll);
}

/* Featured projects are read from the public VS-Projects source. */
(() => {
  const track = document.getElementById("projectsTrack");
  if (!track) return;

  const sourceUrl = "https://raw.githubusercontent.com/vatsalsaxena22/VS-Projects/refs/heads/main/src/data/projects.js";
  const imageRoot = "https://raw.githubusercontent.com/vatsalsaxena22/VS-Projects/main/src/assets/Project%20Imgs/";
  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);

  fetch(sourceUrl)
    .then((response) => {
      if (!response.ok) throw new Error(`Project list request failed (${response.status})`);
      return response.text();
    })
    .then((source) => {
      const entries = [...source.matchAll(/\{\s*id:\s*\d+,([\s\S]*?)\n\s*\},/g)]
        .map(([, entry]) => {
          const title = entry.match(/title:\s*"([^"]+)"/)?.[1];
          const liveLink = entry.match(/liveLink:\s*(?:"([^"]+)"|\n?\s*"([^"]+)")/)?.slice(1).find(Boolean);
          const image = entry.match(/img:\s*images\["([^"]+)"\]/)?.[1];
          if (!title || !liveLink || !image || !/^https:\/\//.test(liveLink)) return null;
          return { title, liveLink, image };
        })
        .filter(Boolean);

      if (!entries.length) throw new Error("No projects found in the project source");

      const cards = entries.map(({ title, liveLink, image }) => `
        <a class="project-card" href="${escapeHTML(liveLink)}" target="_blank" rel="noopener noreferrer">
          <img src="${imageRoot}${encodeURIComponent(image)}" alt="" loading="lazy" draggable="false" />
          <span class="project-card__caption">
            <span>${escapeHTML(title)}</span>
            <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
          </span>
        </a>`).join("");

      const group = document.createElement("div");
      group.className = "projects-group";
      group.innerHTML = cards;
      const duplicate = group.cloneNode(true);
      duplicate.setAttribute("aria-hidden", "true");
      duplicate.setAttribute("inert", "");
      track.replaceChildren(group, duplicate);
      enableCarouselDrag(track);
      track.style.setProperty("--project-count", entries.length);
      track.style.setProperty("--marquee-duration", `${Math.max(32, entries.length * 3.6)}s`);
    })
    .catch((error) => {
      console.error("Unable to load featured projects:", error);
      track.innerHTML = '<p class="projects-loading">Projects are unavailable right now. <a href="https://vsprojects.vercel.app/">Browse all projects</a>.</p>';
    });
})();

/* Featured client works are read from the public VS-Works source. */
(() => {
  const track = document.getElementById("worksTrack");
  if (!track) return;

  const sourceUrl = "https://raw.githubusercontent.com/vatsalsaxena22/VS-Works/refs/heads/main/src/data/projects.ts";
  const imageRoot = "https://raw.githubusercontent.com/vatsalsaxena22/VS-Works/refs/heads/main/public/projects/";
  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);

  fetch(sourceUrl)
    .then((response) => {
      if (!response.ok) throw new Error(`Works list request failed (${response.status})`);
      return response.text();
    })
    .then((source) => {
      const entries = [...source.matchAll(/\{\s*slug:\s*"[^"]+",([\s\S]*?)\n\s*\},/g)]
        .map(([, entry]) => {
          const title = entry.match(/title:\s*"([^"]+)"/)?.[1];
          const href = entry.match(/href:\s*"(https:\/\/[^\"]+)"/)?.[1];
          const image = entry.match(/image:\s*"\/projects\/([^\"]+)"/)?.[1];
          if (!title || !href || !image) return null;
          return { title, href, image };
        })
        .filter(Boolean);

      if (!entries.length) throw new Error("No works found in the Works source");

      const cards = entries.map(({ title, href, image }) => `
        <a class="project-card" href="${escapeHTML(href)}" target="_blank" rel="noopener noreferrer">
          <img src="${imageRoot}${encodeURIComponent(image)}" alt="" loading="lazy" draggable="false" />
          <span class="project-card__caption">
            <span>${escapeHTML(title)}</span>
            <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
          </span>
        </a>`).join("");

      const group = document.createElement("div");
      group.className = "projects-group";
      group.innerHTML = cards;
      const duplicate = group.cloneNode(true);
      duplicate.setAttribute("aria-hidden", "true");
      duplicate.setAttribute("inert", "");
      track.replaceChildren(group, duplicate);
      enableCarouselDrag(track);
      track.style.setProperty("--marquee-duration", `${Math.max(32, entries.length * 3.6)}s`);
    })
    .catch((error) => {
      console.error("Unable to load featured works:", error);
      track.innerHTML = '<p class="projects-loading">Works are unavailable right now. <a href="https://vsworks.vercel.app/">Browse all works</a>.</p>';
    });
})();

/* Hero entrance starts when the loader hides */
const loader = $("#loadingScreen");
let started = false;
function go() {
  if (started) return;
  started = true;
  document.documentElement.classList.add("ready");
  startTerminal();
}
new MutationObserver(() => loader.classList.contains("hidden") && go()).observe(loader, { attributes: true });
setTimeout(go, 3000);

/* Terminal: types two commands, then prints your real stack from skills.json */
async function startTerminal() {
  const el = $("#termBody");
  const sleep = (ms) => new Promise((r) => setTimeout(r, reduceMotion ? 0 : ms));
  const stack = (await Promise.race([skillsReady, sleep(1500).then(() => [])])).join(", ") || "HTML, CSS, JavaScript";
  const role = $(".experience .card a").textContent;
  let html = "";
  const type = async (cmd) => {
    for (let i = 1; i <= cmd.length; i++) {
      el.innerHTML = `${html}<b>$</b> ${cmd.slice(0, i)}<u></u>`;
      await sleep(35);
    }
    html += `<b>$</b> ${cmd}\n`;
  };
  const out = (t) => { html += t + "\n"; el.innerHTML = html + "<u></u>"; };
  await type("whoami");
  out("Vatsal Saxena, Full Stack Developer");
  await sleep(300);
  await type("cat stack.txt");
  out(`<em>${stack}</em>`);
  await sleep(300);
  await type("git log -1 --format=%an@%cn");
  out(`Currently at ${role}`);
  el.innerHTML = html + "<b>$</b> <u></u>";
}

/* Scroll progress + active nav link */
const prog = $(".scroll-progress");
addEventListener("scroll", () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  prog.style.setProperty("--p", max > 0 ? scrollY / max : 0);
}, { passive: true });

const navLinks = [...document.querySelectorAll("nav a")];
const sections = [...document.querySelectorAll("section[id]")];
const homeLink = "#top";

function setActiveNav(href) {
  navLinks.forEach((link) => {
    const isActive = link.getAttribute("href") === href;
    link.classList.toggle("active", isActive);
    if (isActive) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

setActiveNav(homeLink);
navLinks.forEach((link) => {
  link.addEventListener("click", () => setActiveNav(link.getAttribute("href")));
});

const spy = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) setActiveNav("#" + e.target.id);
  });
}, { rootMargin: "-45% 0px -50% 0px" });
sections.forEach((section) => spy.observe(section));

addEventListener("scroll", () => {
  if (sections[0] && sections[0].getBoundingClientRect().top > innerHeight * 0.45) {
    setActiveNav(homeLink);
  }
}, { passive: true });

/* Time spent in each role, calculated live */
document.querySelectorAll(".tenure").forEach((el) => {
  const [sy, sm] = el.dataset.start.split("-").map(Number);
  const end = el.dataset.end ? el.dataset.end.split("-").map(Number) : [new Date().getFullYear(), new Date().getMonth() + 1];
  const months = (end[0] - sy) * 12 + (end[1] - sm);
  if (months < 1) return;
  const y = Math.floor(months / 12), m = months % 12;
  el.textContent = [y && `${y} yr`, m && `${m} mo`].filter(Boolean).join(" ");
});

/* Contact form (EmailJS) */
emailjs.init({ publicKey: "4T-nuIusr_WSXK11D" });
const form = $("#contact-form");
const statusEl = $("#status-message");
const btn = form.querySelector("button[type='submit']");
const label = btn.textContent;
let sending = false;

function showStatus(msg, type) {
  statusEl.textContent = msg;
  statusEl.className = type;
  if (type === "success") setTimeout(() => { statusEl.textContent = ""; statusEl.className = ""; }, 5000);
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (sending) return;
  const d = new FormData(form);
  const name = d.get("formName")?.trim(), email = d.get("formEmail")?.trim(), msg = d.get("message")?.trim();
  if (!name || !email || !msg) return showStatus("Fill in your name, email and message.", "error");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showStatus("Enter a valid email address, like you@example.com.", "error");
  try {
    sending = true;
    btn.disabled = true;
    btn.innerHTML = '<span class="loader"></span>Sending...';
    showStatus("Sending your message...", "loading");
    await emailjs.sendForm("service_uu2xf55", "template_znhg5hj", form);
    showStatus("Message sent. I'll reply by email.", "success");
    form.reset();
  } catch (err) {
    console.error("EmailJS Error:", err);
    showStatus("Message not sent. Check your connection and try again, or email me directly.", "error");
  } finally {
    sending = false;
    btn.disabled = false;
    btn.textContent = label;
  }
});

(() => {
  const el = document.getElementById("typed");
  if (!el) return;

  const phrases = [
    "scalable backends.",
    "fast, responsive UIs.",
    "admin panels & dashboards.",
    "APIs that just work.",
  ];

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.textContent = phrases[0];
    return;
  }

  let p = 0, i = 0, deleting = false;

  const tick = () => {
    const word = phrases[p];
    el.textContent = word.slice(0, i);

    if (!deleting && i === word.length) { deleting = true; return setTimeout(tick, 1600); }
    if (deleting && i === 0) { deleting = false; p = (p + 1) % phrases.length; }

    i += deleting ? -1 : 1;
    setTimeout(tick, deleting ? 35 : 70);
  };
  tick();
})();
