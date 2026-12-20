// 中身は非公開リポジトリに置き、入力された GitHub トークンで読み込む。
// トークンは api.github.com 以外には送らない。
(() => {
  const DATA_REPO = 'Digibono/coderdojo-saga-account-data';
  const STORE_KEY = 'coderdojo-saga-account-token';
  const $ = (id) => document.getElementById(id);

  const getToken = () => sessionStorage.getItem(STORE_KEY) || localStorage.getItem(STORE_KEY);
  const clearToken = () => { sessionStorage.removeItem(STORE_KEY); localStorage.removeItem(STORE_KEY); };

  async function fetchFile(path, token, asBlob) {
    const res = await fetch(`https://api.github.com/repos/${DATA_REPO}/contents/${path}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github.raw+json' },
      cache: 'no-store',
    });
    if (res.status === 401) throw new Error('キーが正しくないか、有効期限が切れています。');
    if (res.status === 403 || res.status === 404) throw new Error('このキーでは閲覧できません。管理者に閲覧権限を確認してください。');
    if (!res.ok) throw new Error(`読み込みに失敗しました（${res.status}）。時間をおいて試してください。`);
    return asBlob ? res.blob() : res.text();
  }

  // 非公開リポジトリの画像やファイルを、トークン付きで読み込んで表示・ダウンロードする
  function loadAssets(root, token) {
    root.querySelectorAll('img[data-src]').forEach(async (img) => {
      try { img.src = URL.createObjectURL(await fetchFile(img.dataset.src, token, true)); } catch (e) { img.alt = '読み込めませんでした'; }
    });
    // data-open：非公開リポジトリの HTML（スライドなど）を新しいタブで開く。
    // 中身のスクリプトがこのサイトのキーに触れないよう、sandbox の iframe（別オリジン扱い）に入れて表示する。
    root.querySelectorAll('a[data-open]').forEach((a) => {
      a.addEventListener('click', async (ev) => {
        ev.preventDefault();
        const w = window.open('', '_blank');
        if (!w) { alert('ポップアップがブロックされました。ブラウザで許可してください。'); return; }
        w.document.title = a.dataset.title || '読み込み中…';
        w.document.body.style.cssText = 'margin:0;font-family:sans-serif';
        w.document.body.textContent = '読み込み中…';
        try {
          const html = await fetchFile(a.dataset.open, token);
          const frame = w.document.createElement('iframe');
          frame.setAttribute('sandbox', 'allow-scripts');
          frame.srcdoc = html;
          frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0';
          w.document.body.replaceChildren(frame);
          w.document.title = a.dataset.title || a.dataset.open.split('/').pop();
          frame.focus();
        } catch (e) { w.document.body.textContent = e.message; }
      });
    });
    root.querySelectorAll('a[data-file]').forEach((a) => {
      a.addEventListener('click', async (ev) => {
        ev.preventDefault();
        const url = URL.createObjectURL(await fetchFile(a.dataset.file, token, true));
        const tmp = document.createElement('a'); tmp.href = url; tmp.download = a.dataset.name || a.dataset.file.split('/').pop();
        document.body.append(tmp); tmp.click(); tmp.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      });
    });
  }

  const safeUrl = (u) => (/^(https?:|mailto:|#\/)/i.test(u || '') ? u : '#/');
  const ICONS = {
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    sparkle: '<path d="M12 3l1.8 4.6L18 9.4l-4.2 1.8L12 16l-1.8-4.8L6 9.4l4.2-1.8z"/><path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/>',
  };
  const arrow = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1d5fae" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  function renderLinks(ul, items, emptyText) {
    ul.replaceChildren();
    if (!items || !items.length) {
      const p = document.createElement('p'); p.className = 'empty'; p.textContent = emptyText;
      ul.replaceWith(p); p.id = ul.id; return;
    }
    for (const it of items) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.className = 'lk';
      a.href = it.page ? `#/p/${encodeURIComponent(it.page)}` : safeUrl(it.url);
      if (!it.page && /^https?:/i.test(a.href)) { a.target = '_blank'; a.rel = 'noopener'; }
      const dot = document.createElement('span'); dot.className = 'dot';
      dot.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[it.icon] || ICONS.globe}</svg>`;
      const txt = document.createElement('span'); txt.className = 'txt';
      const b = document.createElement('b'); b.textContent = it.title || '';
      const s = document.createElement('small'); s.textContent = it.description || '';
      txt.append(b, s);
      const ar = document.createElement('span'); ar.innerHTML = arrow;
      a.append(dot, txt, ar); li.append(a); ul.append(li);
    }
  }

  // 非公開リポジトリの HTML 断片から、スクリプトやイベント属性を取り除く
  function sanitize(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('script,iframe,object,embed,style,link,meta,form').forEach((n) => n.remove());
    doc.querySelectorAll('*').forEach((el) => {
      for (const at of [...el.attributes]) {
        if (/^on/i.test(at.name)) el.removeAttribute(at.name);
        if (['href', 'src'].includes(at.name) && !/^(https?:|mailto:|#)/i.test(at.value)) el.removeAttribute(at.name);
      }
    });
    return doc.body.innerHTML;
  }

  function show(id) {
    for (const s of ['lock', 'top', 'page']) $(s).hidden = s !== id;
    $('logout').hidden = id === 'lock';
  }

  let site = null;
  async function route() {
    const token = getToken();
    if (!token) { show('lock'); return; }
    try {
      if (!site) site = JSON.parse(await fetchFile('site.json', token));
      const m = location.hash.match(/^#\/p\/([\w-]+)$/);
      if (m) {
        const find = () => (site.projects || []).concat(site.accounts || [], site.pages || []).find((x) => x.page === m[1]);
        let item = find();
        if (!item) { site = JSON.parse(await fetchFile('site.json', token)); item = find(); }
        $('title').textContent = item ? item.title : 'ページ';
        $('lead').textContent = item ? (item.description || '') : '';
        $('page-body').innerHTML = sanitize(await fetchFile(`pages/${m[1]}.html`, token));
        loadAssets($('page-body'), token);
        $('page').classList.toggle('bare', !!$('page-body').querySelector(':scope > .cols'));
        $('back').href = item && item.parent ? `#/p/${item.parent}` : '#/';
        $('back').textContent = item && item.parent ? '← 前のページへ戻る' : '← トップへ戻る';
        show('page');
      } else {
        $('title').textContent = 'CoderDojoさが アカウント管理';
        $('lead').textContent = 'CoderDojoさがで使っているアカウントの情報と、プロジェクトへのリンク集です。';
        renderLinks($('accounts'), site.accounts, 'リンクはこれから追加します');
        renderLinks($('projects'), site.projects, 'プロジェクトはまだありません');
        show('top');
      }
    } catch (e) {
      site = null; clearToken();
      $('err').textContent = e.message; $('err').hidden = false;
      show('lock');
    }
  }

  $('lock').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const token = $('key').value.trim();
    if (!token) return;
    $('err').hidden = true; $('open').disabled = true;
    ($('remember').checked ? localStorage : sessionStorage).setItem(STORE_KEY, token);
    $('key').value = '';
    await route();
    $('open').disabled = false;
  });
  $('logout').addEventListener('click', () => { clearToken(); site = null; location.hash = '#/'; show('lock'); });
  window.addEventListener('hashchange', route);
  route();
})();
