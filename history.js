const $ = id => document.getElementById(id);
const ns = 'http://www.w3.org/2000/svg';
function dayKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function duration(seconds) {
  const n = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(n / 3600), m = Math.floor(n % 3600 / 60), s = n % 60;
  return `${h ? `${h} 小时 ` : ''}${m} 分 ${s} 秒`;
}
function svgElement(tag, attrs, content) {
  const el = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  if (content != null) el.textContent = content;
  $('chart').append(el);
  return el;
}
function draw(days) {
  const chart = $('chart');
  chart.replaceChildren();
  const left = 58, right = 778, top = 20, bottom = 235;
  const max = Math.max(1, ...days.map(d => d.seconds / 60));
  const ceiling = Math.ceil(max / 4) * 4;
  const x = i => left + i * (right - left) / Math.max(1, days.length - 1);
  const y = minutes => bottom - minutes / ceiling * (bottom - top);
  for (let i = 0; i <= 4; i++) {
    const value = ceiling * i / 4, pos = y(value);
    svgElement('line', { x1: left, x2: right, y1: pos, y2: pos, stroke: '#e4e9f1' });
    svgElement('text', { x: left - 8, y: pos + 4, 'text-anchor': 'end', fill: '#68758a', 'font-size': 12 }, `${value} 分`);
  }
  svgElement('polyline', { points: days.map((d, i) => `${x(i)},${y(d.seconds / 60)}`).join(' '), fill: 'none', stroke: '#4d78ec', 'stroke-width': 3, 'stroke-linejoin': 'round' });
  days.forEach((d, i) => {
    const dot = svgElement('circle', { cx: x(i), cy: y(d.seconds / 60), r: 4, fill: '#4d78ec' });
    const title = document.createElementNS(ns, 'title');
    title.textContent = `${d.date} · ${duration(d.seconds)}`;
    dot.append(title);
    if (i === 0 || i === days.length - 1 || (i % Math.ceil(days.length / 5) === 0 && i < days.length - 3)) {
      svgElement('text', { x: x(i), y: 260, 'text-anchor': i === 0 ? 'start' : i === days.length - 1 ? 'end' : 'middle', fill: '#68758a', 'font-size': 12 }, d.date.slice(5));
    }
  });
}
function drawSites(history, days) {
  const container = $('sites');
  container.replaceChildren();
  const entries = Object.entries(history.sites || {}).map(([site, data]) => ({
    site, seconds: days.reduce((sum, day) => sum + (data.days[day.date] || 0), 0)
  })).filter(entry => entry.seconds > 0).sort((a, b) => b.seconds - a.seconds);
  if (!entries.length) {
    const empty = document.createElement('p');
    empty.textContent = '所选范围内暂无站点记录。';
    container.append(empty);
    return;
  }
  const max = entries[0].seconds;
  for (const entry of entries) {
    const row = document.createElement('div'); row.className = 'site-row';
    const label = document.createElement('div'); label.className = 'site-label';
    const name = document.createElement('span'); name.textContent = entry.site;
    const time = document.createElement('span'); time.textContent = duration(entry.seconds);
    label.append(name, time);
    const track = document.createElement('div'); track.className = 'site-track';
    const bar = document.createElement('div'); bar.style.width = `${entry.seconds / max * 100}%`;
    track.append(bar); row.append(label, track); container.append(row);
  }
}
async function render() {
  const { history = { total: 0, days: {} } } = await chrome.runtime.sendMessage({ type: 'GET_DASHBOARD' });
  const today = new Date(), count = Number($('range').value);
  const days = Array.from({ length: count }, (_, i) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - count + 1 + i);
    const key = dayKey(date);
    return { date: key, seconds: history.days[key] || 0 };
  });
  $('today').textContent = duration(days[days.length - 1].seconds);
  $('all').textContent = duration(history.total);
  $('period').textContent = `${days[0].date} 至 ${days[days.length - 1].date} · 单位为分钟`;
  draw(days);
  drawSites(history, days);
  $('rows').replaceChildren();
  for (const day of [...days].reverse()) {
    const row = document.createElement('tr');
    for (const value of [day.date, duration(day.seconds)]) {
      const cell = document.createElement('td'); cell.textContent = value; row.append(cell);
    }
    $('rows').append(row);
  }
}
$('range').addEventListener('change', render);
render();
setInterval(render, 5000);
