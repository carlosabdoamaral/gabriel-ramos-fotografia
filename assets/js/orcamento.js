/* Orçamento em etapas: uma pergunta por vez, resumo crescendo ao lado,
 * mensagem pronta para o WhatsApp no final. Nada é enviado nem armazenado. */
(function () {
  const S = window.SITE;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  const SUB = {
    aniversarios: { title: "Aniversário <em>de quem</em>?", opts: ["Infantil", "15 anos", "Adulto"] },
    batizados: { title: "Qual <em>cerimônia</em>?", opts: ["Batizado", "Primeira comunhão", "Casamento civil", "Outra"] },
    ensaios: { title: "Que tipo de <em>ensaio</em>?", opts: ["Família", "Gestante", "Casal", "Individual"] },
    corporativo: { title: "O que você <em>precisa</em>?", opts: ["Retratos profissionais", "Fotos da equipe", "Evento da empresa", "Fotos do espaço"] },
    eventos: { title: "Que tipo de <em>evento</em>?", opts: ["Social", "Esportivo", "Palestra ou congresso", "Outro"] },
  };
  const opt = (t, d = "") => ({ v: t, t, d });

  const STEPS = [
    {
      key: "tipo", label: "Evento", type: "choice",
      title: "O que vamos <em>fotografar</em>?",
      opts: () => S.categorias.map((c) => ({ v: c.id, t: c.nome, d: c.kicker })),
      show: (a) => S.categorias.find((c) => c.id === a.tipo)?.nome,
    },
    {
      key: "sub", label: "Detalhe", type: "choice",
      title: (a) => SUB[a.tipo].title,
      opts: (a) => SUB[a.tipo].opts.map((t) => opt(t)),
    },
    {
      key: "data", label: "Data", type: "date",
      title: "Para <em>quando</em>?",
      hint: "Uma data aproximada já ajuda a verificar a agenda.",
      show: (a) => (a.data === "indefinida" ? "A definir" : a.data.split("-").reverse().join("/")),
    },
    {
      key: "regiao", label: "Local", type: "choice", other: "Outra cidade",
      title: "<em>Onde</em> vai ser?",
      opts: () => ["Florianópolis", "São José", "Palhoça", "Biguaçu", "Outra cidade"].map((t) => opt(t)),
    },
    {
      key: "cobertura", label: "Cobertura", type: "choice",
      title: "Que tipo de <em>cobertura</em>?",
      opts: () => [
        opt("Somente fotos", "Galeria online com as fotos editadas"),
        opt("Fotos + vídeo curto", "Um vídeo vertical de destaques, para redes"),
        opt("Fotos + álbum impresso", "Galeria online e álbum físico"),
        opt("Ainda não sei", "Prefiro conversar sobre as opções"),
      ],
    },
    {
      key: "duracao", label: "Duração", type: "choice",
      title: "Quanto tempo de <em>cobertura</em>?",
      hint: "Pense no tempo que você quer o fotógrafo presente.",
      opts: () => ["Até 1 hora", "2 horas", "3 horas", "4 horas ou mais", "Ainda não sei"].map((t) => opt(t)),
    },
    {
      key: "convidados", label: "Convidados", type: "choice",
      title: "Quantas <em>pessoas</em>, mais ou menos?",
      when: (a) => a.tipo !== "ensaios" && !(a.tipo === "corporativo" && a.sub !== "Evento da empresa"),
      opts: () => ["Até 30", "30 a 80", "80 a 150", "Mais de 150"].map((t) => opt(t)),
    },
    {
      key: "nome", label: "Nome", type: "text",
      title: "Por fim, como você se <em>chama</em>?",
      placeholder: "Seu nome",
    },
    {
      key: "obs", label: "Observações", type: "textarea", optional: true,
      title: "Algo que eu deva <em>saber</em>?",
      hint: "Opcional. Local exato, horário, momentos que não podem faltar…",
    },
    { key: "review", type: "review", title: "Tudo <em>certo</em>?" },
  ];

  // ----- Estado -----
  const answers = {};
  const preset = new URLSearchParams(location.search).get("tipo");
  const visited = new Set();
  if (S.categorias.some((c) => c.id === preset)) { answers.tipo = preset; visited.add("tipo"); }

  const flow = () => STEPS.filter((s) => !s.when || s.when(answers));
  let idx = flow().findIndex((s) => !visited.has(s.key));

  const form = $("#q-form");
  const stepEl = $("#q-step");
  const nextBtn = $("#q-next");
  const backBtn = $("#q-back");

  const resolve = (v) => (typeof v === "function" ? v(answers) : v);
  const display = (s) => (s.show ? s.show(answers) : answers[s.key]);

  // ----- Render -----
  function render() {
    const steps = flow();
    const s = steps[idx];
    const total = steps.length - 1; // sem contar a revisão
    $("#q-count").textContent = s.type === "review" ? "Revisão" : `Etapa ${idx + 1} de ${total}`;
    $("#q-bar").style.width = `${(idx / total) * 100}%`;
    backBtn.hidden = idx === 0;

    let body = "";
    const val = answers[s.key] ?? "";
    if (s.type === "choice") {
      const opts = resolve(s.opts);
      const custom = s.other && val && !opts.some((o) => o.v === val);
      body =
        `<fieldset class="opts"><legend class="sr-only">${strip(resolve(s.title))}</legend>` +
        opts
          .map((o, i) => {
            const checked = val === o.v || (custom && o.v === s.other);
            return `<div class="opt"><input type="radio" name="v" id="o${i}" value="${esc(o.v)}"${checked ? " checked" : ""}><label for="o${i}"><b>${esc(o.t)}</b>${o.d ? `<small>${esc(o.d)}</small>` : ""}</label></div>`;
          })
          .join("") +
        `</fieldset>` +
        (s.other ? `<label class="field extra" id="extra"${custom ? "" : " hidden"}><span class="sr-only">Qual cidade?</span><input type="text" name="other" placeholder="Qual cidade?" value="${custom ? esc(val) : ""}" autocomplete="address-level2"></label>` : "");
    } else if (s.type === "date") {
      const today = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10); // data local
      const undef = val === "indefinida";
      body = `<label class="field"><span class="sr-only">Data do evento</span><input type="date" name="v" min="${today}" value="${undef ? "" : esc(val)}"${undef ? " disabled" : ""}></label>
        <label class="check"><input type="checkbox" name="undef"${undef ? " checked" : ""}> Ainda não tenho data definida</label>`;
    } else if (s.type === "text") {
      body = `<label class="field"><span class="sr-only">${esc(s.placeholder)}</span><input type="text" name="v" placeholder="${esc(s.placeholder)}" value="${esc(val)}" autocomplete="given-name" maxlength="80"></label>`;
    } else if (s.type === "textarea") {
      body = `<label class="field"><span class="sr-only">Observações</span><textarea name="v" maxlength="600" placeholder="Escreva aqui">${esc(val)}</textarea></label>`;
    } else if (s.type === "review") {
      body = `<pre class="review">${esc(message())}</pre>`;
    }

    const hint = s.type === "review"
      ? "Ao continuar, o WhatsApp abre com a mensagem abaixo. Você pode editar antes de enviar."
      : resolve(s.hint);
    stepEl.innerHTML = `<div class="q__step"><h1 class="q__title" tabindex="-1">${resolve(s.title)}</h1>${hint ? `<p class="q__hint">${hint}</p>` : ""}${body}<p class="q__error" id="q-err" role="alert"></p></div>`;

    if (s.type === "review") {
      nextBtn.innerHTML = `${WA_ICON} Enviar pelo WhatsApp`;
      nextBtn.classList.add("wa");
    } else {
      nextBtn.innerHTML = `${s.optional && !val ? "Pular" : "Continuar"} <span class="arrow" aria-hidden="true">→</span>`;
      nextBtn.classList.remove("wa");
    }

    wire(s);
    renderSummary();
    // Campos de digitar recebem o foco direto; nas escolhas, o foco vai para a pergunta.
    const typed = ["text", "textarea", "date"].includes(s.type) && $('[name="v"]:not(:disabled)', stepEl);
    (typed || $(".q__title", stepEl)).focus({ preventScroll: true });
  }

  function wire(s) {
    const root = $(".q__step", stepEl);
    if (s.type === "choice") {
      const extra = $("#extra");
      root.addEventListener("change", (e) => {
        if (e.target.name !== "v") return;
        if (extra) {
          const isOther = e.target.value === s.other;
          extra.hidden = !isOther;
          if (isOther) $("input", extra).focus();
        }
      });
      // Clique de mouse/toque avança sozinho; teclado (setas) não, para não pular etapas sem querer.
      root.addEventListener("click", (e) => {
        // O clique no label gera um segundo clique sintético no input: só o do label conta.
        if (e.target.tagName === "INPUT" || e.detail === 0 || root.dataset.pending) return;
        const input = e.target.closest(".opt")?.querySelector("input");
        if (!input || input.value === s.other) return;
        root.dataset.pending = "1";
        setTimeout(() => form.requestSubmit(), 220);
      });
    }
    if (s.type === "date") {
      const d = $('input[name="v"]', stepEl);
      $('input[name="undef"]', stepEl).addEventListener("change", (e) => {
        d.disabled = e.target.checked;
        if (!e.target.checked) d.focus();
      });
    }
    if (s.type === "textarea") {
      $("textarea", stepEl).addEventListener("input", (e) => {
        nextBtn.firstChild.textContent = e.target.value.trim() ? "Continuar " : "Pular ";
      });
    }
  }

  function renderSummary() {
    const steps = flow();
    $("#q-summary").innerHTML = steps
      .map((s, i) => ({ s, i }))
      .filter(({ s }) => s.label && answers[s.key])
      .map(({ s, i }) => `<li><button type="button" data-i="${i}" aria-label="Alterar ${esc(s.label)}"><small>${esc(s.label)}</small><span>${esc(display(s))}</span></button></li>`)
      .join("");
  }

  // ----- Navegação -----
  function read(s) {
    const err = (m) => (($("#q-err").textContent = m), false);
    if (s.type === "choice") {
      const sel = $('input[name="v"]:checked', stepEl);
      if (!sel) return err("Escolha uma opção para continuar.");
      let v = sel.value;
      if (s.other && v === s.other) {
        v = $('input[name="other"]', stepEl).value.trim();
        if (!v) return err("Informe a cidade.");
      }
      const changedTipo = s.key === "tipo" && answers.tipo !== v;
      answers[s.key] = v;
      if (changedTipo) { delete answers.sub; visited.delete("sub"); } // opções dependem do tipo
      return true;
    }
    if (s.type === "date") {
      if ($('input[name="undef"]', stepEl).checked) return (answers.data = "indefinida"), true;
      const v = $('input[name="v"]', stepEl).value;
      if (!v) return err("Escolha uma data ou marque que ainda não está definida.");
      return (answers.data = v), true;
    }
    if (s.type === "text" || s.type === "textarea") {
      const v = $('[name="v"]', stepEl).value.trim();
      if (!v && !s.optional) return err("Preencha para continuar.");
      if (v) answers[s.key] = v; else delete answers[s.key];
      return true;
    }
    return true;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const s = flow()[idx];
    if (s.type === "review") {
      window.open(waLink(), "_blank", "noopener");
      return;
    }
    if (!read(s)) return;
    visited.add(s.key);
    // Remove respostas de etapas que deixaram de existir no fluxo (ex.: trocou para ensaio).
    const keys = new Set(flow().map((x) => x.key));
    Object.keys(answers).forEach((k) => keys.has(k) || delete answers[k]);
    [...visited].forEach((k) => keys.has(k) || visited.delete(k));
    const steps = flow();
    const pos = steps.findIndex((x) => x.key === s.key);
    // Segue para a próxima etapa ainda não vista; se todas já foram vistas (edição pelo resumo), vai à revisão.
    const next = steps.findIndex((x, i) => i > pos && !visited.has(x.key));
    idx = next === -1 ? steps.length - 1 : next;
    render();
  });

  backBtn.addEventListener("click", () => {
    if (idx > 0) { idx--; render(); }
  });

  $("#q-summary").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-i]");
    if (b) { idx = +b.dataset.i; render(); }
  });

  // ----- Mensagem -----
  function message() {
    const steps = flow();
    const get = (k) => {
      const s = steps.find((x) => x.key === k);
      return s && answers[k] ? display(s) : null;
    };
    const evento = [get("tipo"), get("sub")].filter(Boolean).join(" · ");
    const lines = [
      `Olá, Gabriel! Vim pelo seu site e gostaria de um orçamento.`,
      ``,
      `*Evento:* ${evento}`,
      `*Data:* ${get("data")}`,
      `*Local:* ${get("regiao")}`,
      `*Cobertura:* ${get("cobertura")}`,
      `*Duração:* ${get("duracao")}`,
    ];
    if (get("convidados")) lines.push(`*Convidados:* ${get("convidados")}`);
    if (get("obs")) lines.push(``, `*Observações:* ${get("obs")}`);
    lines.push(``, `Meu nome é ${get("nome")}.`);
    return lines.join("\n");
  }
  const waLink = () => `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(message())}`;
  window.__orcamento = { answers, message, waLink }; // ajuda em testes

  const strip = (h) => h.replace(/<[^>]+>/g, "");
  const WA_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg>`;

  render();
})();
