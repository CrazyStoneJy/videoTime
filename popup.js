const $ = id => document.getElementById(id);
function format(seconds) {
  if (!Number.isFinite(seconds)) return '—';
  const n = Math.max(0, Math.floor(seconds));
  const h = Math.floor(n / 3600), m = Math.floor(n % 3600 / 60), s = n % 60;
  return h ? `${h} 小时 ${m} 分` : m ? `${m} 分 ${s} 秒` : `${s} 秒`;
}
async function render() {
  const { videos = [], history } = await chrome.runtime.sendMessage({ type: 'GET_DASHBOARD' });
  $('count').textContent = videos.length;
  $('watched').textContent = format(history?.total || 0);
  $('list').replaceChildren();
  if (!videos.length) {
    const empty = document.createElement('div'); empty.className = 'empty'; empty.textContent = '还没有检测到视频。打开含有 HTML5 视频的网页后即可开始统计。'; $('list').append(empty); return;
  }
  for (const video of videos) {
    const card = document.createElement('article'); card.className = 'card';
    const title = document.createElement('div'); title.className = 'card-title'; title.textContent = video.title || video.site;
    const meta = document.createElement('div'); meta.className = 'meta';
    const site = document.createElement('span'); site.textContent = video.site;
    const time = document.createElement('span'); time.textContent = `${format(video.currentTime)} / ${format(video.duration)}`;
    meta.append(site, time);
    const track = document.createElement('div'); track.className = 'track'; const fill = document.createElement('i');
    fill.style.width = `${video.duration > 0 ? Math.min(100, video.currentTime / video.duration * 100) : 0}%`; track.append(fill);
    card.append(title, meta, track); $('list').append(card);
  }
}
$('refresh').addEventListener('click', render);
$('history').addEventListener('click', () => chrome.tabs.create({ url: chrome.runtime.getURL('history.html') }));
render();
setInterval(render, 1500);
