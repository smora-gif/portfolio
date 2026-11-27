/* =====================================================================
   FX — animations au clic sur les titres (« tracks »)
   - onde lumineuse sur l'élément cliqué
   - la pochette « s'envole » jusqu'au lecteur en bas
   - le lecteur rebondit à l'arrivée
   Le panneau « En lecture » est animé via la classe .np-swap (app.js + fx.css).
   ===================================================================== */
(function () {
    "use strict";

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;

    const TRACK_SEL = ".track-row, [data-open-track]";
    const IGNORE_SEL = ".col-like, .col-more, .like-btn, [data-track-menu], .play-btn, .quick-play";

    /* ---------- Onde au point de clic ---------- */
    function ripple(el, x, y) {
        const r = el.getBoundingClientRect();
        const size = Math.max(r.width, r.height) * 2.2;
        const dot = document.createElement("span");
        dot.className = "fx-ripple";
        dot.style.width = dot.style.height = size + "px";
        dot.style.left = (x - r.left - size / 2) + "px";
        dot.style.top = (y - r.top - size / 2) + "px";
        if (getComputedStyle(el).position === "static") el.classList.add("fx-host");
        const clip = document.createElement("span");
        clip.className = "fx-clip";
        clip.appendChild(dot);
        el.appendChild(clip);
        dot.addEventListener("animationend", () => clip.remove());
        setTimeout(() => clip.remove(), 1000);
    }

    /* ---------- Pochette qui vole jusqu'au lecteur ---------- */
    function flyCover(fromEl, src) {
        const target = document.querySelector("#pl-cover");
        if (!target || !src) return;
        const to = target.getBoundingClientRect();
        if (!to.width) return; // lecteur masqué (ex. intro ouverte)

        const img = fromEl.querySelector("img") || null;
        const from = (img || fromEl).getBoundingClientRect();
        const startSize = img ? Math.min(from.width, from.height) : 56;
        const sx = img ? from.left + from.width / 2 : from.left + 40;
        const sy = from.top + from.height / 2;

        const fly = document.createElement("img");
        fly.className = "fx-fly";
        fly.src = src;
        fly.alt = "";
        fly.style.width = fly.style.height = startSize + "px";
        fly.style.left = (sx - startSize / 2) + "px";
        fly.style.top = (sy - startSize / 2) + "px";
        document.body.appendChild(fly);

        const dx = to.left + to.width / 2 - sx;
        const dy = to.top + to.height / 2 - sy;
        const scale = to.width / startSize;
        // Arc : on monte d'abord un peu, puis on plonge vers le lecteur
        const lift = Math.min(160, Math.abs(dy) * 0.35 + 60);

        const anim = fly.animate([
            { transform: "translate(0,0) scale(1) rotate(0deg)", opacity: 1, borderRadius: "6px" },
            { transform: "translate(" + dx * 0.45 + "px," + (dy * 0.45 - lift) + "px) scale(" + (1 + scale) / 2 * 1.15 + ") rotate(-8deg)", opacity: 1, borderRadius: "30%", offset: 0.45 },
            { transform: "translate(" + dx + "px," + dy + "px) scale(" + scale + ") rotate(0deg)", opacity: 0.9, borderRadius: "4px" }
        ], { duration: 720, easing: "cubic-bezier(0.5, 0, 0.2, 1)" });

        let landed = false;
        const land = function () {
            if (landed) return;
            landed = true;
            fly.remove();
            const btn = document.querySelector(".pl-cover-btn");
            if (btn) { btn.classList.remove("fx-land"); void btn.offsetWidth; btn.classList.add("fx-land"); }
            const pl = document.querySelector("#player");
            if (pl) { pl.classList.remove("fx-flash"); void pl.offsetWidth; pl.classList.add("fx-flash"); }
        };
        anim.onfinish = land;
        setTimeout(land, 1000); // filet de sécurité (onglet en arrière-plan, etc.)
    }

    /* ---------- Repère visuel sur la ligne choisie ---------- */
    function markRow(row) {
        row.classList.remove("fx-picked");
        void row.offsetWidth;
        row.classList.add("fx-picked");
        setTimeout(() => row.classList.remove("fx-picked"), 900);
    }

    document.addEventListener("click", function (e) {
        if (e.button !== 0) return;
        const el = e.target.closest(TRACK_SEL);
        if (!el || e.target.closest(IGNORE_SEL)) return;
        if (el.closest("#intro")) return;

        const id = parseInt(el.dataset.id || el.dataset.openTrack, 10);
        const t = typeof byId === "function" ? byId(id) : null;
        if (!t) return;

        // Clic au clavier (Entrée) : pas de coordonnées, on part du centre
        const r = el.getBoundingClientRect();
        const x = e.clientX || r.left + r.width / 2;
        const y = e.clientY || r.top + r.height / 2;

        ripple(el, x, y);
        if (el.classList.contains("track-row")) markRow(el);

        // Pas d'envol si on reclique sur le titre déjà en cours
        if (id !== state.currentId) flyCover(el, t.art);
    }, true);
})();
