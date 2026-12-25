const DATA_URL = "data/supporters.json";
const COLORS = ["#E8B28E","#B9C2A4","#D7C6D9","#D8C6AD","#C4D5D5","#DCA9A0","#AEB8CF","#E6D99D","#C7B7A0","#B9C9AE","#D9B6C2","#C8C5A5"];
const state = {users:[],page:"home",category:"stars",channel:"new",search:"",expanded:false,person:null};
const $ = s => document.querySelector(s);
const view = $("#view");
const fmt = n => new Intl.NumberFormat("ru-RU").format(Number(n||0));
const clean = s => String(s??"").replace(/^@/,"");
const esc = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ICONS = {
  star:'<path d="m12 2.8 2.8 5.7 6.3.9-4.6 4.5 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.5 6.3-.9L12 2.8Z"/>',
  bolt:'<path d="M13.5 2.5 5.8 13h5.3l-.6 8.5L18.2 11h-5.4l.7-8.5Z"/>',
  gift:'<path d="M3 10h18v11H3zM2 6.5h20V10H2zM12 6.5V21M12 6.5H8.7a2.2 2.2 0 1 1 2.2-2.2c0 1.2 1.1 2.2 1.1 2.2Zm0 0h3.3a2.2 2.2 0 1 0-2.2-2.2c0 1.2-1.1 2.2-1.1 2.2Z"/>',
  heart:'<path d="M20.5 8.8c0 4.4-8.5 10.1-8.5 10.1S3.5 13.2 3.5 8.8A4.3 4.3 0 0 1 12 6.7a4.3 4.3 0 0 1 8.5 2.1Z"/>',
  users:'<path d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20M9.5 10.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM16 4a3.5 3.5 0 0 1 0 6.8M17 14.5a4 4 0 0 1 4 4V20"/>',
  search:'<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/>',
  arrow:'<path d="M3 12h17M14 6l6 6-6 6"/>',
  back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
  spark:'<path d="m12 2 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2L12 2Z"/>',
  giftbox:'<path d="M3 10h18v11H3zM2 6.5h20V10H2zM12 6.5V21"/>'
};
function icon(name, cls=""){
  return `<span class="svg-icon ${cls}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]||ICONS.spark}</svg></span>`;
}
function color(name){let h=0;for(const c of clean(name).toLowerCase())h=(h*31+c.charCodeAt(0))>>>0;return COLORS[h%COLORS.length]}
function sum(key){return state.users.reduce((a,u)=>a+Number(u[key]||0),0)}
function money(key,n){return key==="donations"?fmt(n)+" ₽":fmt(n)}
function go(page,opts={}){
  state.page=page;
  if(opts.category)state.category=opts.category;
  if(opts.channel)state.channel=opts.channel;
  if(Object.prototype.hasOwnProperty.call(opts,"person"))state.person=opts.person;
  state.search="";state.expanded=false;render();
  window.scrollTo({top:0,behavior:"smooth"});
}
function img(src,cls=""){return `<img class="${cls}" src="${src}" alt="" loading="lazy" onerror="this.hidden=true">`}
function heading(title,backLabel="Назад"){
  return `<div class="heading"><a class="back" href="#" id="back">${icon("back")}<span>${backLabel}</span></a><h1>${title}</h1><span aria-hidden="true" style="width:72px"></span></div>`;
}
function home(){
  const cards=[
    ["stars","Звёзды Telegram","Звёзды старого<br>и нового канала","telegram-stars.svg","star"],
    ["boosts","Бусты Telegram","Бусты<br>канала","telegram-boosts.svg","bolt"],
    ["gifts","Подарки Telegram","Подарки<br>Telegram","telegram-gifts.svg","gift"],
    ["donations","Пожертвования","Поддержка<br>реальными деньгами","donations.svg","heart"]
  ];
  view.innerHTML=`
    <section class="intro">
      <div class="intro-copy">
        <h1>Добро пожаловать в мой маленький архив <span class="heading-heart">${icon("heart")}</span></h1>
        <p>Спасибо каждому, кто поддерживает меня<br>и делает этот путь теплее.</p>
      </div>
    </section>
    <div class="home-art" aria-hidden="true">${img("assets/illustrations/homepage-card.png","home-note")}</div>
    <div class="categories">${cards.map(c=>`
      <button class="category" type="button" data-cat="${c[0]}">
        <img src="assets/icons/${c[3]}" alt="" onerror="this.replaceWith(document.createRange().createContextualFragment('${icon(c[4])}'))">
        <h2>${c[1]}</h2><p>${c[2]}</p><span class="arrow">${icon("arrow")}</span>
      </button>`).join("")}</div>
    <div class="stats">
      ${img("assets/illustrations/stats-branches.png","branches")}
      <div class="stat"><strong>${icon("users","stat-icon")}${state.users.length}</strong><small>участников</small></div>
      <div class="stat"><strong>${icon("star","stat-icon")}${fmt(sum("stars_old")+sum("stars_new"))}</strong><small>звёзд</small></div>
      <div class="stat"><strong>${icon("bolt","stat-icon")}${fmt(sum("boosts"))}</strong><small>бустов</small></div>
      <div class="stat"><strong>${icon("gift","stat-icon")}${fmt(sum("gifts"))}</strong><small>подарков</small></div>
      <div class="stat"><strong>${icon("heart","stat-icon")}${fmt(sum("donations"))} ₽</strong><small>донатов</small></div>
      ${img("assets/illustrations/stats-branches.png","branches right")}
    </div>`;
  view.querySelectorAll("[data-cat]").forEach(b=>b.onclick=()=>b.dataset.cat==="stars"?go("channel"):go("ranking",{category:b.dataset.cat}));
}
function channel(){
  view.innerHTML=heading("Звёзды Telegram")+`
    <div class="channel-choice">
      <h2>Выберите канал</h2><div class="heart">${icon("heart")}</div>
      ${img("assets/illustrations/channel-bouquet.png","bouquet")}
      <div class="choice-grid">
        <button class="choice" type="button" data-channel="old"><img src="assets/icons/old-channel.svg" alt=""><h3>Старый канал</h3><p>Посмотреть рейтинг</p><span class="arrow">${icon("arrow")}</span></button>
        <button class="choice" type="button" data-channel="new"><img src="assets/icons/new-channel.svg" alt=""><h3>Новый канал</h3><p>Посмотреть рейтинг</p><span class="arrow">${icon("arrow")}</span></button>
      </div>
    </div>`;
  $("#back").onclick=e=>{e.preventDefault();go("home")};
  view.querySelectorAll("[data-channel]").forEach(b=>b.onclick=()=>go("ranking",{category:"stars",channel:b.dataset.channel}));
}
function config(){
  if(state.category==="stars")return{title:"Звёзды Telegram — "+(state.channel==="old"?"Старый канал":"Новый канал"),key:state.channel==="old"?"stars_old":"stars_new",unit:"Звёзды",total:"Всего звёзд"};
  return {
    boosts:{title:"Бусты Telegram",key:"boosts",unit:"Бусты",total:"Всего бустов"},
    gifts:{title:"Подарки Telegram",key:"gifts",unit:"Подарки",total:"Всего подарков"},
    donations:{title:"Пожертвования",key:"donations",unit:"Сумма",total:"Всего донатов"}
  }[state.category];
}
function ranking(){
  const c=config(),q=state.search.toLowerCase();
  const sorted=[...state.users].filter(u=>clean(u.username).toLowerCase().includes(q))
    .sort((a,b)=>(Number(b[c.key]||0)-Number(a[c.key]||0))||clean(a.username).localeCompare(clean(b.username)));
  const shown=state.expanded?sorted:sorted.slice(0,10);
  view.innerHTML=heading(c.title)+`
    <div class="tools">
      <label class="search"><input id="search" type="search" placeholder="Поиск по имени пользователя..." value="${esc(state.search)}"><span class="search-icon">${icon("search")}</span></label>
      <div class="total">${c.total}: <b>${money(c.key,sum(c.key))}</b></div>
    </div>
    <div class="rank-layout">
      <div class="table-scroll">
        <table><thead><tr><th>#</th><th>Пользователь</th><th>${c.unit}</th></tr></thead><tbody>
          ${shown.length?shown.map(u=>`<tr data-user="${esc(clean(u.username))}"><td>${sorted.indexOf(u)+1}</td><td><span class="user"><i class="dot" style="background:${color(u.username)}"></i>@${esc(clean(u.username))}</span></td><td class="value">${money(c.key,u[c.key])}</td></tr>`).join(""):`<tr><td colspan="3" class="empty">Ничего не найдено</td></tr>`}
        </tbody></table>
        ${sorted.length>10&&!state.expanded?'<button class="more" id="more" type="button">Показать ещё</button>':""}
      </div>
      ${img("assets/illustrations/section-note.png","note")}
    </div>`;
  $("#back").onclick=e=>{e.preventDefault();go(state.category==="stars"?"channel":"home")};
  $("#search").oninput=e=>{state.search=e.target.value;const pos=e.target.selectionStart;ranking();$("#search").focus();$("#search").setSelectionRange(pos,pos)};
  view.querySelectorAll("[data-user]").forEach(row=>row.onclick=()=>go("profile",{person:state.users.find(u=>clean(u.username)===row.dataset.user)}));
  $("#more")?.addEventListener("click",()=>{state.expanded=true;ranking()});
}
function profile(){
  const u=state.person;if(!u)return go("home");
  const rows=[
    ["Звёзды Telegram (старый канал)","stars_old","star"],
    ["Звёзды Telegram (новый канал)","stars_new","star"],
    ["Бусты Telegram","boosts","bolt"],
    ["Подарки Telegram","gifts","gift"],
    ["Пожертвования","donations","heart"]
  ].filter(r=>Number(u[r[1]]||0)>0);
  view.innerHTML=heading("Профиль участника")+`
    <article class="profile">
      <div class="profile-head"><span class="profile-dot" style="background:${color(u.username)}"></span><div><h2>@${esc(clean(u.username))}</h2><p>Спасибо, что поддерживаете меня</p></div></div>
      <div class="profile-rows">${rows.length?rows.map(r=>`<div class="profile-row"><span>${r[0]}</span><b>${money(r[1],u[r[1]])}${icon(r[2],"row-icon")}</b></div>`).join(""):'<div class="empty">Пока нет показателей.</div>'}</div>
      ${img("assets/illustrations/profile-thank-you.png","thankyou")}
    </article>`;
  $("#back").onclick=e=>{e.preventDefault();go("ranking")};
}
function info(page){
  const pages={
    about:`<h2>О доске</h2><p>Это маленький архив благодарности всем, кто поддерживает xiingye. Здесь собраны звёзды, бусты, подарки и денежные донаты.</p>`,
    rules:`<h2>Правила</h2><p>Показатели отображаются по итоговым значениям и сортируются от большего к меньшему. Если заметили неточность, свяжитесь со мной в Telegram.</p>`,
    faq:`<h2>Частые вопросы</h2>
      <details class="faq-item"><summary>Почему моего имени нет в списке?</summary><p>Возможно, данные ещё не добавлены или username изменился.</p></details>
      <details class="faq-item"><summary>Как сортируются участники?</summary><p>От большего количества поддержки к меньшему.</p></details>
      <details class="faq-item"><summary>Почему в профиле не все категории?</summary><p>Категории с нулевыми значениями скрываются.</p></details>`
  };
  view.innerHTML=`<div class="text-page">${pages[page]}</div>`;
}
function render(){
  document.querySelectorAll("[data-page]").forEach(a=>a.classList.toggle("active",a.dataset.page===state.page));
  if(state.page==="home")home();
  else if(state.page==="channel")channel();
  else if(state.page==="ranking")ranking();
  else if(state.page==="profile")profile();
  else info(state.page);
}
document.querySelectorAll("[data-page]").forEach(a=>a.onclick=e=>{
  e.preventDefault();go(a.dataset.page);$("#nav").classList.remove("open");$("#menu").setAttribute("aria-expanded","false");
});
$("#topbrand").onclick=e=>{e.preventDefault();go("home");$("#nav").classList.remove("open");$("#menu").setAttribute("aria-expanded","false")};
$("#menu").onclick=()=>{
  const open=$("#nav").classList.toggle("open");
  $("#menu").setAttribute("aria-expanded",String(open));
};
(async()=>{
  const started=performance.now();
  try{
    const r=await fetch(DATA_URL,{cache:"no-store"});
    if(!r.ok)throw Error(r.status);
    const d=await r.json();
    state.users=Array.isArray(d.supporters)?d.supporters:[];
  }catch(e){
    console.error(e);$("#toast").textContent="Не удалось загрузить data/supporters.json";$("#toast").classList.add("show");
  }
  render();
  setTimeout(()=>{$("#loader").classList.add("hide");$("#site").classList.add("ready")},Math.max(0,1450-(performance.now()-started)));
})();