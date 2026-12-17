/* Скачивание APK: берём последний релиз через GitHub API и запускаем загрузку по клику */
(() => {
  const REPO = 'zZeer0xxce/PhytoTick';
  const RELEASES = `https://github.com/${REPO}/releases/latest`;
  const buttons = [...document.querySelectorAll('[data-download]')];
  let release = null, asset = null;

  const fmtSize = b => (b / 1048576).toFixed(1).replace('.', ',') + ' МБ';
  const fmtDate = s => new Date(s).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  const setText = (sel, v) => document.querySelectorAll(sel).forEach(n => { n.textContent = v; });

  async function load() {
    if (release) return release;
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error('GitHub API ' + r.status);
    release = await r.json();
    asset = (release.assets || []).find(a => /\.apk$/i.test(a.name)) || null;
    setText('[data-rel-version]', release.tag_name || '');
    if (release.published_at) setText('[data-rel-date]', fmtDate(release.published_at));
    if (asset) {
      setText('[data-rel-size]', fmtSize(asset.size));
      setText('[data-rel-file]', asset.name);
      document.getElementById('dlInfo')?.classList.add('ready');
    }
    return release;
  }
  load().catch(() => {}); // заранее подгружаем сведения о релизе

  function label(btn, text) { const l = btn.querySelector('.dl-label'); if (l) l.textContent = text; }
  function reset(btn) { btn.classList.remove('loading', 'started'); label(btn, btn.dataset.label); }

  function startDownload(url, name) {
    const a = document.createElement('a');
    a.href = url; a.download = name || ''; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
  }

  buttons.forEach(btn => {
    btn.dataset.label = btn.querySelector('.dl-label')?.textContent || 'Скачать APK';
    btn.addEventListener('click', async e => {
      e.preventDefault();
      if (btn.classList.contains('loading') || btn.classList.contains('started')) return;
      btn.classList.add('loading'); label(btn, 'Ищу APK…');
      try {
        await load();
        if (!asset) throw new Error('APK не найден в релизе');
        startDownload(asset.browser_download_url, asset.name);
        btn.classList.remove('loading'); btn.classList.add('started');
        label(btn, 'Загрузка началась');
        showToast(`Скачивается ${asset.name} (${fmtSize(asset.size)}). Файл появится в «Загрузках».`);
        setTimeout(() => reset(btn), 5000);
      } catch (err) {
        reset(btn);
        showToast('Не удалось найти APK автоматически — открываю страницу релиза.');
        setTimeout(() => window.open(RELEASES, '_blank', 'noopener'), 700);
      }
    });
  });
})();
