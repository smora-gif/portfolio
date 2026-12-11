/* =====================================================================
   EXTRAS — touches dynamiques
   1. Source de la transition entre pages (pochette qui se transforme)
   2. « Canvas » animé par titre dans le panneau En lecture
   3. Cartes 3D qui suivent la souris + reflet
   4. Micro-interactions : like en particules, confettis « Suivre », boutons aimantés
   5. Gestes tactiles (panneau et lecteur)
   6. Visualiseur plein écran (mode ciné)
   Utilise les globales d'app.js : state, byId, SONGS, Sound, beat, next, prev,
   togglePlay, openNP, closeNP, morphSource, icon.
   ===================================================================== */
(function () {
    "use strict";

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const $ = (s, r) => (r || document).querySelector(s);
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const getBeat = () => (typeof beat === "number" ? beat : 0);

    function hexToRgb(c) {
        if (!c) return [80, 80, 80];
        if (c[0] === "#") return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
        const m = c.match(/\d+(\.\d+)?/g);
        return m ? m.slice(0, 3).map(Number) : [80, 80, 80];
    }
    const rgba = (rgb, a) => "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + a + ")";
    const mix = (rgb, k) => rgb.map((v) => Math.round(v + (255 - v) * k));

    /* =================================================================
       1. TRANSITION ENTRE PAGES — on mémorise l'image cliquée
    ================================================================= */
    document.addEventListener("click", function (e) {
        const r = e.target.closest("[data-route]");
        if (!r || r.closest("#np-lyrics")) return;
        const img = r.matches("img") ? r : r.querySelector("img");
        try { morphSource = img || null; } catch (err) { /* app.js absent */ }
    }, true);

    /* =================================================================
       2. CANVAS ANIMÉ PAR TITRE
    ================================================================= */
    const hero = $("#np-hero");
    let cv = null, cx = null, t0 = performance.now(), particles = [];

    if (hero) {
        cv = document.createElement("canvas");
        cv.className = "np-canvas";
        cv.setAttribute("aria-hidden", "true");
        hero.insertBefore(cv, hero.firstChild);
        cx = cv.getContext("2d");
    }

    function trackColor() {
        const t = state.currentId ? byId(state.currentId) : null;
        const css = hero ? getComputedStyle(hero).getPropertyValue("--np-color").trim() : "";
        return hexToRgb(css || (t ? t.color : "#444"));
    }

    function seed(style, w, h) {
        particles = [];
        const n = { lofi: 26, trap: 90, funk: 28, ambient: 6, house: 0, synthwave: 40, techno: 0 }[style] || 20;
        for (let i = 0; i < n; i++) {
            particles.push({ x: Math.random() * w, y: Math.random() * h, r: Math.random(), v: Math.random(), p: Math.random() * Math.PI * 2 });
        }
    }

    let lastStyle = null, lastW = 0;
    const PAINT = {
        // Bokeh qui dérive doucement
        lofi(x, w, h, tt, b, c) {
            x.fillStyle = rgba(mix(c, -0.1), 1); x.fillRect(0, 0, w, h);
            particles.forEach((p) => {
                p.y -= 0.15 + p.v * 0.35; p.x += Math.sin(tt / 2000 + p.p) * 0.2;
                if (p.y < -60) { p.y = h + 60; p.x = Math.random() * w; }
                const r = 10 + p.r * 40 + b * 6;
                const g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
                g.addColorStop(0, rgba(mix(c, 0.6), 0.35)); g.addColorStop(1, rgba(mix(c, 0.6), 0));
                x.fillStyle = g; x.beginPath(); x.arc(p.x, p.y, r, 0, 7); x.fill();
            });
        },
        // Anneaux qui partent du centre au rythme
        house(x, w, h, tt, b, c) {
            x.fillStyle = rgba(c, 1); x.fillRect(0, 0, w, h);
            const bpm = SONGS[2].bpm, ph = ((tt / 1000) * bpm / 60) % 1;
            for (let k = 0; k < 5; k++) {
                const f = (ph + k / 5) % 1;
                x.strokeStyle = rgba(mix(c, 0.7), (1 - f) * 0.5);
                x.lineWidth = 2 + (1 - f) * 10 * (0.6 + b);
                x.beginPath(); x.arc(w / 2, h / 2, f * Math.max(w, h) * 0.75, 0, 7); x.stroke();
            }
        },
        // Soleil rétro + grille en perspective
        synthwave(x, w, h, tt, b, c) {
            const sky = x.createLinearGradient(0, 0, 0, h);
            sky.addColorStop(0, "#14062b"); sky.addColorStop(0.55, rgba(mix(c, 0.1), 1)); sky.addColorStop(0.56, "#0b0418"); sky.addColorStop(1, "#0b0418");
            x.fillStyle = sky; x.fillRect(0, 0, w, h);
            const sr = w * (0.22 + b * 0.02);
            const sun = x.createLinearGradient(0, h * 0.55 - sr * 2, 0, h * 0.55);
            sun.addColorStop(0, "#ffd36b"); sun.addColorStop(1, "#ff3d8b");
            x.save(); x.beginPath(); x.rect(0, 0, w, h * 0.555); x.clip();
            x.fillStyle = sun; x.beginPath(); x.arc(w / 2, h * 0.55, sr, Math.PI, 0); x.fill();
            x.fillStyle = "#14062b";
            for (let k = 0; k < 5; k++) x.fillRect(0, h * 0.55 - sr * (0.12 + k * 0.17), w, 2 + k);
            x.restore();
            particles.forEach((p) => { x.fillStyle = "rgba(255,255,255," + (0.3 + 0.5 * Math.abs(Math.sin(tt / 900 + p.p))) + ")"; x.fillRect(p.x, p.y * 0.5, 1.5, 1.5); });
            x.strokeStyle = "rgba(255,61,200," + (0.55 + b * 0.4) + ")"; x.lineWidth = 1.2;
            const hz = h * 0.56, off = (tt / 30) % 40;
            for (let k = 0; k < 14; k++) { const yy = hz + Math.pow((k * 40 + off) / 560, 2) * (h - hz); x.beginPath(); x.moveTo(0, yy); x.lineTo(w, yy); x.stroke(); }
            for (let k = -10; k <= 10; k++) { x.beginPath(); x.moveTo(w / 2 + k * 14, hz); x.lineTo(w / 2 + k * w * 0.18, h); x.stroke(); }
        },
        // Pluie sombre, éclairs au rythme
        trap(x, w, h, tt, b, c) {
            x.fillStyle = rgba(mix(c, -0.5).map((v) => Math.max(0, v * 0.35)), 1); x.fillRect(0, 0, w, h);
            if (b > 0.55) { x.fillStyle = rgba(mix(c, 0.5), (b - 0.55) * 0.5); x.fillRect(0, 0, w, h); }
            x.strokeStyle = rgba(mix(c, 0.6), 0.45); x.lineWidth = 1;
            particles.forEach((p) => {
                p.y += 4 + p.v * 6; p.x -= 1;
                if (p.y > h) { p.y = -20; p.x = Math.random() * (w + 60); }
                x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - 3, p.y + 12 + p.r * 10); x.stroke();
            });
        },
        // Tunnel de barres stroboscopiques
        techno(x, w, h, tt, b, c) {
            x.fillStyle = "#050505"; x.fillRect(0, 0, w, h);
            x.save(); x.translate(w / 2, h / 2); x.rotate(tt / 4000);
            for (let k = 12; k > 0; k--) {
                const s = ((k + (tt / 400) % 1) / 12) * Math.max(w, h) * 0.9;
                x.strokeStyle = k % 2 ? rgba(mix(c, 0.4), 0.15 + b * 0.5) : "rgba(212,255,63," + (0.08 + b * 0.35) + ")";
                x.lineWidth = 3; x.strokeRect(-s / 2, -s / 2, s, s);
            }
            x.restore();
        },
        // Aurores qui ondulent lentement
        ambient(x, w, h, tt, b, c) {
            x.fillStyle = "#070912"; x.fillRect(0, 0, w, h);
            x.globalCompositeOperation = "lighter";
            for (let k = 0; k < 4; k++) {
                x.beginPath();
                for (let i = 0; i <= w; i += 8) {
                    const y = h * (0.35 + k * 0.1) + Math.sin(i / 70 + tt / (2200 + k * 500) + k) * 26 + Math.sin(i / 23 + tt / 1300) * 6;
                    i ? x.lineTo(i, y) : x.moveTo(i, y);
                }
                x.lineTo(w, h); x.lineTo(0, h); x.closePath();
                x.fillStyle = rgba(k % 2 ? mix(c, 0.4) : [80, 220, 190], 0.08 + b * 0.05);
                x.fill();
            }
            x.globalCompositeOperation = "source-over";
        },
        // Boule à facettes : points colorés qui rebondissent
        funk(x, w, h, tt, b, c) {
            x.fillStyle = rgba(mix(c, -0.2).map((v) => Math.max(0, v * 0.6)), 1); x.fillRect(0, 0, w, h);
            const cols = ["#ff4ecd", "#d4ff3f", "#3dd6ff", "#ffb13d"];
            particles.forEach((p, i) => {
                const bounce = Math.abs(Math.sin(tt / (380 + p.v * 200) + p.p));
                const y = h * 0.85 - bounce * h * (0.3 + p.r * 0.45) * (0.8 + b * 0.4);
                x.fillStyle = cols[i % 4];
                x.globalAlpha = 0.75;
                x.beginPath(); x.arc((p.x + tt / 40 * (p.v - 0.5)) % w, y, 6 + p.r * 10, 0, 7); x.fill();
            });
            x.globalAlpha = 1;
        }
    };

    function drawCanvas(ts) {
        if (!cv || !state.npOpen || !state.currentId) return;
        const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
        if (!w || !h) return;
        if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
        const song = SONGS[state.currentId] || SONGS[1];
        if (song.style !== lastStyle || w !== lastW) { lastStyle = song.style; lastW = w; seed(song.style, w, h); }
        cx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const tt = state.playing && !reduce ? ts - t0 : 0;
        (PAINT[song.style] || PAINT.lofi)(cx, w, h, tt, getBeat(), trackColor());
    }

    /* =================================================================
       3. CARTES 3D
    ================================================================= */
    const TILT_SEL = ".card, .quick, .hero-cover, .pick, .browse-tile, .artist-avatar";
    let tiltEl = null;

    function tiltTarget(el) {
        if (el.classList.contains("card")) return el.querySelector(".card-img");
        return el;
    }
    function resetTilt(el) {
        if (!el) return;
        const tg = tiltTarget(el);
        if (tg) { tg.style.transform = ""; tg.classList.remove("fx-tilting"); }
        el.style.removeProperty("--gx"); el.style.removeProperty("--gy");
        el.classList.remove("fx-glare-on");
    }

    if (fine && !reduce) {
        document.addEventListener("pointermove", function (e) {
            const el = e.target.closest(TILT_SEL);
            if (el !== tiltEl) { resetTilt(tiltEl); tiltEl = el; }
            if (!el) return;
            const r = el.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
            el.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
            el.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
            el.classList.add("fx-glare-on");
            if (el.classList.contains("quick") || el.classList.contains("pick")) return; // bandeaux plats : reflet seulement
            const tg = tiltTarget(el);
            if (!tg) return;
            const max = el.classList.contains("hero-cover") ? 7 : 10;
            const sc = el.classList.contains("hero-cover") ? 1.02 : 1.03;
            tg.classList.add("fx-tilting");
            tg.style.transform = "perspective(700px) rotateX(" + ((0.5 - py) * max).toFixed(2) + "deg) rotateY(" + ((px - 0.5) * max).toFixed(2) + "deg) scale(" + sc + ")";
        }, { passive: true });
        document.addEventListener("pointerleave", () => { resetTilt(tiltEl); tiltEl = null; });
    }

    /* =================================================================
       4. MICRO-INTERACTIONS
    ================================================================= */
    // --- Like : explosion de cœurs et d'étincelles
    function burst(el) {
        const r = el.getBoundingClientRect();
        const cxp = r.left + r.width / 2, cyp = r.top + r.height / 2;
        for (let i = 0; i < 12; i++) {
            const p = document.createElement("span");
            p.className = "fx-spark" + (i % 3 === 0 ? " heart" : "");
            p.style.left = cxp + "px"; p.style.top = cyp + "px";
            document.body.appendChild(p);
            const a = (i / 12) * Math.PI * 2 + Math.random() * 0.4, d = 26 + Math.random() * 26;
            p.animate([
                { transform: "translate(-50%,-50%) scale(0.4)", opacity: 1 },
                { transform: "translate(calc(-50% + " + Math.cos(a) * d + "px), calc(-50% + " + Math.sin(a) * d + "px)) scale(1)", opacity: 1, offset: 0.6 },
                { transform: "translate(calc(-50% + " + Math.cos(a) * d * 1.3 + "px), calc(-50% + " + (Math.sin(a) * d * 1.3 + 10) + "px)) scale(0.2)", opacity: 0 }
            ], { duration: 650 + Math.random() * 200, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)" }).onfinish = () => p.remove();
            setTimeout(() => p.remove(), 1100);
        }
    }

    // --- Suivre : pluie de confettis
    function confetti(el) {
        const r = el.getBoundingClientRect();
        const cols = ["#d4ff3f", "#ff4ecd", "#3dd6ff", "#ffffff", "#ffb13d"];
        for (let i = 0; i < 46; i++) {
            const p = document.createElement("span");
            p.className = "fx-confetti";
            p.style.background = cols[i % cols.length];
            p.style.left = r.left + r.width / 2 + "px"; p.style.top = r.top + r.height / 2 + "px";
            document.body.appendChild(p);
            const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 120 + Math.random() * 180;
            const dx = Math.cos(a) * v, dy = Math.sin(a) * v;
            p.animate([
                { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
                { transform: "translate(" + dx + "px," + dy + "px) rotate(" + (Math.random() * 540) + "deg)", opacity: 1, offset: 0.45 },
                { transform: "translate(" + dx * 1.25 + "px," + (dy + 260) + "px) rotate(" + (Math.random() * 900) + "deg)", opacity: 0 }
            ], { duration: 1300 + Math.random() * 600, easing: "cubic-bezier(0.2, 0.6, 0.4, 1)" }).onfinish = () => p.remove();
            setTimeout(() => p.remove(), 2200);
        }
    }

    if (!reduce) {
        document.addEventListener("click", function (e) {
            const like = e.target.closest("[data-like]");
            if (like) setTimeout(() => { if (like.classList.contains("is-on") || state.liked.has(parseInt(like.dataset.like, 10))) burst(like); }, 0);
            const follow = e.target.closest("[data-follow]");
            if (follow) setTimeout(() => { if (state.following) confetti(follow); }, 0);
        });
    }

    // --- Boutons aimantés
    const MAG_SEL = ".play-btn:not(.card-play):not(.quick-play), .pill-btn, .white-btn, .outline-btn, .btn-green, .pl-play, .iv-btn, .cine-play";
    let magEl = null;
    if (fine && !reduce) {
        document.addEventListener("pointermove", function (e) {
            let el = e.target.closest(MAG_SEL);
            if (el !== magEl) { if (magEl) magEl.style.translate = ""; magEl = el; }
            if (!el) return;
            const r = el.getBoundingClientRect();
            const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
            el.style.translate = clamp(dx * 0.25, -8, 8).toFixed(1) + "px " + clamp(dy * 0.3, -6, 6).toFixed(1) + "px";
        }, { passive: true });
    }

    /* =================================================================
       5. GESTES TACTILES
    ================================================================= */
    function swipe(el, handlers, opts) {
        if (!el) return;
        let sx = 0, sy = 0, st = 0, active = false, axis = null;
        el.addEventListener("touchstart", function (e) {
            if (e.touches.length !== 1) return;
            if (opts && opts.ignore && e.target.closest(opts.ignore)) return;
            sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); active = true; axis = null;
        }, { passive: true });
        el.addEventListener("touchmove", function (e) {
            if (!active) return;
            const dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
            if (!axis && Math.hypot(dx, dy) > 10) axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
            if (handlers.move) handlers.move(dx, dy, axis);
        }, { passive: true });
        el.addEventListener("touchend", function (e) {
            if (!active) return;
            active = false;
            const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy, fast = Date.now() - st < 400;
            if (handlers.end) handlers.end(dx, dy, axis, fast);
        });
    }

    function slideCover(dir) {
        const img = $("#np-hero");
        if (!img) return;
        img.classList.remove("fx-swipe-l", "fx-swipe-r"); void img.offsetWidth;
        img.classList.add(dir < 0 ? "fx-swipe-l" : "fx-swipe-r");
    }

    const np = $("#np");
    // Panneau En lecture : glisser la pochette à gauche / droite = titre suivant / précédent
    swipe($("#np-hero"), {
        move(dx, dy, axis) { if (axis === "x") $("#np-hero").style.transform = "translateX(" + dx * 0.6 + "px) rotate(" + dx * 0.02 + "deg)"; },
        end(dx, dy, axis) {
            $("#np-hero").style.transform = "";
            if (axis !== "x" || Math.abs(dx) < 60) return;
            slideCover(dx);
            if (dx < 0) next(); else prev();
        }
    });
    // Panneau : tirer l'en-tête vers le bas pour fermer (mobile)
    swipe($(".np-head"), {
        move(dx, dy, axis) { if (axis === "y" && dy > 0 && window.innerWidth <= 820) np.style.transform = "translateY(" + dy + "px)"; },
        end(dx, dy, axis, fast) {
            np.style.transform = "";
            if (axis === "y" && window.innerWidth <= 820 && (dy > 140 || (fast && dy > 50))) closeNP();
        }
    });
    // Mini-lecteur : glisser vers le haut = ouvrir, à gauche / droite = suivant / précédent
    swipe($("#player"), {
        end(dx, dy, axis) {
            if (window.innerWidth > 820) return;
            if (axis === "y" && dy < -40) openNP();
            else if (axis === "x" && Math.abs(dx) > 60) { if (dx < 0) next(); else prev(); }
        }
    }, { ignore: "button, a, .slider" });

    /* =================================================================
       6. VISUALISEUR PLEIN ÉCRAN (mode ciné)
    ================================================================= */
    const EXPAND = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M4 4h6v2H6v4H4V4zm10 0h6v6h-2V6h-4V4zM4 14h2v4h4v2H4v-6zm14 0h2v6h-6v-2h4v-4z"/></svg>';
    const cine = document.createElement("div");
    cine.className = "cine";
    cine.setAttribute("role", "dialog");
    cine.setAttribute("aria-label", "Visualiseur plein écran");
    cine.setAttribute("aria-hidden", "true");
    cine.innerHTML =
        '<canvas class="cine-viz" aria-hidden="true"></canvas>' +
        '<button class="icon-btn cine-close" aria-label="Fermer le visualiseur">' + icon("close", 28) + "</button>" +
        '<div class="cine-center"><div class="cine-disc"><img alt=""></div></div>' +
        '<div class="cine-info"><span class="cine-genre"></span><strong class="cine-title"></strong><span class="cine-artist"></span>' +
            '<div class="cine-ctrl">' +
                '<button class="icon-btn" data-cine="prev" aria-label="Précédent">' + icon("prev", 26) + "</button>" +
                '<button class="cine-play" data-cine="play" aria-label="Lecture / pause"></button>' +
                '<button class="icon-btn" data-cine="next" aria-label="Suivant">' + icon("next", 26) + "</button>" +
            "</div>" +
        "</div>";
    document.body.appendChild(cine);
    const cineCv = $(".cine-viz", cine), cineCx = cineCv.getContext("2d");
    let cineOpen = false;
    const bars = new Float32Array(96);

    function fillCine() {
        const t = byId(state.currentId) || byId(1);
        $(".cine-disc img", cine).src = t.art;
        $(".cine-title", cine).innerHTML = t.title;
        $(".cine-artist", cine).textContent = "Sebastian Mora · " + t.sub;
        $(".cine-genre", cine).textContent = (SONGS[t.id] || SONGS[1]).genre;
        $(".cine-play", cine).innerHTML = icon(state.playing ? "pause" : "play", 30);
        cine.style.setProperty("--cc", t.color);
    }
    function openCine() {
        if (!state.currentId) { if (typeof selectTrack === "function") selectTrack(1, "album", { openPanel: false }); }
        cineOpen = true;
        fillCine();
        cine.classList.add("open");
        cine.setAttribute("aria-hidden", "false");
        if (cine.requestFullscreen && window.innerWidth > 820) cine.requestFullscreen().catch(() => {});
    }
    function closeCine() {
        cineOpen = false;
        cine.classList.remove("open");
        cine.setAttribute("aria-hidden", "true");
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }
    document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && cineOpen && window.innerWidth > 820) closeCine(); });

    cine.addEventListener("click", function (e) {
        const b = e.target.closest("[data-cine]");
        if (e.target.closest(".cine-close")) { closeCine(); return; }
        if (!b) return;
        if (b.dataset.cine === "play") togglePlay();
        else if (b.dataset.cine === "next") next();
        else prev();
        setTimeout(fillCine, 30);
    });
    document.addEventListener("keydown", function (e) {
        // Touche F : bascule le plein écran quand un titre est en cours
        if (e.key.toLowerCase() === "f" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {
            const typing = e.target.closest && e.target.closest("input, textarea, select, [contenteditable]");
            if (!typing && !document.body.classList.contains("intro-open") && state.currentId) {
                e.preventDefault();
                if (cineOpen) closeCine(); else openCine();
                return;
            }
        }
        if (!cineOpen) return;
        if (e.key === "Escape") closeCine();
        else if (e.key === " ") { e.preventDefault(); togglePlay(); setTimeout(fillCine, 30); }
        else if (e.key === "ArrowRight") { next(); setTimeout(fillCine, 30); }
        else if (e.key === "ArrowLeft") { prev(); setTimeout(fillCine, 30); }
    });

    // Boutons d'ouverture : lecteur (bureau) + en-tête du panneau (mobile)
    function addOpener(parent, before, cls) {
        if (!parent) return;
        const b = document.createElement("button");
        b.className = "icon-btn " + cls;
        b.setAttribute("aria-label", "Visualiseur plein écran");
        b.title = "Visualiseur plein écran (F)";
        b.innerHTML = EXPAND;
        b.addEventListener("click", openCine);
        parent.insertBefore(b, before || null);
    }
    addOpener($(".pl-right"), $("#btn-mute"), "cine-open");
    addOpener($(".np-head"), $("#np-close"), "cine-open np-cine-open");

    let lastCineId = null, lastCinePlaying = null;
    function drawCine(ts) {
        if (!cineOpen) return;
        if (state.currentId !== lastCineId || state.playing !== lastCinePlaying) { lastCineId = state.currentId; lastCinePlaying = state.playing; fillCine(); }
        const w = cineCv.clientWidth, h = cineCv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
        if (cineCv.width !== Math.round(w * dpr)) { cineCv.width = Math.round(w * dpr); cineCv.height = Math.round(h * dpr); }
        const x = cineCx;
        x.setTransform(dpr, 0, 0, dpr, 0, 0);
        x.clearRect(0, 0, w, h);
        const data = state.playing ? Sound.levels() : null;
        const t = byId(state.currentId) || byId(1);
        const c = hexToRgb(t.color), lime = [212, 255, 63];
        const disc = $(".cine-disc", cine).getBoundingClientRect();
        const ccx = disc.left + disc.width / 2, ccy = disc.top + disc.height / 2, R = disc.width / 2 + 14;
        const n = bars.length;
        for (let i = 0; i < n; i++) {
            const k = i < n / 2 ? i : n - 1 - i; // symétrique
            let target = 0;
            if (state.playing) {
                target = data ? data[1 + Math.floor((k / (n / 2)) * 40)] / 255 : (0.25 + 0.2 * Math.sin(ts / 300 + k * 0.4)) * (0.6 + getBeat());
            }
            bars[i] += (target - bars[i]) * 0.25;
            const a = (i / n) * Math.PI * 2 - Math.PI / 2 + ts / 9000;
            const len = 6 + bars[i] * Math.min(w, h) * 0.22;
            x.strokeStyle = rgba(i % 2 ? lime : mix(c, 0.5), 0.35 + bars[i] * 0.65);
            x.lineWidth = Math.max(2, (Math.PI * 2 * R) / n - 3);
            x.lineCap = "round";
            x.beginPath();
            x.moveTo(ccx + Math.cos(a) * R, ccy + Math.sin(a) * R);
            x.lineTo(ccx + Math.cos(a) * (R + len), ccy + Math.sin(a) * (R + len));
            x.stroke();
        }
        cine.style.setProperty("--cb", getBeat().toFixed(3));
    }

    /* ---------- Boucle commune ---------- */
    function loop(ts) {
        drawCanvas(ts);
        drawCine(ts);
        requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
})();

/* =====================================================================
   7. Indications pour le jury : des flèches montrent où cliquer
      a. le bouton lecture, qui lance le portfolio (jusqu'au premier titre)
      b. puis « Tout afficher » sur la carte « Temps forts » du panneau
         En lecture (jusqu'à la première ouverture de la vue)
   ===================================================================== */
(function () {
    "use strict";

    const body = document.body;
    const mobile = window.matchMedia("(max-width: 820px)");
    const verb = window.matchMedia("(hover: none)").matches ? "Appuyez" : "Cliquez";
    const ARROWS = {
        down: "M12 3v16m0 0-6.5-6.5M12 19l6.5-6.5",
        right: "M3 12h16m0 0-6.5-6.5M19 12l-6.5 6.5",
        up: "M12 21V5m0 0-6.5 6.5M12 5l6.5 6.5"
    };

    // Une étiquette + une flèche, placées en position fixe à côté d'une cible
    function makeHint(text) {
        const el = document.createElement("div");
        el.className = "start-hint";
        el.setAttribute("aria-hidden", "true");
        el.innerHTML = '<span class="sh-label">' + text + '</span>' +
            '<svg class="sh-arrow" viewBox="0 0 24 24" width="34" height="34"><path d="" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        body.appendChild(el);
        const path = el.querySelector("path");
        let ring = null;

        return {
            // dir "down" : au-dessus de la cible, flèche vers le bas ; "up" : en dessous, flèche vers le haut ;
            // "right" : à gauche, flèche vers la droite
            show: function (target, dir, ringEl) {
                if (ring && ring !== ringEl) ring.classList.remove("start-target");
                ring = ringEl;
                ring.classList.add("start-target");
                el.classList.toggle("right", dir === "right");
                el.classList.toggle("up", dir === "up");
                path.setAttribute("d", ARROWS[dir]);
                const r = target.getBoundingClientRect();
                if (dir === "right") {
                    el.style.left = (r.left - 10) + "px";
                    el.style.top = (r.top + r.height / 2) + "px";
                } else {
                    const cx = r.left + r.width / 2;
                    const w = el.offsetWidth;
                    const left = Math.min(Math.max(cx - w / 2, 12), window.innerWidth - w - 12);
                    el.style.left = left + "px";
                    el.style.top = (dir === "up" ? r.bottom + 8 : r.top - 8) + "px";
                    el.style.setProperty("--ax", (cx - left) + "px");
                }
                el.classList.add("on");
            },
            hide: function () {
                el.classList.remove("on");
                if (ring) ring.classList.remove("start-target");
            },
            remove: function () {
                this.hide();
                setTimeout(function () { el.remove(); }, 500);
            }
        };
    }

    const playHint = makeHint(verb + " ici pour lancer le portfolio");
    const lyricsHint = makeHint(verb + " ici pour lire toute la section");
    let playDone = false;
    let lyricsDone = false;

    const blocked = () => body.classList.contains("booting") || body.classList.contains("intro-open");

    // a. Bouton lecture du lecteur (mini-lecteur sur mobile)
    function placePlay() {
        if (playDone) return;
        if (body.classList.contains("has-track")) { playDone = true; playHint.remove(); return; }
        const t = document.querySelector(mobile.matches ? ".player .mobile-play" : ".player .pl-center .pl-play");
        if (!t || blocked() || !t.offsetParent) { playHint.hide(); return; }
        playHint.show(t, "down", t);
    }

    // b. Carte « Temps forts », visible dans le panneau En lecture
    function placeLyrics() {
        if (lyricsDone) return;
        if (typeof state !== "undefined" && state.route === "lyrics") { lyricsDone = true; lyricsHint.remove(); return; }
        const card = document.getElementById("np-lyrics");
        const pill = card && card.querySelector(".ly-open");
        const scroller = document.getElementById("np-scroll");
        if (!pill || !scroller || !body.classList.contains("has-track") || !body.classList.contains("np-open") || blocked()) {
            lyricsHint.hide();
            return;
        }
        const head = card.querySelector("header").getBoundingClientRect();
        const view = scroller.getBoundingClientRect();
        const c = card.getBoundingClientRect();
        // le panneau doit être ouvert et l'en-tête de la carte entièrement à l'écran
        if (c.width < 100 || head.top < view.top || head.bottom > view.bottom || c.left >= window.innerWidth - 40) {
            lyricsHint.hide();
            return;
        }
        // sur mobile, en dessous du bouton pour ne pas cacher les commandes de lecture
        if (mobile.matches || c.left < 300) lyricsHint.show(pill, "up", pill);
        else lyricsHint.show({ getBoundingClientRect: () => ({ left: c.left, top: head.top, height: head.height }) }, "right", pill);
    }

    // Le panneau s'ouvre en transition et défile : on suit la cible image par image tant qu'une flèche reste à montrer
    function loop() {
        placePlay();
        placeLyrics();
        if (!playDone || !lyricsDone) requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
})();
