/* =====================================================================
   PAGE PROJETS — carrousel 3D interactif (#/projets)
   Glisser (souris ou doigt), flèches, clavier ← →, molette, clic sur une
   carte pour la centrer, clic sur la carte centrale pour voir sa vidéo.
   ===================================================================== */
(function () {
    "use strict";

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const PROJECTS = [
        { name: "Evicoda", tag: "Everial · Alternance", stack: "Migration vers une nouvelle version", desc: "Montée de version sécurisée par des sauvegardes, avec un déploiement automatisé pour chaque client.",
          img: null, face: "evicoda", logo: "Images/projets/evicoda.svg", glow: "#0780bc", font: "archivo" },
        { name: "Xbound", tag: "Everial · Alternance", stack: "Notre deuxième chaîne de dématérialisation", desc: "Nouvel écran de vidéocodage : recherche dynamique dans le référentiel pour l'équipe de saisie.",
          img: null, face: "xbound", glow: "#475569", font: "anton metal" },
        { name: "Expostar", tag: "Projet perso · 3D", stack: "Planificateur d'expositions en 3D", desc: "Dessiner une salle, y placer des œuvres, puis la parcourir en 3D ou en visite guidée.",
          img: "Images/projets/expostar.jpg", pos: "65% 50%", video: "Videos/expostar.mp4", live: "https://expo-star.vercel.app/", font: "anton metal" },
        { name: "StockSync Pro", tag: "PWA · Hors ligne", stack: "Gestion de stocks et de factures", desc: "Inventaire, scanner de codes-barres, factures et rapports, même sans connexion.",
          img: "Images/projets/stocksync.jpg", pos: "70% 30%", video: "Videos/stocksync.mp4", font: "archivo", title: "Stock<br>Sync Pro" },
        { name: "GSB AppliFrais", tag: "React · Express · MongoDB", stack: "Notes de frais des visiteurs médicaux", desc: "Le visiteur saisit sa fiche du mois, le comptable la contrôle, la valide et la met en paiement.",
          img: "Images/projets/applifrais.jpg", pos: "50% 0%", video: "Videos/applifrais.mp4", font: "playfair", kick: "GSB", title: "AppliFrais" },
        { name: "GSB Ordonnances", tag: "C# · WinForms · MySQL", stack: "Application de bureau pour médecins", desc: "Connexion RPPS, gestion des patients et rédaction d'ordonnances.",
          img: "Images/projets/ordonnances.png", pos: "45% 50%", video: "Videos/ordonnances.mp4", font: "bebas", kick: "GSB", title: "Ordonnances" },
        { name: "BrickFinder", tag: "API REST · IA de vision", stack: "Photo de briques → modèles constructibles", desc: "Une IA de vision fait l'inventaire, l'API calcule ce qui est constructible.",
          img: null, font: "anton", title: "Brick<br>Finder" },
        { name: "Kahoot", tag: "C# · POO", stack: "Application de quiz", desc: "Créer des questions, cocher la bonne réponse, puis jouer et marquer des points.",
          img: "Images/projets/kahoot.png", pos: "50% 60%", font: "archivo" },
        { name: "Tier List", tag: "JavaScript · Drag & drop", stack: "Générateur de classement", desc: "Ajouter des images puis les classer par glisser-déposer dans les rangs.",
          img: "Images/projets/tierlist.png", pos: "50% 15%", font: "anton metal" },
        { name: "Kuzco", tag: "HTML · CSS · JS", stack: "Filtre interactif façon Snapchat", desc: "Des éléments de lama se superposent dynamiquement à l'image.",
          img: "Images/projets/kuzco.jpg", pos: "50% 30%", font: "playfair" }
    ];
    const N = PROJECTS.length;
    const BRICK = '<b>POST</b> /api/inventaire\n{ "type": "Brick 2 x 4", "quantite": 6 }\n<b>GET</b>  /api/test-faisabilite  → 72 %';
    const pad = (n) => String(n).padStart(2, "0");

    /* ---------- HTML du carrousel (page Projets et Temps forts de PROJETS) ---------- */
    function carouselHTML() {
        const cards = PROJECTS.map((p, i) =>
            '<div class="pc-card" data-i="' + i + '" role="button" tabindex="-1" aria-label="' + p.name + '">' +
                '<div class="pc-glow"' + (p.img ? ' style="background-image:url(' + p.img + ')"' : ' style="background:' + (p.glow || '#c2410c') + '"') + '></div>' +
                '<div class="pc-face' + (p.img ? '' : ' ' + (p.face || 'brick')) + '">' +
                    (p.img ? '<img src="' + p.img + '" style="object-position:' + p.pos + '" alt="" draggable="false">'
                        : p.logo ? '<img class="pc-logo" src="' + p.logo + '" alt="" draggable="false">'
                        : p.face ? '' : '<pre>' + BRICK + '</pre>') +
                    '<span class="pc-tag">' + p.tag + '</span>' +
                    '<span class="pc-num">' + pad(i + 1) + ' / ' + pad(N) + '</span>' +
                    '<div class="pc-title f-' + p.font.split(" ")[0] + (p.font.indexOf("metal") > -1 ? ' metal' : '') + '">' +
                        (p.kick ? '<span class="pc-kick">' + p.kick + '</span>' : '') + (p.title || p.name) + '</div>' +
                    (p.video ? '<span class="pc-play">' + icon("play", 30) + '</span>' : '') +
                '</div>' +
                '<div class="pc-shade"></div>' +
            '</div>'
        ).join("");
        return '<div class="pc-stage" id="pc-stage" aria-roledescription="carrousel" aria-label="Projets">' +
                '<div class="pc-rig" id="pc-rig">' + cards + '</div>' +
                '<button class="pc-arrow prev" id="pc-prev" aria-label="Projet précédent">' + icon("chevLeft", 30) + '</button>' +
                '<button class="pc-arrow next" id="pc-next" aria-label="Projet suivant">' + icon("chevRight", 30) + '</button>' +
            '</div>' +
            '<div class="pc-caption" id="pc-caption" aria-live="polite"></div>' +
            '<div class="pc-dots" id="pc-dots">' + PROJECTS.map((p, i) => '<button class="pc-dot" data-dot="' + i + '" aria-label="' + p.name + '"></button>').join("") + '</div>' +
            '<p class="pc-hint">Glissez, utilisez les flèches ← → ou cliquez sur une carte</p>';
    }

    /* ---------- Page #/projets ---------- */
    VIEWS.projets = function () {
        return '<div class="page projets-page">' +
            '<div class="pc-head"><span>Sebastian</span><span>·</span><span>Mora</span><span>·</span><span>Projets</span><span>·</span><span>2026</span></div>' +
            carouselHTML() + footerHTML() +
        '</div>';
    };

    /* ---------- Temps forts de la track PROJETS : le carrousel remplace la liste ---------- */
    const lyricsView = VIEWS.lyrics;
    VIEWS.lyrics = function () {
        const t = byId(state.currentId);
        if (!t || t.id !== 4) return lyricsView();
        // Un projet par tranche de la durée du titre, comme les autres temps forts
        const dur = toSec(t.duration), usable = Math.max(10, dur - 6);
        state.lyr = { id: 4, carousel: true, starts: PROJECTS.map((p, i) => 2 + (i * usable) / N), idx: -1 };
        return '<div class="page lyrics lyrics-carousel">' +
            '<div class="ly-head"><img src="' + t.art + '" alt=""><div><span>Temps forts</span><strong>' + t.title + '</strong><em>' + ARTIST.name + '</em></div></div>' +
            carouselHTML() +
        '</div>';
    };

    /* ---------- Carrousel ---------- */
    let st = null;

    function mount() {
        const stage = document.getElementById("pc-stage");
        if (!stage) return;
        if (st && st.raf) cancelAnimationFrame(st.raf);
        st = {
            stage, cards: [...stage.querySelectorAll(".pc-card")], dots: [...document.querySelectorAll(".pc-dot")],
            caption: document.getElementById("pc-caption"),
            c: st ? st.target : 0, target: st ? st.target : 0, vel: 0,
            drag: null, shown: -1, raf: 0
        };
        size();
        bind();
        tick();
    }

    function size() {
        const w = st.stage.clientWidth;
        st.cw = Math.max(240, Math.min(560, w * (w < 700 ? 0.74 : 0.46)));
        st.stage.style.setProperty("--cw", st.cw + "px");
        st.stage.style.setProperty("--ch", Math.round(st.cw * 0.625) + "px");
        st.gap = st.cw * 0.86;
    }

    function layout() {
        const c = st.c;
        st.cards.forEach((el, i) => {
            const d = i - c, ad = Math.abs(d), s = Math.sign(d);
            const x = ad <= 1 ? d * st.gap : s * (st.gap + (ad - 1) * st.gap * 0.45);
            const rot = -Math.max(-2, Math.min(2, d)) * 34;
            const z = -Math.min(ad, 3) * st.cw * 0.45;
            el.style.transform = "translate3d(" + x.toFixed(1) + "px,0," + z.toFixed(1) + "px) rotateY(" + rot.toFixed(2) + "deg)";
            el.style.opacity = ad > 2.6 ? Math.max(0, 1 - (ad - 2.6) * 1.5) : 1;
            el.style.zIndex = String(100 - Math.round(ad * 10));
            el.style.pointerEvents = ad > 2.6 ? "none" : "";
            el.firstChild.style.opacity = (Math.max(0, 1 - ad * 1.4) * 0.75).toFixed(3);
            el.lastChild.style.opacity = (Math.min(ad, 1.6) * 0.42).toFixed(3);
            el.classList.toggle("is-center", ad < 0.5);
        });
        const k = Math.max(0, Math.min(N - 1, Math.round(c)));
        if (k !== st.shown) { st.shown = k; caption(k); }
    }

    function caption(k) {
        const p = PROJECTS[k];
        st.dots.forEach((d, i) => d.classList.toggle("on", i === k));
        st.caption.innerHTML =
            '<h2>' + p.name + '</h2>' +
            '<p class="pc-stack">' + p.stack + '</p>' +
            '<p class="pc-desc">' + p.desc + '</p>' +
            '<div class="pc-actions">' +
                (p.video ? '<button class="pc-btn" data-pc-video="' + k + '">' + icon("play", 18) + 'Voir la vidéo</button>' : '') +
                (p.live ? '<a class="pc-btn ghost" href="' + p.live + '" target="_blank" rel="noopener">' + icon("external", 16) + 'Tester en direct</a>' : '') +
                '<button class="pc-btn' + (p.video ? ' ghost' : '') + '" data-pc-details="' + k + '">' + icon("info", 16) + 'Détails</button>' +
            '</div>';
        st.caption.classList.remove("swap"); void st.caption.offsetWidth; st.caption.classList.add("swap");
    }

    function tick() {
        if (!document.body.contains(st.stage)) { st.raf = 0; return; }
        if (!st.drag) {
            const k = reduce ? 1 : 0.14;
            st.c += (st.target - st.c) * k;
            if (Math.abs(st.target - st.c) < 0.001) st.c = st.target;
        }
        layout();
        st.raf = requestAnimationFrame(tick);
    }

    function goTo(i) { st.target = Math.max(0, Math.min(N - 1, i)); }
    let lastUser = 0;
    const touched = () => { lastUser = Date.now(); };
    function follow(i) { if (st && document.body.contains(st.stage) && Date.now() - lastUser > 4000) goTo(i); }

    function bind() {
        const stage = st.stage;
        document.getElementById("pc-prev").onclick = () => { touched(); goTo(Math.round(st.target) - 1); };
        document.getElementById("pc-next").onclick = () => { touched(); goTo(Math.round(st.target) + 1); };
        stage.addEventListener("pointerdown", touched);
        stage.addEventListener("wheel", touched, { passive: true });

        stage.addEventListener("pointerdown", function (e) {
            if (e.button !== 0 || e.target.closest(".pc-arrow")) return;
            st.drag = { x: e.clientX, c0: st.c, last: e.clientX, t: performance.now(), v: 0, moved: false, card: e.target.closest(".pc-card") };
            stage.setPointerCapture(e.pointerId);
            stage.classList.add("dragging");
        });
        stage.addEventListener("pointermove", function (e) {
            const dr = st.drag;
            if (!dr) return;
            const dx = e.clientX - dr.x;
            if (Math.abs(dx) > 6) dr.moved = true;
            const now = performance.now();
            dr.v = (e.clientX - dr.last) / Math.max(1, now - dr.t);
            dr.last = e.clientX; dr.t = now;
            st.c = Math.max(-0.4, Math.min(N - 0.6, dr.c0 - dx / st.gap));
        });
        const end = function (e) {
            const dr = st.drag;
            if (!dr) return;
            st.drag = null;
            stage.classList.remove("dragging");
            if (dr.moved) {
                // un geste rapide avance d'une ou deux cartes de plus, pas davantage
                const fling = Math.max(-2, Math.min(2, -dr.v * 1.5));
                goTo(Math.round(st.c + fling));
            } else {
                const card = dr.card; // (avec la capture du pointeur, e.target est la scène)
                if (!card) return;
                const i = +card.dataset.i;
                if (Math.round(st.c) === i) openCenter(i); else goTo(i);
            }
        };
        stage.addEventListener("pointerup", end);
        stage.addEventListener("pointercancel", end);
        stage.addEventListener("wheel", function (e) {
            const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
            if (!dx) return;
            e.preventDefault();
            st.wheel = (st.wheel || 0) + dx;
            if (Math.abs(st.wheel) > 60) { goTo(Math.round(st.target) + Math.sign(st.wheel)); st.wheel = 0; }
        }, { passive: false });

        document.getElementById("pc-dots").onclick = function (e) {
            const d = e.target.closest("[data-dot]");
            if (d) { touched(); goTo(+d.dataset.dot); }
        };
        st.caption.onclick = function (e) {
            const v = e.target.closest("[data-pc-video]");
            if (v) { openVideo(+v.dataset.pcVideo); return; }
            const det = e.target.closest("[data-pc-details]");
            if (det) openDetails(+det.dataset.pcDetails);
        };
    }

    window.addEventListener("resize", function () { if (st && document.body.contains(st.stage)) size(); });
    document.addEventListener("keydown", function (e) {
        if (!st || !document.body.contains(st.stage) || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        if (e.target.closest && e.target.closest("input, textarea, [contenteditable]")) return;
        if (document.querySelector(".pc-modal.open")) return;
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") touched();
        if (e.key === "ArrowRight") { e.preventDefault(); goTo(Math.round(st.target) + 1); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); goTo(Math.round(st.target) - 1); }
        else if (e.key === "Enter" && e.target === document.body) { openCenter(Math.round(st.target)); }
    });

    /* ---------- Vidéo en grand ---------- */
    const modal = document.createElement("div");
    modal.className = "pc-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML = '<div class="pc-modal-box"><button class="icon-btn pc-modal-close" aria-label="Fermer">' + icon("close", 26) + '</button>' +
        '<video controls playsinline></video><div class="pc-modal-cap"></div></div>';
    document.body.appendChild(modal);
    const mv = modal.querySelector("video");

    function openVideo(i) {
        const p = PROJECTS[i];
        mv.src = p.video;
        mv.poster = p.video.replace(".mp4", ".jpg");
        modal.querySelector(".pc-modal-cap").innerHTML = '<strong>' + p.name + '</strong><span>' + p.stack + '</span>' +
            (p.live ? '<a href="' + p.live + '" target="_blank" rel="noopener">' + icon("external", 14) + 'Tester en direct</a>' : '');
        modal.classList.add("open");
        mv.play().catch(function () {});
    }
    // Carte centrale : la vidéo si le projet en a une, sinon ses détails
    function openCenter(i) { if (PROJECTS[i].video) openVideo(i); else openDetails(i); }
    function closeVideo() { modal.classList.remove("open"); mv.pause(); mv.removeAttribute("src"); mv.load(); }
    modal.addEventListener("click", function (e) { if (e.target === modal || e.target.closest(".pc-modal-close")) closeVideo(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && modal.classList.contains("open")) closeVideo(); });

    /* ---------- Détails : ouvre le projet dans le panneau PROJETS ---------- */
    function openDetails(i) {
        const name = PROJECTS[i].name.toUpperCase();
        selectTrack(4, "album", { autoplay: state.playing });
        setTimeout(function () {
            const block = [...document.querySelectorAll("#np-desc .project-block")]
                .find((b) => b.querySelector(".project-block-title").textContent.toUpperCase().indexOf(name) === 0);
            if (!block) return;
            block.classList.add("open");
            block.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 450);
    }

    window.ProjectsCarousel = { mount: mount, follow: follow, goTo: function (i) { if (st) goTo(i); } };
})();
