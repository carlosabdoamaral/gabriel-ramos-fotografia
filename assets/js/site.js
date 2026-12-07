/* Cabeçalho, menu, portfólio filtrado, páginas de categoria e lightbox. */
(function () {
  const S = window.SITE;
  const F = window.FOTOS || {}; // gerado de pastas por tools/atualizar-fotos.mjs
  const fotosDe = (id) => F[id] || [];
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  // Moldura de foto: imagem real se houver src, senão placeholder neutro.
  // `sizes` diz ao navegador a largura exibida, para baixar o tamanho certo (pequeno ou grande).
  function frame(photo, { label = "", ar = "", dark = false, eager = false, sizes = "(max-width: 720px) 100vw, 33vw" } = {}) {
    const style = ar ? ` style="--ar:${ar}"` : "";
    if (photo && photo.src) {
      const srcset = `${esc(photo.sm)} ${photo.sw}w, ${esc(photo.src)} ${photo.w}w`;
      return `<div class="ph"${style}><img src="${esc(photo.sm)}" srcset="${srcset}" sizes="${sizes}" width="${photo.w}" height="${photo.h}" data-full="${esc(photo.src)}" alt="${esc(photo.alt || "")}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></div>`;
    }
    return `<div class="ph ph--empty${dark ? " ph--dark" : ""}"${style} data-label="${esc(label)}" role="img" aria-label="Espaço para foto: ${esc(label)}"></div>`;
  }

  // Lista de fotos da categoria; se vazia, molduras vazias com proporções variadas.
  const SHAPES = ["4 / 5", "3 / 2", "4 / 5", "2 / 3", "3 / 2", "4 / 5", "1 / 1", "2 / 3", "3 / 2"];
  function photosOf(cat, min = 9) {
    const fotos = fotosDe(cat.id);
    if (fotos.length) return fotos.map((f) => ({ ...f, ar: `${f.w} / ${f.h}` }));
    return SHAPES.slice(0, min).map((ar, i) => ({ src: "", ar, label: `${cat.nome} · ${String(i + 1).padStart(2, "0")}` }));
  }

  // ----- Cabeçalho -----
  const header = $(".header");
  if (header) {
    const overHero = header.dataset.over === "true";
    const sync = () => {
      const solid = !overHero || window.scrollY > 40;
      header.classList.toggle("header--solid", solid);
      header.classList.toggle("header--over", !solid);
    };
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    const btn = $(".menu-btn");
    btn?.addEventListener("click", () => {
      const open = header.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open);
    });
    $$(".nav a").forEach((a) => a.addEventListener("click", () => header.classList.remove("is-open")));
  }

  // ----- Imagens fixas (hero / retrato) -----
  $$("[data-frame]").forEach((el) => {
    const key = el.dataset.frame;
    const sizes = key === "hero" ? "100vw" : "(max-width: 860px) 100vw, 45vw";
    el.outerHTML = frame(F[key], { label: el.dataset.label, dark: key === "hero", eager: key === "hero", sizes });
  });

  // ----- Home: tiles das categorias -----
  const cats = $("#cats");
  if (cats) {
    cats.innerHTML = S.categorias
      .map(
        (c) => `
      <a class="cat reveal" href="${c.id}.html">
        ${frame(fotosDe(c.id)[0], { label: c.nome, dark: true, sizes: "(max-width: 720px) 100vw, 60vw" })}
        <div class="cat__cap"><div><small>${esc(c.kicker)}</small><h3>${esc(c.nome)}</h3></div><span class="arrow" aria-hidden="true">→</span></div>
      </a>`
      )
      .join("");
  }

  // ----- Home: portfólio filtrado por tipo -----
  const filters = $("#filters");
  const homeGal = $("#home-gallery");
  if (filters && homeGal) {
    const items = S.categorias.flatMap((c) => photosOf(c, 3).slice(0, 3).map((p) => ({ ...p, cat: c.id })));
    homeGal.innerHTML = items
      .map((p) => `<button class="item" type="button" data-cat="${p.cat}" aria-label="Ampliar ${esc(p.alt || p.label)}">${frame(p, { label: p.label, ar: p.ar })}</button>`)
      .join("");
    filters.innerHTML =
      `<button class="chip" type="button" data-f="all" aria-pressed="true">Todos</button>` +
      S.categorias.map((c) => `<button class="chip" type="button" data-f="${c.id}" aria-pressed="false">${esc(c.nome)}</button>`).join("");
    filters.addEventListener("click", (e) => {
      const b = e.target.closest(".chip");
      if (!b) return;
      $$(".chip", filters).forEach((x) => x.setAttribute("aria-pressed", x === b));
      $$(".item", homeGal).forEach((it) => (it.hidden = b.dataset.f !== "all" && it.dataset.cat !== b.dataset.f));
      const link = $("#filter-link");
      if (link) {
        const c = S.categorias.find((x) => x.id === b.dataset.f);
        link.hidden = !c;
        if (c) { link.href = `${c.id}.html`; link.textContent = `Ver tudo de ${c.nome}`; }
      }
    });
    bindLightbox(homeGal);
  }

  // ----- Página de categoria -----
  const id = document.body.dataset.categoria;
  if (id) {
    const c = S.categorias.find((x) => x.id === id);
    $("#cat-kicker").textContent = c.kicker;
    $("#cat-title").textContent = c.nome;
    $("#cat-resumo").textContent = c.resumo;
    $("#cat-texto").textContent = c.texto;
    $("#cat-cta").href = `orcamento.html?tipo=${c.id}`;
    $("#cat-nav").innerHTML = S.categorias
      .map((x) => `<a href="${x.id}.html"${x.id === id ? ' aria-current="page"' : ""}>${esc(x.nome)}</a>`)
      .join("");
    const gal = $("#cat-gallery");
    gal.innerHTML = photosOf(c)
      .map((p) => `<button class="item reveal" type="button" aria-label="Ampliar ${esc(p.alt || p.label)}">${frame(p, { label: p.label, ar: p.ar })}</button>`)
      .join("");
    bindLightbox(gal);
  }

  // ----- Lightbox (só abre quando há foto real) -----
  function bindLightbox(root) {
    root.addEventListener("click", (e) => {
      const btn = e.target.closest(".item");
      if (!btn || !$("img", btn)) return;
      const imgs = $$(".item:not([hidden]) img", root);
      openLightbox(imgs, imgs.indexOf($("img", btn)), btn);
    });
  }
  function openLightbox(imgs, i, returnTo) {
    let lb = $(".lightbox");
    if (!lb) {
      lb = document.createElement("div");
      lb.className = "lightbox";
      lb.setAttribute("role", "dialog");
      lb.setAttribute("aria-modal", "true");
      lb.setAttribute("aria-label", "Foto ampliada");
      lb.innerHTML = `<img alt=""><button class="lb-close" type="button">Fechar</button><button class="lb-prev" type="button" aria-label="Anterior">←</button><button class="lb-next" type="button" aria-label="Próxima">→</button>`;
      document.body.append(lb);
    }
    const img = $("img", lb);
    const show = () => { img.src = imgs[i].dataset.full || imgs[i].src; img.alt = imgs[i].alt; };
    const close = () => { lb.hidden = true; document.removeEventListener("keydown", key); returnTo?.focus(); };
    const step = (d) => { i = (i + d + imgs.length) % imgs.length; show(); };
    const key = (e) => { if (e.key === "Escape") close(); if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); };
    $(".lb-close", lb).onclick = close;
    $(".lb-prev", lb).onclick = () => step(-1);
    $(".lb-next", lb).onclick = () => step(1);
    lb.onclick = (e) => { if (e.target === lb) close(); };
    document.addEventListener("keydown", key);
    show();
    lb.hidden = false;
    $(".lb-close", lb).focus();
  }

  // ----- Revelação ao rolar -----
  const io = "IntersectionObserver" in window
    ? new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add("is-in"), io.unobserve(e.target))), { rootMargin: "0px 0px -8% 0px" })
    : null;
  $$(".reveal").forEach((el) => (io ? io.observe(el) : el.classList.add("is-in")));

  const y = $("#year");
  if (y) y.textContent = new Date().getFullYear();
})();
