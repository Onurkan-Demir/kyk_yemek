"use strict";

const dataset = KYK_MENU_DATA;
const dayKeys = Object.keys(dataset.days);
const mealInfo = {
  breakfast: { title: "Kahvaltı", icon: "sun", energy: "Menü enerjisi" },
  dinner: { title: "Akşam yemeği", icon: "moon", energy: "Ortalama enerji" },
  takeaway: { title: "Al Götür", icon: "bag" }
};
const labels = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const date = (key) => new Date(key + "T12:00:00Z");
const dayMonth = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", timeZone: "UTC" });
const fullDate = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", weekday: "long", year: "numeric", timeZone: "UTC" });
const weekday = new Intl.DateTimeFormat("tr-TR", { weekday: "long", timeZone: "UTC" });
const istanbul = new Intl.DateTimeFormat("en-CA", {
  year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Europe/Istanbul"
});
const byId = (id) => document.getElementById(id);
const mondayIndex = (key) => (date(key).getUTCDay() + 6) % 7;
const firstOffset = mondayIndex(dayKeys[0]);
const lastWeek = Math.floor((firstOffset + dayKeys.length - 1) / 7);
const weekForDay = (key) => Math.floor((firstOffset + dayKeys.indexOf(key)) / 7);
const tabs = [...document.querySelectorAll("[role=tab]")];
const calendar = byId("calendar");
let today = todayKey();
let selected = dataset.days[today] ? today : dayKeys[0];
let currentWeek = weekForDay(selected);
let meal = "breakfast";

function todayKey() {
  const parts = Object.fromEntries(istanbul.formatToParts(new Date()).map(({type, value}) => [type, value]));
  return [parts.year, parts.month, parts.day].join("-");
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function icon(name, className) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS(svg.namespaceURI, "use");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.7");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  if (className) svg.setAttribute("class", className);
  use.setAttribute("href", "#i-" + name);
  svg.append(use);
  return svg;
}

function dayButton(key, label) {
  const button = element("button", "day-cell");
  button.type = "button";
  if (label) button.append(element("span", "day-label", label));
  if (!key) {
    button.disabled = true;
    button.setAttribute("aria-hidden", "true");
    return button;
  }
  button.append(element("span", "day-number", String(date(key).getUTCDate())));
  button.dataset.day = key;
  button.setAttribute("aria-label", fullDate.format(date(key)));
  button.setAttribute("aria-pressed", String(selected === key));
  if (key === today) button.setAttribute("aria-current", "date");
  return button;
}

function renderDate() {
  const currentDate = date(selected);
  byId("active-date").textContent = dayMonth.format(currentDate);
  const status = byId("day-status");
  status.replaceChildren(icon("calendar"), selected === today ? "Bugünün menüsü" : "Günlük menü");
  byId("active-weekday").textContent = weekday.format(currentDate);
  byId("outside-note").hidden = Boolean(dataset.days[today]);
  byId("today").hidden = !dataset.days[today];
}

function renderWeek() {
  byId("previous-week").disabled = currentWeek === 0;
  byId("next-week").disabled = currentWeek === lastWeek;
  const start = currentWeek * 7 - firstOffset;
  byId("week-days").replaceChildren(...labels.map((label, offset) => dayButton(dayKeys[start + offset], label)));
}

function renderCalendar() {
  const headings = labels.map((label) => element("span", "day-label", label));
  const blanks = Array.from({length: firstOffset}, () => element("span"));
  const buttons = dayKeys.map((key) => dayButton(key));
  byId("calendar-grid").replaceChildren(...headings, ...blanks, ...buttons);
}

function foodList(items) {
  const list = element("ul", "food-list");
  for (const item of items) {
    const row = element("li", "food-row");
    const main = element("div", "food-main");
    main.append(element("span", "food-name", item.name));
    if (item.note) main.append(element("span", "food-note", item.note));
    row.append(main);
    if (item.portion) row.append(element("span", "portion", item.portion));
    list.append(row);
  }
  return list;
}

function breakfastNotes() {
  const details = element("details", "menu-notes");
  const summary = element("summary", "", "Kahvaltı notları");
  summary.append(icon("down", "detail-chevron"));
  const notes = element("ul");
  notes.append(...dataset.breakfastNotes.map((note) => element("li", "", note)));
  details.append(summary, notes);
  return details;
}

function takeawayDetails(data) {
  const body = element("div", "takeaway-body");
  const options = element("ul", "option-list");
  for (const number of data.options) {
    const item = element("li");
    item.append(icon("bag"), "Menü " + number);
    options.append(item);
  }
  const fruit = element("div", "fruit");
  const description = element("div");
  description.append(element("small", "", "Günün meyvesi"), element("strong", "", data.fruit));
  fruit.append(icon("apple"), description);
  if (data.portion) fruit.append(element("span", "portion", data.portion));
  const note = element("p", "takeaway-note", "Al Götür listesinde paket içerikleri belirtilmemiş.");
  body.append(element("h4", "", "Menü seçenekleri"), options, fruit, note);
  return body;
}

function renderMeal() {
  for (const tab of tabs) {
    const active = tab.id === "tab-" + meal;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    byId(tab.getAttribute("aria-controls")).hidden = !active;
  }
  const info = mealInfo[meal];
  const data = dataset.days[selected][meal];
  const panel = byId("panel-" + meal);
  const header = element("div", "meal-heading");
  const title = element("h3");
  const mark = element("span", "meal-mark");
  mark.append(icon(info.icon));
  title.append(mark, info.title);
  header.append(title);
  if (data.energy) {
    const energy = element("div", "energy");
    energy.append(element("span", "", info.energy), element("strong", "", data.energy));
    header.append(energy);
  }
  panel.replaceChildren(header, meal === "takeaway" ? takeawayDetails(data) : foodList(data.items));
  if (meal === "breakfast") panel.append(breakfastNotes());
}

function selectDay(key) {
  selected = key;
  currentWeek = weekForDay(key);
  renderDate();
  renderWeek();
  renderMeal();
}

function changeWeek(direction) {
  const week = currentWeek + direction;
  if (week < 0 || week > lastWeek) return;
  const index = Math.min(dayKeys.length - 1, Math.max(0, week * 7 - firstOffset + mondayIndex(selected)));
  selectDay(dayKeys[index]);
  const focused = direction < 0 ? byId("previous-week") : byId("next-week");
  if (focused.disabled) byId("week-days").querySelector('[aria-pressed="true"]').focus();
}

byId("previous-week").addEventListener("click", () => changeWeek(-1));
byId("next-week").addEventListener("click", () => changeWeek(1));
byId("week-days").addEventListener("click", (event) => {
  const button = event.target.closest("[data-day]");
  if (!button) return;
  selectDay(button.dataset.day);
  byId("week-days").querySelector('[aria-pressed="true"]').focus();
});
byId("today").addEventListener("click", () => selectDay(today));
byId("open-calendar").addEventListener("click", () => {
  renderCalendar();
  calendar.showModal();
  calendar.querySelector('[aria-pressed="true"]').focus();
});
byId("calendar-grid").addEventListener("click", (event) => {
  const button = event.target.closest("[data-day]");
  if (!button) return;
  selectDay(button.dataset.day);
  calendar.close();
});
for (const tab of tabs) {
  tab.addEventListener("click", () => {
    meal = tab.id.slice(4);
    renderMeal();
  });
  tab.addEventListener("keydown", (event) => {
    const index = tabs.indexOf(tab);
    const destination = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1
    }[event.key];
    if (destination === undefined) return;
    event.preventDefault();
    tabs[destination].click();
    tabs[destination].focus();
  });
}
function updateToday() {
  const newToday = todayKey();
  if (newToday === today) return;
  const followedToday = selected === today;
  today = newToday;
  selectDay(followedToday && dataset.days[today] ? today : selected);
  if (calendar.open) renderCalendar();
}

const download = byId("download-project");
if (download && location.protocol === "file:") download.hidden = true;
selectDay(selected);
window.setInterval(updateToday, 30_000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) updateToday();
});
