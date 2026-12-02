// badawys.com - small page script: hero animation, latest release, copy button.
(() => {
  "use strict";
  const REPO = "mahmoudbadawy519/badawys-downloader";
  const STATIC_VERSION = "1.1"; // what the page shows before GitHub answers
  const $$ = (s) => document.querySelectorAll(s);

  // ---------- hero: the app's file icon filling up, once ----------
  function hero() {
    const fig = document.querySelector(".demo");
    if (!fig) return;
    const lvl = fig.querySelector(".fi-lvl"), clip = fig.querySelector(".fi-cl"), badge = fig.querySelector(".fi-bi");
    const pct = fig.querySelector(".js-pct"), state = fig.querySelector(".js-state"), conns = fig.querySelector(".js-conns");
    const set = (p) => {
      const y = 48 * (1 - Math.max(p, 0.06));
      lvl.setAttribute("transform", `translate(0 ${y.toFixed(2)})`);
      clip.setAttribute("y", (y + 1.6).toFixed(2));
      pct.textContent = String(Math.floor(p * 100));
    };
    const finish = () => {
      set(1);
      badge.setAttribute("d", "M30.4 41.2l1.8 1.8 3.5-3.7");
      fig.classList.add("done");
      state.textContent = "Completed";
      conns.textContent = "Saved to Downloads";
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { finish(); return; }
    set(0);
    const DUR = 7000;
    // a download's shape: a short ramp-up, then steady, with a little wobble in speed
    const curve = (t) => {
      const base = t < 0.08 ? (t * t) / 0.16 : 0.04 + (t - 0.08) * (0.96 / 0.92);
      return Math.min(1, base + 0.006 * Math.sin(t * 19));
    };
    let start = 0, last = 0;
    const tick = (now) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / DUR);
      const p = Math.max(last, curve(t));
      last = p;
      if (t < 1) { set(p); requestAnimationFrame(tick); } else finish();
    };
    setTimeout(() => requestAnimationFrame(tick), 450);
  }

  // ---------- latest release from GitHub's API ----------
  async function latest() {
    try {
      const c = sessionStorage.getItem("bd-latest");
      if (c) return JSON.parse(c);
    } catch { /* storage unavailable: just ask GitHub */ }
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: "application/vnd.github+json" } });
    if (!r.ok) throw new Error("GitHub " + r.status);
    const j = await r.json();
    const a = (j.assets || []).find((x) => /^BadawysDownloader-[\d.]+-Setup\.exe$/.test(x.name));
    if (!a) throw new Error("no installer in the latest release");
    const info = {
      version: String(j.tag_name || "").replace(/^v/, ""),
      name: a.name,
      url: a.browser_download_url,
      size: a.size,
      sha: String(a.digest || "").replace(/^sha256:/i, "").toUpperCase(),
      notes: j.html_url,
    };
    try { sessionStorage.setItem("bd-latest", JSON.stringify(info)); } catch { /* fine */ }
    return info;
  }

  function apply(info) {
    const own = "https://github.com/" + REPO + "/";
    if (!/^\d+(\.\d+){1,3}$/.test(info.version) || !String(info.url).startsWith(own)) return; // only trust our own release links
    $$(".js-dl").forEach((a) => { a.href = info.url; });
    $$(".js-ver").forEach((e) => { e.textContent = "Version " + info.version; });
    if (info.size > 0) $$(".js-size").forEach((e) => { e.textContent = (info.size / 1048576).toFixed(1) + " MB"; });
    if (String(info.notes).startsWith(own)) $$(".js-notes").forEach((a) => { a.href = info.notes; });
    $$(".js-asset").forEach((e) => { e.textContent = info.name; });
    const sha = document.querySelector(".js-sha");
    if (/^[0-9A-F]{64}$/.test(info.sha)) sha.textContent = info.sha;
    else if (info.version !== STATIC_VERSION) { // newer release without a listed digest: point to the signed manifest
      sha.textContent = "";
      const link = document.createElement("a");
      link.href = info.notes;
      link.textContent = "See latest.json on the release page";
      sha.append(link);
    }
  }

  // ---------- copy buttons ----------
  function copyButtons() {
    $$("[data-copy]").forEach((b) => {
      b.addEventListener("click", async () => {
        const src = document.getElementById(b.dataset.copy);
        try {
          await navigator.clipboard.writeText(src.innerText.trim());
          b.textContent = "Copied";
        } catch {
          b.textContent = "Select and copy";
        }
        setTimeout(() => { b.textContent = "Copy"; }, 1600);
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    hero();
    copyButtons();
    latest().then(apply).catch(() => { /* keep the built-in links to version 1.1 */ });
  });
})();
