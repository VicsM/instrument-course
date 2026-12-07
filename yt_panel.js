/* 雨课堂 · 答案助手 面板（云端脚本，页面上下文执行）
 * 由扩展的加载器拉取并注入；改动本文件后刷新页面即可生效，无需重装扩展。
 * 与 iframe 的协议：接收 {__yt:'state', n, ans, type, stem, opts, explain, point, total, src}
 *                 发送 {__yt:'cmd', cmd:'fill'|'submit'|'state'}
 */
(function () {
  if (window.__YTP_UI__) return;
  window.__YTP_UI__ = true;

  var BUILD = window.__YTP_BUILD || 'cloud';
  var panel, qEl, aEl, mEl, sEl, tEl, eEl, hidden = false, last = '';

  var style = document.createElement('style');
  style.textContent = [
    '#ytp{position:fixed;left:20px;bottom:20px;width:352px;z-index:2147483001;background:#fff;',
    'border:1px solid #d9d3c6;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.18);',
    'font:14px/1.6 "PingFang SC","Microsoft YaHei",sans-serif;color:#2a2a2a}',
    '#ytp .ytp-hd{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;',
    'background:#22324a;color:#fff;border-radius:11px 11px 0 0;font-size:13px;cursor:move;user-select:none}',
    '#ytp .ytp-x{cursor:pointer;font-size:16px;padding:0 4px}',
    '#ytp .ytp-q{padding:8px 12px 0;font-size:12px;color:#6b6b6b}',
    '#ytp .ytp-a{padding:2px 12px 4px;font-size:30px;font-weight:800;color:#1f6f45;letter-spacing:2px}',
    '#ytp .ytp-s{margin:0 12px 8px;padding:8px 10px;background:#faf8f3;border-radius:8px;font-size:13px;',
    'color:#3a3a3a;max-height:34vh;overflow:auto;line-height:1.7}',
    '#ytp .ytp-s .o{display:block;margin-top:4px;color:#555}',
    '#ytp .ytp-s .o em{color:#8a6a3a;font-style:normal;font-weight:600;margin-right:4px}',
    '#ytp .ytp-m{padding:0 12px 8px;font-size:12px;color:#8a8a8a;word-break:break-all}',
    '#ytp .ytp-e{margin:0 12px 8px;padding:8px 0 0;border-top:1px dashed #e6e1d4;font-size:12px;',
    'color:#5b5b5b;max-height:150px;overflow:auto;line-height:1.65}',
    '#ytp .ytp-e b{color:#a06020;font-weight:600}',
    '#ytp .ytp-btns{display:flex;gap:8px;padding:0 12px 10px}',
    '#ytp button{flex:1;padding:8px 0;border:1px solid #22324a;background:#22324a;color:#fff;',
    'border-radius:8px;cursor:pointer;font-size:13px}',
    '#ytp button#ytp-sub{background:#7a4a12;border-color:#7a4a12}',
    '#ytp .ytp-t{padding:0 12px 10px;font-size:12px;color:#a06020;min-height:16px}',
    '#ytp .ytp-v{padding:2px 12px 8px;font-size:11px;color:#b0a89a}'
  ].join('');
  document.documentElement.appendChild(style);

  function esc(t) {
    return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').split('\n').join('<br>');
  }

  function build() {
    panel = document.createElement('div');
    panel.id = 'ytp';
    panel.innerHTML = [
      '<div class="ytp-hd"><b>答案助手 · 雨课堂</b><span class="ytp-x">×</span></div>',
      '<div class="ytp-q" id="ytp-q">等待题目…</div>',
      '<div class="ytp-a" id="ytp-a">—</div>',
      '<div class="ytp-s" id="ytp-s"></div>',
      '<div class="ytp-m" id="ytp-m"></div>',
      '<div class="ytp-e" id="ytp-e"></div>',
      '<div class="ytp-btns"><button id="ytp-fill">填入 1</button><button id="ytp-sub">提交 2</button></div>',
      '<div class="ytp-t" id="ytp-t"></div>',
      '<div class="ytp-v" id="ytp-v">面板 ' + esc(BUILD) + '</div>'
    ].join('');
    document.documentElement.appendChild(panel);
    qEl = panel.querySelector('#ytp-q');
    aEl = panel.querySelector('#ytp-a');
    sEl = panel.querySelector('#ytp-s');
    mEl = panel.querySelector('#ytp-m');
    eEl = panel.querySelector('#ytp-e');
    tEl = panel.querySelector('#ytp-t');

    panel.querySelector('.ytp-x').addEventListener('click', function () {
      panel.style.display = 'none'; hidden = true;
    });
    panel.querySelector('#ytp-fill').addEventListener('click', function () { cmd('fill'); });
    panel.querySelector('#ytp-sub').addEventListener('click', function () { cmd('submit'); });

    var hd = panel.querySelector('.ytp-hd');
    var sx = 0, sy = 0, ox = 0, oy = 0, drag = false;
    hd.addEventListener('pointerdown', function (e) {
      if (e.target.classList.contains('ytp-x')) return;
      var r = panel.getBoundingClientRect();
      drag = true; sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top;
      panel.style.left = r.left + 'px'; panel.style.top = r.top + 'px'; panel.style.bottom = 'auto';
      try { hd.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
    });
    hd.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var w = panel.offsetWidth, h = panel.offsetHeight;
      panel.style.left = Math.max(4, Math.min(innerWidth - w - 4, ox + e.clientX - sx)) + 'px';
      panel.style.top = Math.max(4, Math.min(innerHeight - h - 4, oy + e.clientY - sy)) + 'px';
    });
    function up() {
      if (!drag) return;
      drag = false;
      try {
        localStorage.setItem('ytpPos', JSON.stringify({ left: panel.style.left, top: panel.style.top }));
      } catch (err) {}
    }
    hd.addEventListener('pointerup', up);
    hd.addEventListener('pointercancel', up);
    try {
      var q = JSON.parse(localStorage.getItem('ytpPos') || 'null');
      if (q && q.left && q.top) {
        panel.style.left = q.left; panel.style.top = q.top; panel.style.bottom = 'auto';
      }
    } catch (err) {}
  }

  function toast(msg) {
    if (!tEl) return;
    tEl.textContent = msg;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { tEl.textContent = ''; }, 4000);
  }

  function frameWin() {
    var f = document.querySelector('iframe');
    return f && f.contentWindow;
  }

  function cmd(name) {
    var w = frameWin();
    if (!w) return toast('没找到题目 iframe');
    w.postMessage({ __yt: 'cmd', cmd: name }, '*');
    toast(name === 'fill' ? '已下发填入指令' : '已下发提交指令');
  }

  function onState(d) {
    if (hidden) return;
    if (!panel) build();
    panel.style.display = 'block';
    var tag = d.n + ':' + (d.ans || '');
    qEl.textContent = '第 ' + d.n + ' 题 · ' + (d.type === 'MA' ? '多选' : '单选') + ' · ' + (d.ans || '（缺答案）');
    aEl.textContent = d.ans || '—';
    if (sEl) {
      var opts = Array.isArray(d.opts) ? d.opts : [];
      sEl.innerHTML = '<b>' + esc(d.stem || '（题库未收录题干）') + '</b>' +
        opts.map(function (o) {
          return '<span class="o"><em>' + esc(o.k) + '.</em>' + esc(o.t) + '</span>';
        }).join('');
    }
    mEl.textContent = '题库 ' + (d.total || '?') + ' 题（' + (d.src || '内置') + '）';
    if (eEl) {
      var ex = (d.explain || '').trim();
      var pt = (d.point || '').trim();
      eEl.innerHTML = (ex ? '<b>解析</b>　' + esc(ex) : '<b>解析</b>　（题库未收录）') +
        (pt ? '<br><b>知识点</b>　' + esc(pt) : '');
    }
    if (tag !== last) { last = tag; toast('已定位第 ' + d.n + ' 题'); }
  }

  window.addEventListener('message', function (ev) {
    var d = ev.data;
    if (!d || d.__yt !== 'state') return;
    onState(d);
  });

  document.addEventListener('keydown', function (ev) {
    var t = ev.target;
    if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
    if (t && t.isContentEditable) return;
    if (ev.key === '1') { cmd('fill'); ev.preventDefault(); }
    else if (ev.key === '2') { cmd('submit'); ev.preventDefault(); }
    else if (ev.key === '0') { if (panel) panel.style.display = 'none'; hidden = true; ev.preventDefault(); }
  }, true);

  setInterval(function () {
    var w = frameWin();
    if (w) w.postMessage({ __yt: 'cmd', cmd: 'state' }, '*');
  }, 2000);

  window.YTP = { cmd: cmd, onState: onState };
})();
