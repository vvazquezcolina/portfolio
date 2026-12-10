// Preview videos: play while visible, pause when off screen.
// Without JS only the poster shows. With prefers-reduced-motion nothing autoplays,
// but the button still lets people play a preview on purpose.
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const videos = [...document.querySelectorAll("video[data-preview]")];
const icons = {
  pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M4 2h3v12H4zM9 2h3v12H9z"/></svg>',
  play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M4 2l10 6-10 6z"/></svg>',
};

if (videos.length && "IntersectionObserver" in window) {
  const visible = new Set();
  const wanted = (video) =>
    video.dataset.user === "playing" || (video.dataset.user !== "paused" && !reduce.matches);

  const sync = (video) => {
    if (wanted(video) && visible.has(video)) video.play().catch(() => {});
    else video.pause();
    const button = video.parentElement.querySelector(".toggle");
    const on = wanted(video);
    button.setAttribute("aria-pressed", String(!on));
    button.setAttribute("aria-label", on ? "Pause preview" : "Play preview");
    button.innerHTML = on ? icons.pause : icons.play;
  };

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
      sync(entry.target);
    }
  }, { threshold: 0.4 });

  for (const video of videos) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "toggle";
    button.addEventListener("click", () => {
      video.dataset.user = wanted(video) ? "paused" : "playing";
      sync(video);
    });
    video.parentElement.append(button);
    sync(video);
    observer.observe(video);
  }

  reduce.addEventListener("change", () => videos.forEach(sync));
}

// Live GitHub contributions: the build already printed a number; refresh it from
// /api/contributions and count up from 90% of the value. Keeps the build number on failure.
const counter = document.querySelector("[data-contributions]");
if (counter) {
  fetch("/api/contributions/")
    .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
    .then(({ year, total }) => {
      if (!Number.isFinite(total)) return;
      const yearEl = document.querySelector("[data-year]");
      if (yearEl && year) yearEl.textContent = year;
      const format = (n) => n.toLocaleString("en-US");
      if (reduce.matches) {
        counter.textContent = format(total);
        return;
      }
      const from = Math.round(total * 0.9);
      const start = performance.now();
      const duration = 900;
      const step = (now) => {
        const t = Math.min(1, (now - start) / duration);
        counter.textContent = format(Math.round(from + (total - from) * (1 - (1 - t) ** 3)));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    })
    .catch(() => {});
}
