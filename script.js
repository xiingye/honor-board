const DATA_URL = "data/supporters.json";
const MIN_LOADER_MS = 3250;
const COLORS = [
  "#E8B28E", "#B9C2A4", "#D7C6D9", "#D8C6AD", "#C4D5D5", "#DCA9A0",
  "#AEB8CF", "#E6D99D", "#C7B7A0", "#B9C9AE", "#D9B6C2", "#C8C5A5"
];

let loaderFinished = false;

const state = {
  users: [],
  page: "home",
  category: "stars",
  channel: "new",
  search: "",
  expanded: false,
  person: null
};

const $ = selector => document.querySelector(selector);
const view = $("#view");
const fmt = value => new Intl.NumberFormat("ru-RU").format(Number(value || 0));
const clean = value => String(value ?? "").replace(/^@/, "");
const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

/* Все интерфейсные пиктограммы — SVG, без эмодзи и Unicode-символов. */
const ICONS = {
  star: '<path d="m12 2.8 2.8 5.7 6.3.9-4.6 4.5 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.5 6.3-.9L12 2.8Z"/>',
  bolt: '<path d="M13.5 2.5 5.8 13h5.3l-.6 8.5L18.2 11h-5.4l.7-8.5Z"/>',
  gift: '<path d="M3 10h18v11H3zM2 6.5h20V10H2zM12 6.5V21M12 6.5H8.7a2.2 2.2 0 1 1 2.2-2.2c0 1.2 1.1 2.2 1.1 2.2Zm0 0h3.3a2.2 2.2 0 1 0-2.2-2.2c0 1.2-1.1 2.2-1.1 2.2Z"/>',
  heart: '<path d="M20.5 8.8c0 4.4-8.5 10.1-8.5 10.1S3.5 13.2 3.5 8.8A4.3 4.3 0 0 1 12 6.7a4.3 4.3 0 0 1 8.5 2.1Z"/>',
  users: '<path d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20M9.5 10.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM16 4a3.5 3.5 0 0 1 0 6.8M17 14.5a4 4 0 0 1 4 4V20"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/>',
  arrow: '<path d="M3 12h17M14 6l6 6-6 6"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  spark: '<path d="m12 2 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2L12 2Z"/>'
};

function icon(name, className = "") {
  return `<span class="svg-icon ${className}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.spark}</svg></span>`;
}

function color(username) {
  let hash = 0;
  for (const char of clean(username).toLowerCase()) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return COLORS[hash % COLORS.length];
}

function sum(key) {
  return state.users.reduce((total, user) => total + Number(user[key] || 0), 0);
}

function money(key, amount) {
  return key === "donations" ? `${fmt(amount)} ₽` : fmt(amount);
}

function go(page, options = {}) {
  state.page = page;
  if (options.category) state.category = options.category;
  if (options.channel) state.channel = options.channel;
  if (Object.prototype.hasOwnProperty.call(options, "person")) state.person = options.person;
  state.search = "";
  state.expanded = false;
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function img(src, className = "", alt = "") {
  return `<img class="${className}" src="${src}" alt="${alt}" loading="lazy" onerror="this.hidden=true">`;
}

function heading(title, backLabel = "Назад") {
  return `
    <div class="heading">
      <a class="back" href="#" id="back">${icon("back")}<span>${backLabel}</span></a>
      <h1>${title}</h1>
      <span aria-hidden="true"></span>
    </div>`;
}

function home() {
  const cards = [
    ["stars", "Звёзды Telegram", "Звёзды старого<br>и нового канала", "telegram-stars.svg", "star"],
    ["boosts", "Бусты Telegram", "Бусты<br>канала", "telegram-boosts.svg", "bolt"],
    ["gifts", "Подарки Telegram", "Подарки<br>Telegram", "telegram-gifts.svg", "gift"],
    ["donations", "Донаты", "Поддержка<br>реальными деньгами", "donations.svg", "heart"]
  ];

  view.innerHTML = `
    <section class="intro">
      <div class="intro-copy">
        <h1>Добро пожаловать в мой маленький архив&nbsp;<span class="heading-heart">${icon("heart")}</span></h1>
        <p>Спасибо каждому, кто поддерживает меня<br>и делает этот путь теплее.</p>
      </div>
    </section>
    <div class="home-art" aria-hidden="true">
      ${img("assets/illustrations/homepage-card.png", "home-note")}
    </div>
    <div class="categories">
      ${cards.map(card => `
        <button class="category" type="button" data-cat="${card[0]}">
          <img class="category-image" src="assets/icons/${card[3]}" alt="" data-fallback="${card[4]}">
          <h2>${card[1]}</h2>
          <p>${card[2]}</p>
          <span class="arrow">${icon("arrow")}</span>
        </button>`).join("")}
    </div>
    <div class="stats">
      ${img("assets/illustrations/stats-branches.png", "branches branch-left")}
      <div class="stat"><strong>${icon("users", "stat-icon")}<span class="stat-number" data-count="${state.users.length}">0</span></strong><small>участников</small></div>
      <div class="stat"><strong>${icon("star", "stat-icon")}<span class="stat-number" data-count="${sum("stars_old") + sum("stars_new")}">0</span></strong><small>звёзд</small></div>
      <div class="stat"><strong>${icon("bolt", "stat-icon")}<span class="stat-number" data-count="${sum("boosts")}">0</span></strong><small>бустов</small></div>
      <div class="stat"><strong>${icon("gift", "stat-icon")}<span class="stat-number" data-count="${sum("gifts")}">0</span></strong><small>подарков</small></div>
      <div class="stat"><strong>${icon("heart", "stat-icon")}<span class="stat-number" data-count="${sum("donations")}" data-suffix=" ₽">0</span></strong><small>донатов</small></div>
      ${img("assets/illustrations/stats-branches.png", "branches branch-right")}
    </div>`;

  if (loaderFinished) animateStats();

  view.querySelectorAll(".category-image").forEach(image => {
    image.addEventListener("error", () => {
      image.replaceWith(document.createRange().createContextualFragment(icon(image.dataset.fallback)));
    }, { once: true });
  });

  view.querySelectorAll("[data-cat]").forEach(button => {
    button.addEventListener("click", () => {
      if (button.dataset.cat === "stars") go("channel");
      else go("ranking", { category: button.dataset.cat });
    });
  });
}

function animateStats() {
  const counters = view.querySelectorAll(".stat-number[data-count]");
  if (!counters.length) return;

  const duration = 1450;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  counters.forEach(counter => {
    const target = Number(counter.dataset.count || 0);
    const suffix = counter.dataset.suffix || "";
    if (reducedMotion || target === 0) {
      counter.textContent = fmt(target) + suffix;
      return;
    }

    const startedAt = performance.now();
    const tick = now => {
      if (!counter.isConnected) return;
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(target * eased);
      counter.textContent = fmt(progress === 1 ? target : current) + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

function channel() {
  view.innerHTML = heading("Звёзды Telegram") + `
    <div class="channel-choice">
      <h2>Выберите канал</h2>
      <div class="heart">${icon("heart")}</div>
      ${img("assets/illustrations/channel-bouquet.png", "bouquet")}
      <div class="choice-grid">
        <button class="choice" type="button" data-channel="old">
          <img src="assets/icons/old-channel.svg" alt="">
          <h3>Старый канал</h3>
          <p>Посмотреть рейтинг</p>
          <span class="arrow">${icon("arrow")}</span>
        </button>
        <button class="choice" type="button" data-channel="new">
          <img src="assets/icons/new-channel.svg" alt="">
          <h3>Новый канал</h3>
          <p>Посмотреть рейтинг</p>
          <span class="arrow">${icon("arrow")}</span>
        </button>
      </div>
    </div>`;

  $("#back").addEventListener("click", event => {
    event.preventDefault();
    go("home");
  });
  view.querySelectorAll("[data-channel]").forEach(button => {
    button.addEventListener("click", () => go("ranking", {
      category: "stars",
      channel: button.dataset.channel
    }));
  });
}

function config() {
  if (state.category === "stars") {
    return {
      title: `Звёзды Telegram — ${state.channel === "old" ? "Старый канал" : "Новый канал"}`,
      key: state.channel === "old" ? "stars_old" : "stars_new",
      unit: "Звёзды",
      total: "Всего звёзд"
    };
  }

  return {
    boosts: { title: "Бусты Telegram", key: "boosts", unit: "Бусты", total: "Всего бустов" },
    gifts: { title: "Подарки Telegram", key: "gifts", unit: "Подарки", total: "Всего подарков" },
    donations: { title: "Донаты", key: "donations", unit: "Сумма", total: "Всего донатов" }
  }[state.category];
}

function ranking() {
  const current = config();
  const query = state.search.toLowerCase();
  const sorted = [...state.users]
    .filter(user => clean(user.username).toLowerCase().includes(query))
    .sort((a, b) =>
      (Number(b[current.key] || 0) - Number(a[current.key] || 0)) ||
      clean(a.username).localeCompare(clean(b.username))
    );
  const shown = state.expanded ? sorted : sorted.slice(0, 10);

  view.innerHTML = heading(current.title) + `
    <div class="tools">
      <label class="search">
        <input id="search" type="search" placeholder="Поиск по имени пользователя..." value="${esc(state.search)}" aria-label="Поиск по имени пользователя">
        <span class="search-icon">${icon("search")}</span>
      </label>
      <div class="total">${current.total}: <b>${money(current.key, sum(current.key))}</b></div>
    </div>
    <div class="rank-layout">
      <div class="table-scroll">
        <table>
          <thead><tr><th>#</th><th>Пользователь</th><th>${current.unit}</th></tr></thead>
          <tbody>
            ${shown.length ? shown.map(user => `
              <tr data-user="${esc(clean(user.username))}">
                <td>${sorted.indexOf(user) + 1}</td>
                <td><span class="user"><i class="dot" style="background:${color(user.username)}"></i>@${esc(clean(user.username))}</span></td>
                <td class="value">${money(current.key, user[current.key])}</td>
              </tr>`).join("") : '<tr><td colspan="3" class="empty">Ничего не найдено</td></tr>'}
          </tbody>
        </table>
        ${sorted.length > 10 && !state.expanded ? '<button class="more" id="more" type="button">Показать ещё</button>' : ""}
      </div>
      ${img("assets/illustrations/section-note.png", "note", "Записка с благодарностью")}
    </div>`;

  $("#back").addEventListener("click", event => {
    event.preventDefault();
    go(state.category === "stars" ? "channel" : "home");
  });

  const search = $("#search");
  search.addEventListener("input", event => {
    const cursor = event.target.selectionStart;
    state.search = event.target.value;
    ranking();
    const nextSearch = $("#search");
    nextSearch.focus();
    nextSearch.setSelectionRange(cursor, cursor);
  });

  view.querySelectorAll("[data-user]").forEach(row => {
    row.addEventListener("click", () => {
      const person = state.users.find(user => clean(user.username) === row.dataset.user);
      go("profile", { person });
    });
  });

  $("#more")?.addEventListener("click", () => {
    state.expanded = true;
    ranking();
  });
}

function profile() {
  const user = state.person;
  if (!user) {
    go("home");
    return;
  }

  const rows = [
    ["Звёзды Telegram (старый канал)", "stars_old", "star"],
    ["Звёзды Telegram (новый канал)", "stars_new", "star"],
    ["Бусты Telegram", "boosts", "bolt"],
    ["Подарки Telegram", "gifts", "gift"],
    ["Донаты", "donations", "heart"]
  ].filter(row => Number(user[row[1]] || 0) > 0);

  view.innerHTML = heading("Профиль участника") + `
    <article class="profile">
      <div class="profile-head">
        <span class="profile-dot" style="background:${color(user.username)}"></span>
        <div>
          <h2>@${esc(clean(user.username))}</h2>
          <p>Спасибо, что поддерживаете меня</p>
        </div>
      </div>
      <div class="profile-rows">
        ${rows.length ? rows.map(row => `
          <div class="profile-row">
            <span>${row[0]}</span>
            <b>${money(row[1], user[row[1]])}${icon(row[2], "row-icon")}</b>
          </div>`).join("") : '<div class="empty">Пока нет показателей.</div>'}
      </div>
    </article>`;

  $("#back").addEventListener("click", event => {
    event.preventDefault();
    go("ranking");
  });
}

function info(page) {
  const pages = {
    about: '<h2>О доске</h2><p>Это маленький архив благодарности всем, кто поддерживает xiingye. Здесь собраны звёзды, бусты, подарки и донаты.</p>',
    rules: '<h2>Правила</h2><p>Показатели отображаются по итоговым значениям и сортируются от большего к меньшему. Если заметили неточность, свяжитесь со мной в Telegram.</p>',
    faq: `
      <h2>Частые вопросы</h2>
      <details class="faq-item"><summary>Почему моего имени нет в списке?</summary><p>Возможно, данные ещё не добавлены или имя пользователя изменилось.</p></details>
      <details class="faq-item"><summary>Как сортируются участники?</summary><p>От большего количества поддержки к меньшему.</p></details>
      <details class="faq-item"><summary>Почему в профиле не все категории?</summary><p>Категории с нулевыми значениями скрываются.</p></details>`
  };
  view.innerHTML = `<div class="text-page">${pages[page] || pages.about}</div>`;
}

function render() {
  document.querySelectorAll("[data-page]").forEach(link => {
    link.classList.toggle("active", link.dataset.page === state.page);
  });

  if (state.page === "home") home();
  else if (state.page === "channel") channel();
  else if (state.page === "ranking") ranking();
  else if (state.page === "profile") profile();
  else info(state.page);

  // Повторно запускаем мягкое появление содержимого при каждом переходе.
  view.classList.remove("is-entering");
  void view.offsetWidth;
  view.classList.add("is-entering");
}

function closeMobileMenu() {
  $("#nav").classList.remove("open");
  $("#menu").setAttribute("aria-expanded", "false");
}

document.querySelectorAll("[data-page]").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    go(link.dataset.page);
    closeMobileMenu();
  });
});

$("#topbrand").addEventListener("click", event => {
  event.preventDefault();
  go("home");
  closeMobileMenu();
});

$("#menu").addEventListener("click", () => {
  const opened = $("#nav").classList.toggle("open");
  $("#menu").setAttribute("aria-expanded", String(opened));
});

(async function initialize() {
  const started = performance.now();

  try {
    const response = await fetch(DATA_URL, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    state.users = Array.isArray(data.supporters) ? data.supporters : [];
  } catch (error) {
    console.error("Не удалось загрузить данные участников:", error);
    const toast = $("#toast");
    toast.textContent = "Не удалось загрузить data/supporters.json";
    toast.classList.add("show");
  }

  render();
  const remaining = Math.max(0, MIN_LOADER_MS - (performance.now() - started));
  window.setTimeout(() => {
    $("#loader").classList.add("hide");
    $("#site").classList.add("ready");
    loaderFinished = true;
    if (state.page === "home") animateStats();
  }, remaining);
})();
