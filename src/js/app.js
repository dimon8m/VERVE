const state = {
      space: 'all',
      mode: 'all',
      filter: 'all',
      search: '',
      turbulence: false,
      antiEcho: false,
      rawComposer: false,
      showCodeInput: false,
      showForkInput: false,
      aiMode: 'summary',
      inRoom: false,
      activeSpeaker: 'denis',
      activeDm: 'elena',
      activeReelIdx: 0,
      user: { ...PEOPLE.me, authed: false },
      posts: JSON.parse(JSON.stringify(INITIAL_POSTS)),
      reels: JSON.parse(JSON.stringify(REELS)),
      summariesVisible: {},
      dms: {
        elena: [
          { from: 'them', text: 'Ветка А и Б в споре про консенсус читается гораздо яснее обычного голосования.' },
          { from: 'me', text: 'Хочу, чтобы сразу было видно, где расходятся позиции.' }
        ],
        denis: [
          { from: 'them', text: 'Если оставишь кнопку «сырая мысль», буду кидать туда идеи сразу.' }
        ]
      }
    };

    const $ = (id) => document.getElementById(id);

    function initials(name) {
      return name.trim().split(/\s+/).slice(0, 2).map((p) => p[0] || '').join('').toUpperCase() || 'V';
    }

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    let toastTimer = null;
    function showToast(msg) {
      const el = $('toast');
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
    }

    function getAuthor(key) {
      if (key === 'me') return state.user;
      return PEOPLE[key] || (state.user||{name:"Участник",handle:"@user",color:"#7a5af8",stance:"center"});
    }

    function getSpaceTitle(id) {
      const found = SPACES.find((s) => s.id === id);
      return found ? found.title : 'весь поток';
    }

    function renderUserBadges() {
      const init = initials(state.user.name);
      [$('topAv'), $('compAv')].forEach((el) => {
        el.textContent = init;
        el.style.background = state.user.color;
      });
      $('topUserLabel').textContent = state.user.authed ? state.user.handle : 'Войти / Профиль';
      $('compAuthorName').textContent = state.user.name;
    }

    function renderSpaces() {
      $('spaceTotal').textContent = String(SPACES.length);
      $('compSpaceLabel').textContent = '#' + getSpaceTitle(state.space);
      $('spaceList').innerHTML = SPACES.map((s) => {
        const active = state.space === s.id ? 'active' : '';
        return `
          <button class="space-item ${active}" data-space="${s.id}">
            <span><span class="space-hash">#</span>${s.title}</span>
            <span class="space-count">${s.count}</span>
          </button>
        `;
      }).join('');
    }

    function renderReels() {
      const safeIdx = Math.max(0, Math.min(state.activeReelIdx, state.reels.length - 1));
      state.activeReelIdx = safeIdx;

      $('feedList').innerHTML = `
        <div class="reels-feed" id="reelsFeed">
          ${state.reels.map((r, idx) => {
            const author = getAuthor(r.author);
            const isFirst = idx === 0;
            const isLast = idx === state.reels.length - 1;
            return `
              <article class="reel-slide" data-reel-slide="${idx}">
                <div class="reel-top">
                  <div class="author-meta">
                    <span class="av" style="background:${author.color}">${initials(author.name)}</span>
                    <div>
                      <div class="author-name">${escapeHtml(author.name)}</div>
                      <div class="post-time">${escapeHtml(author.handle)} · ${escapeHtml(r.tag)}</div>
                    </div>
                  </div>
                  <div class="reel-nav-group">
                    <button class="reel-nav-btn" data-reel-step="-1" ${isFirst ? 'disabled' : ''} aria-label="Предыдущий рилс" title="Вверх">
                      <span class="act-icon">${ICONS.up}</span>
                    </button>
                    <span class="reel-counter">${idx + 1} / ${state.reels.length}</span>
                    <button class="reel-nav-btn" data-reel-step="1" ${isLast ? 'disabled' : ''} aria-label="Следующий рилс" title="Вниз">
                      <span class="act-icon">${ICONS.down}</span>
                    </button>
                  </div>
                </div>

                <div class="reel-center">
                  <div class="reel-quote">${escapeHtml(r.quote)}</div>
                  <div class="reel-sub">${escapeHtml(r.note)}</div>
                  <div class="reel-bar"><span style="width:${r.progress}%"></span></div>
                </div>

                <div class="reel-foot">
                  <div class="act-group">
                    <button class="act-btn like-btn ${r.liked ? 'active' : ''}" data-reel-like="${r.id}" aria-label="Лайк">
                      <span class="act-icon">${ICONS.like}</span>
                      <span class="num">${r.likes}</span>
                    </button>
                    <button class="act-btn repost-btn ${r.reposted ? 'active' : ''}" data-reel-repost="${r.id}" aria-label="Репост">
                      <span class="act-icon">${ICONS.repost}</span>
                      <span class="num">${r.reposts}</span>
                    </button>
                    <button class="act-btn ${r.saved ? 'active' : ''}" data-reel-save="${r.id}" aria-label="Сохранить">
                      <span class="act-icon">${ICONS.bookmark}</span>
                    </button>
                    <button class="act-btn" data-reel-thread="${r.id}" aria-label="В ветку">
                      <span class="act-icon">${ICONS.reply}</span>
                      <span>Ветка</span>
                    </button>
                    <button class="act-btn" data-reel-to-ai="${r.id}">
                      <span class="act-icon">${ICONS.share}</span>
                      <span>ИИ · VERVE</span>
                    </button>
                  </div>
                  <span class="post-time">вертикальный скролл</span>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `;

      const track = $('reelsFeed');
      if (track) {
        track.scrollTop = safeIdx * track.clientHeight;
        track.addEventListener('scroll', () => {
          if (!track.clientHeight) return;
          const nextIdx = Math.round(track.scrollTop / track.clientHeight);
          if (nextIdx >= 0 && nextIdx < state.reels.length) {
            state.activeReelIdx = nextIdx;
          }
        }, { passive: true });
      }
    }

    function getVisiblePosts() {
      let list = state.posts.filter((p) => {
        if (state.space !== 'all' && p.space !== state.space) return false;
        if (state.mode === 'boiling' && !p.boiling) return false;
        if (state.mode === 'forks' && !p.forks) return false;
        if (state.mode === 'raw' && !p.raw) return false;
        if (state.filter === 'code' && !p.code) return false;
        if (state.filter === 'saved' && !p.saved) return false;
        if (state.antiEcho) {
          const author = getAuthor(p.author);
          if (author.stance !== 'contrarian' && !p.boiling) return false;
        }
        if (state.search.trim()) {
          const q = state.search.trim().toLowerCase();
          const authorName = getAuthor(p.author).name.toLowerCase();
          if (!p.text.toLowerCase().includes(q) && !authorName.includes(q)) return false;
        }
        return true;
      });

      if (state.turbulence) {
        list = [...list].sort((a, b) => (b.sparks + b.replies.length) - (a.sparks + a.replies.length));
      }

      return list;
    }

    function renderFeed() {
      if (state.mode === 'reels') {
        renderReels();
        return;
      }

      const list = getVisiblePosts();
      const container = $('feedList');

      if (!list.length) {
        container.innerHTML = `<div class="empty-state">По текущим фильтрам записей нет.</div>`;
        return;
      }

      container.innerHTML = list.map((p) => {
        const author = getAuthor(p.author);
        const sumOpen = !!state.summariesVisible[p.id];

        return `
          <article class="post-card" data-post-id="${p.id}">
            <div class="post-head">
              <div class="author-meta">
                <span class="av" style="background:${author.color}">${initials(author.name)}</span>
                <div>
                  <div>
                    <span class="author-name">${escapeHtml(author.name)}</span>
                    <span class="author-handle">${escapeHtml(author.handle)}</span>
                    ${p.raw ? `<span class="tag-pill raw">сырая мысль</span>` : ''}
                    ${p.forks ? `<span class="tag-pill fork-tag">вилка</span>` : ''}
                  </div>
                  <div class="post-time">#${escapeHtml(getSpaceTitle(p.space))} · ${escapeHtml(p.time)}</div>
                </div>
              </div>
              <div class="head-tags">
                ${p.boiling ? `<span class="tag-pill boil">кипение ${escapeHtml(p.heatDeg)}</span>` : ''}
              </div>
            </div>

            <div class="post-body">${escapeHtml(p.text)}</div>

            ${p.code ? `<pre class="code-block"><code>${escapeHtml(p.code)}</code></pre>` : ''}

            ${p.forks ? `
              <div class="fork-shell">
                <div class="fork-top-bar">
                  <span>ВИЛКА ИСХОДОВ · КЛИК ДОБАВЛЯЕТ ОТВЕТ В ВЕТКУ</span>
                  <span>${p.forks.reduce((acc, item) => acc + parseInt((item.share.match(/\((\d+)\)/) || [0, 0])[1], 10), 0)}</span>
                </div>
                <div class="fork-grid">
                  ${p.forks.map((f, idx) => `
                    <button class="fork-card" data-action="fork-reply" data-post-id="${p.id}" data-fork-idx="${idx}">
                      <div class="fork-title">${escapeHtml(f.title)}</div>
                      <div class="fork-meta">
                        <span>${escapeHtml(f.label)}</span>
                        <span>${escapeHtml(f.share)}</span>
                      </div>
                    </button>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            ${sumOpen ? `
              <div class="summary-box">
                <strong>Сводка</strong>
                ${escapeHtml(p.summary)}
              </div>
            ` : ''}

            <div class="post-foot">
              <div class="act-group">
                <button class="act-btn ${p.sparked ? 'active' : ''}" data-action="spark" data-post-id="${p.id}" title="Накал">
                  <span class="act-icon">${ICONS.spark}</span><span class="num">${p.sparks}</span>
                </button>
                <button class="act-btn" data-action="shift" data-post-id="${p.id}" title="Сдвиг позиции">
                  <span class="act-icon">${ICONS.shift}</span><span class="num">${p.shifts}</span>
                </button>
                <button class="act-btn" data-action="check" data-post-id="${p.id}" title="Подтвердить">
                  <span class="act-icon">${ICONS.check}</span><span class="num">${p.checked}</span>
                </button>
                <button class="act-btn" data-action="ai-sheet" data-post-id="${p.id}" title="ИИ-инструменты"><span class="act-icon">✨</span></button>
                <button class="act-btn ${p.reposted ? 'active' : ''}" data-action="repost" data-post-id="${p.id}" title="Репост"><span class="act-icon">↻</span><span class="num">${p.reposts || 0}</span></button>
                <button class="act-btn" data-action="toggle-thread" data-post-id="${p.id}" title="Ответы в ветке">
                  <span class="act-icon">${ICONS.reply}</span><span>Ответить</span><span class="num">${p.replies.length}</span>
                </button>
                <button class="act-btn ${sumOpen ? 'active' : ''}" data-action="summary" data-post-id="${p.id}" title="Сводка">
                  <span class="act-icon">${ICONS.summary}</span><span>Сводка</span>
                </button>
              </div>
              <button class="act-btn ${p.saved ? 'active' : ''}" data-action="save" data-post-id="${p.id}" title="Сохранить">
                <span class="act-icon">${ICONS.bookmark}</span><span>${p.saved ? 'Сохранено' : 'Сохранить'}</span>
              </button>
            </div>

            ${p.openThread ? `
              <div class="thread-panel">
                ${p.replies.map((r) => {
                  const rAuthor = getAuthor(r.author);
                  return `
                    <div class="reply-item ${r.nested ? 'nested' : ''}">
                      <div class="reply-top">
                        <div style="display:flex;align-items:center;gap:7px;">
                          <span class="av sm" style="background:${rAuthor.color}">${initials(rAuthor.name)}</span>
                          <span style="font-weight:600;font-size:12.5px;">${escapeHtml(rAuthor.name)}</span>
                          <span class="post-time">${escapeHtml(rAuthor.handle)} · ${escapeHtml(r.time)}</span>
                        </div>
                        ${r.dispute ? `<span class="tag-pill boil">точка спора</span>` : ''}
                      </div>
                      <div class="reply-body">${escapeHtml(r.text)}</div>
                      <div class="reply-actions">
                        <button type="button" data-action="focus-reply" data-post-id="${p.id}">Ответить</button>
                        <button type="button" data-action="toggle-dispute" data-post-id="${p.id}" data-reply-id="${r.id}">${r.dispute ? 'Снять отметку' : 'Точка спора'}</button>
                        <button type="button" data-action="branch-out" data-post-id="${p.id}" data-reply-id="${r.id}">В новую ветку</button>
                      </div>
                    </div>
                  `;
                }).join('')}

                <form class="reply-form" data-reply-form="${p.id}">
                  <input class="reply-input" type="text" placeholder="Ответить в ветку..." required />
                  <button class="small-btn" type="submit">Ответить</button>
                </form>
              </div>
            ` : ''}
          </article>
        `;
      }).join('');
    }

    function buildAiResponse(mode, rawInput) {
      const topic = rawInput.trim() || state.posts[0].text;
      const shortTopic = topic.length > 90 ? topic.slice(0, 90).trim() + '…' : topic;
      if (mode === 'counter') {
        return `Контраргумент к тезису «${shortTopic}»:\nНа практике это работает, пока нагрузка невысокая — при росте шума без границ тезис начинает давать обратный эффект.`;
      }
      if (mode === 'fork') {
        return `Развилка по теме «${shortTopic}»:\nВетка А — идти через быстрый шаг и смотреть реакцию.\nВетка Б — зафиксировать рамки и проверить слабые места до запуска.`;
      }
      return `Сводка:\nКлючевая точка — «${shortTopic}». Спор держится вокруг баланса скорости, свободы и читаемости без лишней тяжести.`;
    }

    function renderBoilingSidebar() {
      const hot = state.posts.filter((p) => p.boiling);
      $('boilingList').innerHTML = hot.map((p) => `
        <button class="pulse-item" data-jump-post="${p.id}">
          <span class="pulse-q">${escapeHtml(p.text)}</span>
          <span class="pulse-meta">${p.replies.length} реплик · вилка открыта</span>
        </button>
      `).join('');
    }

    function renderRoom() {
      const members = [];
      if (state.inRoom) members.unshift('me');

      $('roomCount').textContent = `${members.length} в комнате`;
      $('speakersList').innerHTML = members.map((key) => {
        const u = getAuthor(key);
        const speaking = key === state.activeSpeaker || (key === 'me' && state.inRoom);
        return `
          <div class="speaker-row">
            <div class="speaker-left">
              <span class="av sm" style="background:${u.color}">${initials(u.name)}</span>
              <span>${escapeHtml(u.name)}</span>
            </div>
            <span class="speaker-status ${speaking ? 'speaking' : ''}">${speaking ? 'говорит' : 'слушает'}</span>
          </div>
        `;
      }).join('');

      const btn = $('joinRoomBtn');
      btn.textContent = state.inRoom ? 'Выйти из эфира' : 'Войти к микрофону';
      btn.classList.toggle('live', state.inRoom);
    }

    function renderDms() {
      const keys = Object.keys(state.dms);
      $('dmTabs').innerHTML = keys.map((k) => {
        const u = getAuthor(k);
        return `<button class="dm-tab ${state.activeDm === k ? 'active' : ''}" data-dm-key="${k}">${escapeHtml(u.name.split(' ')[0])}</button>`;
      }).join('');

      const msgs = state.dms[state.activeDm] || [];
      $('dmLog').innerHTML = msgs.map((m) => `
        <div class="dm-msg ${m.from === 'me' ? 'me' : ''}">${escapeHtml(m.text)}</div>
      `).join('');
      $('dmLog').scrollTop = $('dmLog').scrollHeight;
    }

    function updateDraftUi() {
      const val = $('postText').value;
      const codeVal = $('codeInput').value;
      $('charCounter').textContent = `${val.length} / 600`;
      $('publishBtn').disabled = !(val.trim() || codeVal.trim());
    }

    // Wiring
    $('spaceList').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-space]');
      if (!btn) return;
      state.space = btn.dataset.space;
      if (state.mode === 'reels') {
        state.mode = 'all';
        document.querySelectorAll('.mode-tab').forEach((el, i) => el.setAttribute('aria-selected', i === 0 ? 'true' : 'false'));
      }
      renderSpaces();
      renderFeed();
    });

    document.querySelector('.mode-tabs').addEventListener('click', (e) => {
      const tab = e.target.closest('[data-mode]');
      if (!tab) return;
      state.mode = tab.dataset.mode;
      document.querySelectorAll('.mode-tab').forEach((el) => {
        el.setAttribute('aria-selected', el === tab ? 'true' : 'false');
      });
      renderFeed();
    });

    $('filterPills').addEventListener('click', (e) => {
      const pill = e.target.closest('[data-filter]');
      if (!pill) return;
      state.filter = pill.dataset.filter;
      $('filterPills').querySelectorAll('.f-pill').forEach((el) => el.classList.toggle('active', el === pill));
      if (state.mode === 'reels') {
        state.mode = 'all';
        document.querySelectorAll('.mode-tab').forEach((el, i) => el.setAttribute('aria-selected', i === 0 ? 'true' : 'false'));
      }
      renderFeed();
    });

    $('turbulenceToggle').addEventListener('click', (e) => {
      const sw = e.currentTarget;
      state.turbulence = !state.turbulence;
      sw.setAttribute('aria-checked', String(state.turbulence));
      renderFeed();
      showToast(state.turbulence ? 'Турбулентность включена' : 'Обычный порядок потока');
    });

    $('antiEchoToggle').addEventListener('click', (e) => {
      const sw = e.currentTarget;
      state.antiEcho = !state.antiEcho;
      sw.setAttribute('aria-checked', String(state.antiEcho));
      renderFeed();
      showToast(state.antiEcho ? 'Анти-эхокамера активна' : 'Показаны все позиции');
    });

    $('rawToggle').addEventListener('click', () => {
      state.rawComposer = !state.rawComposer;
      $('rawToggle').classList.toggle('active', state.rawComposer);
    });

    $('toggleCodeBtn').addEventListener('click', () => {
      state.showCodeInput = !state.showCodeInput;
      $('toggleCodeBtn').classList.toggle('active', state.showCodeInput);
      $('codeInput').style.display = state.showCodeInput ? 'block' : 'none';
      if (state.showCodeInput) $('codeInput').focus();
    });

    $('toggleForkBtn').addEventListener('click', () => {
      state.showForkInput = !state.showForkInput;
      $('toggleForkBtn').classList.toggle('active', state.showForkInput);
      showToast(state.showForkInput ? 'К записи добавится вилка исходов' : 'Вилка исходов отключена');
    });

    $('postText').addEventListener('input', updateDraftUi);
    $('codeInput').addEventListener('input', updateDraftUi);

    $('publishBtn').addEventListener('click', () => {
      const text = $('postText').value.trim();
      const code = state.showCodeInput ? $('codeInput').value.trim() : '';
      if (!text && !code) return;

      const newPost = {
        id: Date.now(),
        author: 'me',
        space: state.space === 'all' ? 'craft' : state.space,
        time: 'только что',
        raw: state.rawComposer,
        boiling: state.showForkInput,
        heatDeg: '86°',
        saved: false,
        text: text || 'Фрагмент кода без лишних слов:',
        code: code || null,
        forks: state.showForkInput ? [
          { label: 'Ветка А', title: 'Быстрый запуск и проверка вживую', share: '55% (11)' },
          { label: 'Ветка Б', title: 'Сначала закрепить границы и риски', share: '45% (9)' }
        ] : null,
        summary: 'Свежая запись в потоке: автор предложил тезис для разбора.',
        sparks: 1,
        sparked: true,
        shifts: 0,
        checked: 1,
        openThread: true,
        replies: []
      };

      state.posts.unshift(newPost);
      $('postText').value = '';
      $('codeInput').value = '';
      state.showForkInput = false;
      $('toggleForkBtn').classList.remove('active');
      updateDraftUi();
      renderFeed();
      renderBoilingSidebar();
      showToast('Опубликовано в поток');
    });

    $('feedList').addEventListener('click', (e) => {
      const reelStepBtn = e.target.closest('[data-reel-step]');
      if (reelStepBtn) {
        const delta = Number(reelStepBtn.dataset.reelStep);
        const nextIdx = Math.max(0, Math.min(state.reels.length - 1, state.activeReelIdx + delta));
        state.activeReelIdx = nextIdx;
        const track = $('reelsFeed');
        if (track) {
          track.scrollTo({ top: nextIdx * track.clientHeight, behavior: 'smooth' });
        }
        return;
      }

      const reelLikeBtn = e.target.closest('[data-reel-like]');
      if (reelLikeBtn) {
        const reel = state.reels.find((r) => r.id === reelLikeBtn.dataset.reelLike);
        if (reel) {
          reel.liked = !reel.liked;
          reel.likes += reel.liked ? 1 : -1;
          renderFeed();
        }
        return;
      }

      const reelRepostBtn = e.target.closest('[data-reel-repost]');
      if (reelRepostBtn) {
        const reel = state.reels.find((r) => r.id === reelRepostBtn.dataset.reelRepost);
        if (reel) {
          reel.reposted = !reel.reposted;
          reel.reposts += reel.reposted ? 1 : -1;
          renderFeed();
          showToast(reel.reposted ? 'Репост в поток' : 'Репост снят');
        }
        return;
      }

      const reelSaveBtn = e.target.closest('[data-reel-save]');
      if (reelSaveBtn) {
        const reel = state.reels.find((r) => r.id === reelSaveBtn.dataset.reelSave);
        if (reel) {
          reel.saved = !reel.saved;
          renderFeed();
          showToast(reel.saved ? 'Рилс сохранён' : 'Убрано из сохранённого');
        }
        return;
      }

      const reelThreadBtn = e.target.closest('[data-reel-thread]');
      if (reelThreadBtn) {
        const reel = state.reels.find((r) => r.id === reelThreadBtn.dataset.reelThread);
        if (reel) {
          state.mode = 'all';
          document.querySelectorAll('.mode-tab').forEach((el, i) => el.setAttribute('aria-selected', i === 0 ? 'true' : 'false'));
          const targetPost = state.posts.find((p) => p.id === reel.postId) || state.posts[0];
          if (targetPost) targetPost.openThread = true;
          renderFeed();
          if (targetPost) {
            const card = document.querySelector(`[data-post-id="${targetPost.id}"]`);
            if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
        return;
      }

      const reelToAiBtn = e.target.closest('[data-reel-to-ai]');
      if (reelToAiBtn) {
        const reel = state.reels.find((r) => r.id === reelToAiBtn.dataset.reelToAi);
        if (reel) {
          $('aiInput').value = reel.quote;
          $('aiOutput').textContent = buildAiResponse(state.aiMode, reel.quote);
          showToast('Тезис передан в ИИ · VERVE');
        }
        return;
      }

      const actionBtn = e.target.closest('[data-action]');
      if (!actionBtn) return;

      const postId = Number(actionBtn.dataset.postId);
      const post = state.posts.find((p) => p.id === postId);
      if (!post) return;

      const action = actionBtn.dataset.action;

      if (action === 'spark') {
        post.sparked = !post.sparked;
        post.sparks += post.sparked ? 1 : -1;
        renderFeed();
      } else if (action === 'shift') {
        post.shifts += 1;
        renderFeed();
      } else if (action === 'check') {
        post.checked += 1;
        renderFeed();
      } else if (action === 'toggle-thread') {
        post.openThread = !post.openThread;
        renderFeed();
      } else if (action === 'summary') {
        state.summariesVisible[postId] = !state.summariesVisible[postId];
        renderFeed();
      } else if (action === 'save') {
        post.saved = !post.saved;
        renderFeed();
        showToast(post.saved ? 'Сохранено' : 'Убрано из сохранённого');
      } else if (action === 'fork-reply') {
        const fork = post.forks[Number(actionBtn.dataset.forkIdx)];
        post.openThread = true;
        post.replies.push({
          id: Date.now(),
          author: 'me',
          time: 'только что',
          dispute: true,
          nested: false,
          text: `[${fork.label} · ${fork.title}] Беру эту ветку.`
        });
        renderFeed();
        renderBoilingSidebar();
        showToast('Ответ добавлен в ветку');
      } else if (action === 'focus-reply') {
        post.openThread = true;
        renderFeed();
        const input = document.querySelector(`[data-reply-form="${postId}"] input`);
        if (input) input.focus();
      } else if (action === 'toggle-dispute') {
        const reply = post.replies.find((r) => r.id === Number(actionBtn.dataset.replyId));
        if (reply) {
          reply.dispute = !reply.dispute;
          renderFeed();
        }
      } else if (action === 'branch-out') {
        const reply = post.replies.find((r) => r.id === Number(actionBtn.dataset.replyId));
        if (reply) {
          state.posts.unshift({
            id: Date.now(),
            author: 'me',
            space: post.space,
            time: 'только что',
            raw: true,
            boiling: true,
            heatDeg: '89°',
            saved: false,
            text: `Вынес в отдельную ветку: «${reply.text}»`,
            code: null,
            forks: [
              { label: 'Ветка А', title: 'Развиваем эту линию дальше', share: '50% (1)' },
              { label: 'Ветка Б', title: 'Спорим с исходной посылкой', share: '50% (1)' }
            ],
            summary: 'Новая ветка, выделенная из обсуждения для отдельного разбора.',
            sparks: 1,
            sparked: true,
            shifts: 0,
            checked: 1,
            openThread: true,
            replies: []
          });
          renderFeed();
          renderBoilingSidebar();
          showToast('Создана новая ветка');
        }
      }
    });

    $('feedList').addEventListener('submit', (e) => {
      const form = e.target.closest('[data-reply-form]');
      if (!form) return;
      e.preventDefault();
      const postId = Number(form.dataset.replyForm);
      const input = form.querySelector('input');
      const text = input.value.trim();
      if (!text) return;

      const post = state.posts.find((p) => p.id === postId);
      if (!post) return;

      post.replies.push({
        id: Date.now(),
        author: 'me',
        time: 'только что',
        dispute: post.boiling,
        nested: post.replies.length > 0,
        text
      });
      input.value = '';
      renderFeed();
      renderBoilingSidebar();
    });

    $('aiTabs').addEventListener('click', (e) => {
      const tab = e.target.closest('[data-ai]');
      if (!tab) return;
      state.aiMode = tab.dataset.ai;
      $('aiTabs').querySelectorAll('.ai-tab').forEach((el) => el.classList.toggle('active', el === tab));
      if ($('aiInput').value.trim()) {
        $('aiOutput').textContent = buildAiResponse(state.aiMode, $('aiInput').value);
      }
    });

    $('aiPullBtn').addEventListener('click', () => {
      const topPost = getVisiblePosts()[0] || state.posts[0];
      if (!topPost) return;
      $('aiInput').value = topPost.text;
      $('aiOutput').textContent = buildAiResponse(state.aiMode, topPost.text);
    });

    $('aiRunBtn').addEventListener('click', () => {
      $('aiOutput').textContent = buildAiResponse(state.aiMode, $('aiInput').value);
    });

    $('aiToComposerBtn').addEventListener('click', () => {
      const text = $('aiOutput').textContent.trim();
      if (!text) return;
      $('postText').value = text;
      updateDraftUi();
      $('postText').focus();
      showToast('Перенесено в черновик');
    });

    $('boilingList').addEventListener('click', (e) => {
      const item = e.target.closest('[data-jump-post]');
      if (!item) return;
      const id = Number(item.dataset.jumpPost);
      if (state.mode === 'reels') {
        state.mode = 'all';
        document.querySelectorAll('.mode-tab').forEach((el, i) => el.setAttribute('aria-selected', i === 0 ? 'true' : 'false'));
      }
      const post = state.posts.find((p) => p.id === id);
      if (post) post.openThread = true;
      renderFeed();
      const card = document.querySelector(`[data-post-id="${id}"]`);
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    $('joinRoomBtn').addEventListener('click', () => {
      state.inRoom = !state.inRoom;
      renderRoom();
      showToast(state.inRoom ? 'Вы вошли в эфир' : 'Вы вышли из эфира');
    });

    

    $('dmTabs').addEventListener('click', (e) => {
      const tab = e.target.closest('[data-dm-key]');
      if (!tab) return;
      state.activeDm = tab.dataset.dmKey;
      renderDms();
    });

    $('dmForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const text = $('dmInput').value.trim();
      if (!text) return;
      state.dms[state.activeDm].push({ from: 'me', text });
      $('dmInput').value = '';
      renderDms();
    });

    $('searchInput').addEventListener('input', (e) => {
      state.search = e.target.value;
      if (state.mode === 'reels' && state.search.trim()) {
        state.mode = 'all';
        document.querySelectorAll('.mode-tab').forEach((el, i) => el.setAttribute('aria-selected', i === 0 ? 'true' : 'false'));
      }
      renderFeed();
    });

    $('resetHome').addEventListener('click', () => {
      state.space = 'all';
      state.mode = 'all';
      state.filter = 'all';
      state.search = '';
      $('searchInput').value = '';
      document.querySelectorAll('.mode-tab').forEach((el, i) => el.setAttribute('aria-selected', i === 0 ? 'true' : 'false'));
      $('filterPills').querySelectorAll('.f-pill').forEach((el, i) => el.classList.toggle('active', i === 0));
      renderSpaces();
      renderFeed();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && document.activeElement !== $('searchInput') && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
        e.preventDefault();
        $('searchInput').focus();
      } else if (e.key === 'Escape') {
        $('authModal').classList.remove('open');
      }
    });

    // Auth Modal
    let authMethod = 'email';
    $('openAuthBtn').addEventListener('click', () => {
      $('authStep1').style.display = 'block';
      $('authStep2').style.display = 'none';
      $('authStep3').style.display = 'none';
      $('nameInput').value = state.user.name;
      $('handleInput').value = state.user.handle;
      $('authModal').classList.add('open');
    });

    $('closeAuthBtn').addEventListener('click', () => $('authModal').classList.remove('open'));
    $('authModal').addEventListener('click', (e) => {
      if (e.target === $('authModal')) $('authModal').classList.remove('open');
    });

    $('authMethods').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-method]');
      if (!btn) return;
      authMethod = btn.dataset.method;
      $('authMethods').querySelectorAll('.method-btn').forEach((b) => b.classList.toggle('active', b === btn));
      if (authMethod === 'email') {
        $('contactLabel').textContent = 'Эл. почта';
        $('contactInput').placeholder = 'name@domain.com';
      } else if (authMethod === 'phone') {
        $('contactLabel').textContent = 'Номер телефона';
        $('contactInput').placeholder = '+380 ...';
      } else {
        $('contactLabel').textContent = 'Google-аккаунт';
        $('contactInput').placeholder = 'user@gmail.com';
      }
    });

    $('sendCodeBtn').addEventListener('click', () => {
      $('authStep1').style.display = 'none';
      $('authStep2').style.display = 'block';
      $('authCodeInput').value = '4829';
      $('authCodeInput').focus();
    });

    $('verifyCodeBtn').addEventListener('click', () => {
      $('authStep2').style.display = 'none';
      $('authStep3').style.display = 'block';
      $('nameInput').focus();
    });

    $('saveProfileBtn').addEventListener('click', () => {
      const name = $('nameInput').value.trim() || 'Артём Волков';
      let handle = $('handleInput').value.trim() || '@avolk';
      if (!handle.startsWith('@')) handle = '@' + handle;
      state.user.name = name;
      state.user.handle = handle;
      state.user.authed = true;
      renderUserBadges();
      renderFeed();
      renderRoom();
      $('authModal').classList.remove('open');
      showToast('Профиль обновлён');
    });


    // ===== VERVE v2: stories, reposts, AI, persistence =====
    (function () {
      const KEY = 'verve.v2', GR = ['linear-gradient(150deg,#2a1a0c,#8a4b1f)','linear-gradient(150deg,#0e1d2c,#2f5f8f)','linear-gradient(150deg,#0f2a22,#2c7a5c)','linear-gradient(150deg,#2c1018,#a2432f)'];
      const stories = {
        me: [],
        denis: [{ t: 'Спорю: «вежливый консенсус» убивает идеи. Кто за?', poll: { y: 31, n: 12 }, g: 3 }],
        elena: [{ t: 'Сырая мысль: хороший спор заканчивается уточнением вопроса, а не победой.', g: 2 }],
        sasha: [{ t: 'Оптимистичный UI врёт, если не умеет откатываться. Согласны?', poll: { y: 18, n: 5 }, g: 1 }]
      };
      const seen = {}, notes = ['Елена ответила в ветке про консенсус', 'Саша добавил сторис', 'Ваш пост набрал 24 искры'];
      try {
        const d = JSON.parse(localStorage.getItem(KEY) || 'null');
        if (d) { if (d.posts) state.posts = d.posts; stories.me = (d.me || []).filter((x) => Date.now() - x.ts < 864e5); Object.assign(seen, d.seen || {}); }
      } catch (e) {}
      const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ posts: state.posts, me: stories.me, seen })); } catch (e) {} };
      document.addEventListener('click', () => setTimeout(save, 50));

      function strip() {
        $('storyStrip').innerHTML = ['me'].map((k) => {
          const a = getAuthor(k), n = stories[k].length;
          return `<button class="st" data-st="${k}"><span class="st-ring ${n && !seen[k] ? 'new' : ''}"><span class="av lg" style="background:${a.color}">${initials(a.name)}</span></span><span class="st-n">${k === 'me' ? 'Ваша' : escapeHtml(a.name.split(' ')[0])}</span></button>`;
        }).join('') + '<button class="st" id="stAdd"><span class="st-ring add">+</span><span class="st-n">Новая</span></button>';
      }
      let cur, idx = 0, el = 0, last = 0, paused = false, raf = 0;
      const DUR = 5500, L = () => stories[cur];
      function open(k) { if (!stories[k].length) return k === 'me' && compose(); cur = k; idx = 0; $('sv').classList.add('open'); show(); }
      function close() { $('sv').classList.remove('open'); cancelAnimationFrame(raf); strip(); save(); }
      function show() {
        const s = L()[idx], a = getAuthor(cur);
        $('svBars').innerHTML = L().map((_, i) => `<i class="${i < idx ? 'done' : ''}"><b></b></i>`).join('');
        $('svWho').innerHTML = `<span class="av sm" style="background:${a.color}">${initials(a.name)}</span>${escapeHtml(a.name)}<span>${s.poll ? 'тезис' : 'сырая мысль'}</span>`;
        $('svBody').style.background = GR[(s.g || 0) % 4]; poll(); seen[cur] = 1; el = 0; last = performance.now(); cancelAnimationFrame(raf); tick();
      }
      function poll() {
        const s = L()[idx], t = $('svBody'); let h = `<div>${escapeHtml(s.t)}</div>`;
        if (s.poll) { const sum = s.poll.y + s.poll.n || 1; h += '<div class="sv-poll">' + [['y', 'Согласен'], ['n', 'Не согласен']].map(([k, n]) => `<button data-v="${k}"><i style="width:${s.voted ? Math.round(s.poll[k] / sum * 100) : 0}%"></i><span>${n}</span><span>${s.voted ? Math.round(s.poll[k] / sum * 100) + '%' : ''}</span></button>`).join('') + '</div>'; }
        t.innerHTML = h;
      }
      function tick() {
        const now = performance.now(); if (!paused) el += now - last; last = now;
        const b = $('svBars').children[idx]; if (b) b.firstChild.style.width = Math.min(100, el / DUR * 100) + '%';
        if (el >= DUR) return step(1); raf = requestAnimationFrame(tick);
      }
      function step(d) { idx += d; if (idx < 0) idx = 0; if (idx >= L().length) return close(); show(); }
      function compose() { $('scText').value = ''; $('sc').classList.add('open'); $('scText').focus(); }
      document.addEventListener('click', (e) => {
        const b = e.target.closest('[data-st]'); if (b) return open(b.dataset.st);
        if (e.target.closest('#stAdd')) return compose();
        if (e.target.id === 'svX' || e.target === $('sv')) return close();
        const v = e.target.closest('[data-v]'); if (v) { const s = L()[idx]; if (!s.voted) { s.voted = v.dataset.v; s.poll[v.dataset.v]++; poll(); save(); } return; }
        if (e.target.closest('#svBody')) { const r = $('svBody').getBoundingClientRect(); step(e.clientX < r.left + r.width * .3 ? -1 : 1); }
      });
      $('svBody').addEventListener('pointerdown', () => { paused = true; });
      ['pointerup', 'pointerleave'].forEach((n) => $('svBody').addEventListener(n, () => { paused = false; }));
      $('svReply').addEventListener('submit', (e) => { e.preventDefault(); const v = $('svIn').value.trim(); if (!v) return; if (state.dms[cur]) { state.dms[cur].push({ from: 'me', text: v }); renderDms(); } $('svIn').value = ''; showToast('Ответ отправлен в личные сообщения'); });
      $('scCancel').onclick = () => $('sc').classList.remove('open');
      $('sc').addEventListener('click', (e) => { if (e.target === $('sc')) $('sc').classList.remove('open'); });
      $('scGo').onclick = () => {
        const t = $('scText').value.trim(); if (!t) return;
        stories.me.push({ t, poll: $('scPoll').checked ? { y: 0, n: 0 } : null, g: Math.floor(Math.random() * 4), ts: Date.now() });
        delete seen.me; $('sc').classList.remove('open'); strip(); save(); showToast('Сторис опубликована на 24 часа');
      };
      document.addEventListener('keydown', (e) => { if (!$('sv').classList.contains('open')) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });

      // reposts
      document.addEventListener('click', (e) => {
        const b = e.target.closest('[data-action="repost"]'); if (!b) return; e.stopPropagation();
        const p = state.posts.find((x) => x.id == b.dataset.postId); p.reposted = !p.reposted; p.reposts = Math.max(0, (p.reposts || 0) + (p.reposted ? 1 : -1));
        renderFeed(); if (p.reposted) { notes.unshift('Вы сделали репост поста ' + getAuthor(p.author).name); showToast('Репост добавлен в ваш поток'); }
      }, true);

      // notifications
      const bell = () => { $('bellPop').innerHTML = notes.map((n) => `<div>${escapeHtml(n)}</div>`).join(''); };
      $('bellBtn').onclick = (e) => { e.stopPropagation(); bell(); $('bellPop').classList.toggle('open'); $('bellN').style.display = 'none'; };
      document.addEventListener('click', () => $('bellPop').classList.remove('open'));

      // AI (живой через Claude, с локальным запасным вариантом)
      document.addEventListener('click', async (e) => {
        if (!e.target.closest('#aiRunBtn')) return; e.stopPropagation(); e.preventDefault();
        const mode = state.aiMode, raw = $('aiInput').value, txt = raw.trim() || state.posts[0].text, out = $('aiOutput'); out.textContent = 'Думаю…';
        try {
          const sm = window.claude && await claude.use('sample'); if (!sm) throw 0;
          const task = { summary: 'Сделай краткую сводку спора в 3 предложениях', counter: 'Дай самый сильный контраргумент в 3-4 предложениях, без токсичности', fork: 'Построй развилку исходов: Ветка А и Ветка Б, по 2 предложения каждая' }[mode];
          const r = await sm('Ты ИИ соцсети VERVE, платформы для честных споров. Отвечай по-русски, без markdown. ' + task + '. Тезис: ' + txt, { cache: false, modelTier: 'quick' });
          out.textContent = r.text;
        } catch (err) { out.textContent = buildAiResponse(mode, raw); }
      }, true);

      // голосовой ввод
      (async () => {
        try {
          const d = window.claude && await claude.use('dictation'); if (!d) return;
          const m = $('micBtn'); m.style.display = ''; let on = false;
          d.onFinal(({ text }) => { const t = $('postText'); t.value = (t.value + ' ' + text).trim(); t.dispatchEvent(new Event('input')); });
          d.onState(({ state: s }) => { on = s === 'listening'; m.textContent = on ? '⏺ Слушаю…' : '🎙 Голос'; });
          m.onclick = () => { on ? d.stop() : d.start().catch(() => {}); };
        } catch (e) {}
      })();

      // мобильная навигация
      $('bnav').addEventListener('click', (e) => {
        const n = e.target.closest('[data-n]'); if (!n) return; const k = n.dataset.n, rr = document.querySelector('.rail-right');
        rr.classList.toggle('sheet', k === 'ai'); if (k === 'ai') return;
        if (k === 'feed') document.querySelector('[data-mode="all"]').click();
        if (k === 'reels') document.querySelector('[data-mode="reels"]').click();
        if (k === 'new') { window.scrollTo({ top: 0, behavior: 'smooth' }); $('postText').focus(); }
        if (k === 'story') compose();
      });
      strip();
    })();

    // ===== VERVE v3: темы, приветствие, палитра команд, ИИ-усиление =====
    (function () {
      const THEMES = [['', 'Лаванда'], ['sunset', 'Закат'], ['night', 'Ночная фиалка']];
      let ti = 0;
      try { ti = Math.max(0, THEMES.findIndex((t) => t[0] === localStorage.getItem('verve.theme'))); } catch (e) {}
      const setTheme = (i) => { ti = i % 3; const t = THEMES[ti][0]; t ? document.documentElement.setAttribute('data-theme', t) : document.documentElement.removeAttribute('data-theme'); try { localStorage.setItem('verve.theme', t); } catch (e) {} };
      const cycle = () => { setTheme(ti + 1); showToast('Тема: ' + THEMES[ti][1]); };
      setTheme(ti);
      const tb = document.createElement('button'); tb.id = 'themeBtn'; tb.textContent = '🎨'; tb.title = 'Сменить тему'; tb.onclick = cycle;
      document.querySelector('.bell-wrap').before(tb);
      const sp = document.createElement('div'); sp.id = 'sp'; document.body.append(sp);
      addEventListener('scroll', () => { sp.style.width = (scrollY / Math.max(1, document.body.scrollHeight - innerHeight) * 100) + '%'; });

      // серия дней
      let streak = 1;
      try {
        const today = new Date().toISOString().slice(0, 10), d = JSON.parse(localStorage.getItem('verve.streak') || 'null');
        if (d) { const gap = Math.round((new Date(today) - new Date(d.d)) / 864e5); streak = gap === 0 ? d.n : gap === 1 ? d.n + 1 : 1; }
        localStorage.setItem('verve.streak', JSON.stringify({ d: today, n: streak }));
      } catch (e) {}
      const hr = new Date().getHours(), gr = hr < 5 ? 'Доброй ночи' : hr < 12 ? 'Доброе утро' : hr < 18 ? 'Добрый день' : 'Добрый вечер';
      const hot = state.posts.filter((p) => p.boiling).length, sparks = state.posts.reduce((a, p) => a + p.sparks, 0);
      const hero = document.createElement('section'); hero.className = 'hero';
      hero.innerHTML = `<h2>${gr}, ${escapeHtml(state.user.name.split(' ')[0])}</h2><p>В потоке сейчас спорят о том, что действительно важно.</p><div class="hero-row"><span>🔥 ${hot} точка кипения</span><span>✦ ${sparks} искр в потоке</span><span>🌱 серия: ${streak} дн.</span><span>⌘K — быстрые действия</span></div>`;
      $('storyStrip').before(hero);
      const chips = document.createElement('div'); chips.className = 'chips';
      chips.innerHTML = ['консенсус', 'архитектура', 'ИИ', 'сырое', 'клиент'].map((t) => `<button class="chip" data-chip="${t}">#${t}</button>`).join('');
      $('storyStrip').after(chips);
      chips.addEventListener('click', (e) => {
        const c = e.target.closest('[data-chip]'); if (!c) return; const on = c.classList.contains('on');
        chips.querySelectorAll('.chip').forEach((x) => x.classList.remove('on')); if (!on) c.classList.add('on');
        $('searchInput').value = on ? '' : c.dataset.chip; $('searchInput').dispatchEvent(new Event('input'));
      });

      // искры при лайке
      document.addEventListener('click', (e) => {
        const b = e.target.closest('[data-action="spark"]'); if (!b) return; const r = b.getBoundingClientRect();
        for (let i = 0; i < 7; i++) {
          const n = document.createElement('span'); n.className = 'pop'; n.textContent = '✦';
          n.style.left = r.left + 10 + 'px'; n.style.top = r.top + 'px';
          n.style.setProperty('--dx', (Math.random() * 90 - 45) + 'px'); n.style.setProperty('--dy', -(30 + Math.random() * 60) + 'px');
          document.body.append(n); setTimeout(() => n.remove(), 850);
        }
      }, true);

      // ИИ усиливает пост
      const ai = document.createElement('button'); ai.className = 'tool-btn'; ai.textContent = '✨ Усилить'; ai.type = 'button';
      $('toggleForkBtn').after(ai);
      ai.onclick = async () => {
        const t = $('postText'), v = t.value.trim(); if (!v) return showToast('Сначала напишите мысль');
        ai.textContent = '✨ Думаю…';
        try {
          const sm = window.claude && await claude.use('sample'); if (!sm) throw 0;
          const r = await sm('Перепиши тезис для соцсети VERVE: короче, острее и яснее, сохрани смысл, без токсичности, максимум 400 символов, по-русски, верни только текст: ' + v, { cache: false, modelTier: 'quick' });
          t.value = r.text.trim().slice(0, 600); t.dispatchEvent(new Event('input'));
        } catch (e) { showToast('ИИ сейчас недоступен'); }
        ai.textContent = '✨ Усилить';
      };

      // палитра команд
      const ck = document.createElement('div'); ck.className = 'ck';
      ck.innerHTML = '<div class="ck-box"><input id="ckIn" placeholder="Что сделать?" autocomplete="off"/><div id="ckList" style="display:block;padding:0"></div></div>'; document.body.append(ck);
      const click = (q) => () => document.querySelector(q).click();
      const ACT = [['Новый пост', 'написать', () => { scrollTo({ top: 0, behavior: 'smooth' }); $('postText').focus(); }], ['Новая сторис', 'сторис', () => $('stAdd').click()], ['Рилсы', 'вкладка', click('[data-mode="reels"]')], ['Весь поток', 'вкладка', click('[data-mode="all"]')], ['Точки кипения', 'вкладка', click('[data-mode="boiling"]')], ['Вилки исходов', 'вкладка', click('[data-mode="forks"]')], ['Турбулентность', 'режим', click('#turbulenceToggle')], ['Анти-эхокамера', 'режим', click('#antiEchoToggle')], ['Спросить ИИ', 'панель', () => $('aiInput').focus()], ['Сменить тему', 'вид', cycle]];
      let sel = 0, list = ACT;
      const draw = () => { $('ckList').innerHTML = list.map((a, i) => `<div class="${i === sel ? 'on' : ''}" data-i="${i}">${a[0]}<small>${a[1]}</small></div>`).join(''); };
      const run = (i) => { const a = list[i]; if (!a) return; ck.classList.remove('open'); a[2](); };
      const openCk = () => { sel = 0; list = ACT; $('ckIn').value = ''; draw(); ck.classList.add('open'); $('ckIn').focus(); };
      $('ckIn').addEventListener('input', () => { const q = $('ckIn').value.toLowerCase(); list = ACT.filter((a) => a[0].toLowerCase().includes(q)); sel = 0; draw(); });
      $('ckIn').addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') sel = Math.min(list.length - 1, sel + 1); else if (e.key === 'ArrowUp') sel = Math.max(0, sel - 1); else if (e.key === 'Enter') return run(sel); else if (e.key === 'Escape') return ck.classList.remove('open'); else return;
        e.preventDefault(); draw();
      });
      $('ckList').addEventListener('click', (e) => { const r = e.target.closest('[data-i]'); if (r) run(+r.dataset.i); });
      ck.addEventListener('click', (e) => { if (e.target === ck) ck.classList.remove('open'); });
      addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCk(); } });
    })();

    // ===== VERVE v4: рилсы с видео, ИИ-лист, карта ветки, тон =====
    (function () {
      const mk = (id, html) => { const d = document.createElement('div'); d.className = 'sv'; d.id = id; d.innerHTML = html; d.addEventListener('click', (e) => { if (e.target === d) d.classList.remove('open'); }); document.body.append(d); return d; };
      const award = (id, txt) => { try { const k = 'verve.aw.' + id; if (localStorage.getItem(k)) return; localStorage.setItem(k, 1); setTimeout(() => showToast('🏅 Достижение: ' + txt), 1800); } catch (e) {} };

      // --- создание рилса ---
      const rm = mk('rcModal', '<div class="sc-card"><h3>Новый рилс</h3><input type="file" id="rcFile" accept="video/*"/><textarea id="rcText" maxlength="160" placeholder="Подпись или тезис. Видео не обязательно: будет текстовый рилс."></textarea><div class="sc-row"><button class="small-btn" id="rcCancel">Отмена</button><button class="pub-btn" id="rcGo">Опубликовать</button></div></div>');
      const openRc = () => { $('rcFile').value = ''; $('rcText').value = ''; rm.classList.add('open'); };
      $('rcCancel').onclick = () => rm.classList.remove('open');
      const goReels = () => { document.querySelector('[data-mode="reels"]').click(); };
      $('rcGo').onclick = () => {
        const f = $('rcFile').files[0], t = $('rcText').value.trim(); if (!f && !t) return showToast('Добавьте видео или текст');
        state.reels.unshift({ id: 'u' + Date.now(), author: 'me', postId: state.posts[0].id, tag: f ? 'видео · вы' : 'тезис · вы', quote: t || 'Ваш рилс', note: 'Только что опубликовано', progress: 0, likes: 0, liked: false, reposts: 0, reposted: false, saved: false, video: f ? URL.createObjectURL(f) : '' });
        state.activeReelIdx = 0; rm.classList.remove('open'); goReels(); setTimeout(() => { state.activeReelIdx = 0; renderReels(); }, 0);
        showToast('Рилс опубликован'); award('reel', 'Первый рилс');
      };
      const vb = document.createElement('button'); vb.className = 'vbtn'; vb.textContent = '🎬 Рилс'; vb.onclick = openRc;
      $('themeBtn').before(vb);
      const cb = document.createElement('button'); cb.className = 'tool-btn'; cb.type = 'button'; cb.textContent = '🎬 Рилс'; cb.onclick = openRc; $('toggleForkBtn').after(cb);

      // --- видео в рилсах ---
      const orig = renderReels;
      renderReels = function () {
        orig.apply(this, arguments);
        const vids = [];
        document.querySelectorAll('.reel-slide').forEach((sl, i) => {
          const r = state.reels[i]; if (!r) return;
          const g = sl.querySelector('.reel-nav-group'); if (g) { const a = document.createElement('button'); a.className = 'reel-add'; a.textContent = '＋ Рилс'; a.onclick = openRc; g.prepend(a); }
          if (!r.video) return;
          sl.classList.add('hasv');
          sl.insertAdjacentHTML('afterbegin', `<video class="reel-vid" src="${r.video}" muted loop playsinline></video><div class="reel-shade"></div>`);
          const v = sl.querySelector('video'); vids.push(v); v.onclick = () => { v.muted = !v.muted; showToast(v.muted ? 'Звук выключен' : 'Звук включён'); };
        });
        if (vids.length && 'IntersectionObserver' in window) { const io = new IntersectionObserver((es) => es.forEach((en) => en.isIntersecting ? en.target.play().catch(() => {}) : en.target.pause()), { threshold: .6 }); vids.forEach((v) => io.observe(v)); }
      };

      // --- ИИ-лист поста ---
      let cp = null;
      const sh = mk('aiSheet', '<div class="sc-card" style="max-height:86vh;overflow:auto"><h3>✨ ИИ над постом</h3><div class="sh-btns"><button class="small-btn" data-k="facts">🔎 Факты</button><button class="small-btn" data-k="digest">⏱ Что пропустил</button><button class="small-btn" data-k="counter">⚔ Контраргумент</button><button class="small-btn" data-k="map">🗺 Карта ветки</button><button class="small-btn" data-k="reel">🎬 Сделать рилс</button></div><div class="sh-out" id="shOut">Выберите действие.</div></div>');
      document.addEventListener('click', (e) => { const b = e.target.closest('[data-action="ai-sheet"]'); if (!b) return; e.stopPropagation(); cp = state.posts.find((x) => x.id == b.dataset.postId); $('shOut').textContent = 'Выберите действие.'; sh.classList.add('open'); }, true);
      const Q = { facts: 'Выдели 2-3 проверяемых утверждения и скажи, что известно, а что спорно. Коротко.', digest: 'Перескажи ветку в 3 коротких пунктах: кто с чем спорит и об чём уже согласились.', counter: 'Дай самый сильный контраргумент в 3-4 предложениях, без токсичности.' };
      sh.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-k]'); if (!b || !cp) return; const k = b.dataset.k, o = $('shOut');
        if (k === 'map') {
          const A = (n) => escapeHtml(getAuthor(n).name);
          o.innerHTML = `<div class="mp">● ${A(cp.author)}: ${escapeHtml(cp.text.slice(0, 80))}…</div>` + cp.replies.map((r) => `<div class="mp ${r.dispute ? 'd' : 'a'}" style="margin-left:${r.nested ? 36 : 16}px">${r.dispute ? '⚡ спор' : '✓ согласие'} · ${A(r.author)}: ${escapeHtml(r.text.slice(0, 90))}</div>`).join('') + (cp.forks ? cp.forks.map((f) => `<div class="mp" style="margin-left:16px">⑂ ${escapeHtml(f.label)}: ${escapeHtml(f.title)} · ${escapeHtml(f.share)}</div>`).join('') : '');
          return;
        }
        if (k === 'reel') { state.reels.unshift({ id: 'p' + Date.now(), author: cp.author, postId: cp.id, tag: 'тезис · 0:20', quote: cp.text.slice(0, 150), note: 'Рилс, собранный из поста', progress: 0, likes: 0, liked: false, reposts: 0, reposted: false, saved: false }); sh.classList.remove('open'); state.activeReelIdx = 0; goReels(); setTimeout(() => { state.activeReelIdx = 0; renderReels(); }, 0); award('rp', 'Пост превращён в рилс'); return showToast('Рилс создан из поста'); }
        o.textContent = 'Думаю…';
        try {
          const sm = window.claude && await claude.use('sample'); if (!sm) throw 0;
          const th = cp.text + '\n' + cp.replies.map((r) => getAuthor(r.author).name + ': ' + r.text).join('\n');
          const r = await sm('Ты ИИ соцсети VERVE. Отвечай по-русски, без markdown. ' + Q[k] + '\nПост и ветка:\n' + th, { cache: false, modelTier: 'quick' });
          o.textContent = r.text; award('ai', 'Первый разбор с ИИ');
        } catch (err) { o.textContent = 'ИИ сейчас недоступен. Сводка: ' + cp.summary; }
      });

      // --- мягкий фильтр тона ---
      let warned = '';
      document.addEventListener('click', (e) => {
        if (!e.target.closest('#publishBtn')) return; const t = $('postText').value;
        if (/идиот|тупой|дурак|заткнись|ничего не понимаешь/i.test(t) && warned !== t) { e.stopPropagation(); e.preventDefault(); warned = t; showToast('🕊 Звучит как удар по человеку. Спорьте с тезисом: нажмите «✨ Усилить» или опубликуйте ещё раз'); }
      }, true);
    })();

    renderUserBadges();
    renderSpaces();
    renderFeed();
    renderBoilingSidebar();
    renderRoom();
    renderDms();

(function () {
  const SVG = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="2.5" width="19" height="19" rx="5"/><path d="M2.5 8.5h19M8 2.5l3.5 6M14 2.5l3.5 6"/><path d="M10.5 12.2l5.3 3.1-5.3 3.1z" fill="currentColor"/></svg>';
  const HUES = [268, 305, 222, 335], esc = escapeHtml, followed = {};
  let muted = true, active = -1, paused = false, raf = 0, io = null;
  const rl = document.createElement('div'); rl.className = 'rl'; rl.id = 'rl';
  rl.innerHTML = '<div class="rl-wrap"><div class="rl-top"><span>Рилсы</span><span><button id="rlAdd" title="Новый рилс">＋</button><button id="rlMute">🔇</button><button id="rlX">✕</button></span></div><div class="rl-scroll" id="rlScroll"></div><div class="rl-cm" id="rlCm"></div></div>';
  document.body.append(rl);
  const sc = () => $('rlScroll'), slide = (i) => sc().children[i], post = (r) => state.posts.find((x) => x.id == r.postId) || state.posts[0];
  function paint(c, t, h) {
    const x = c.getContext('2d'), w = c.width, H = c.height; x.fillStyle = `hsl(${h},55%,16%)`; x.fillRect(0, 0, w, H);
    for (let i = 0; i < 4; i++) {
      const px = w * (.5 + .45 * Math.sin(t / 1800 + i * 1.7 + h)), py = H * (.5 + .45 * Math.cos(t / 2300 + i * 2.1)), r = w * (.75 + .25 * Math.sin(t / 1500 + i));
      const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `hsla(${(h + i * 38) % 360},85%,62%,.8)`); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(0, 0, w, H);
    }
  }
  function render() {
    sc().innerHTML = state.reels.map((r, i) => {
      const a = getAuthor(r.author);
      return `<section class="rl-s" data-i="${i}">${r.video ? `<video class="rl-c" src="${r.video}" loop playsinline muted></video>` : '<canvas class="rl-c" width="240" height="426"></canvas>'}<div class="rl-sh"></div><div class="rl-t"></div><div class="rl-heart">❤</div><div class="rl-pause">▶</div>
<div class="rl-side"><button data-a="like" class="${r.liked ? 'on' : ''}">❤<small>${r.likes}</small></button><button data-a="cm">💬<small>${post(r).replies.length}</small></button><button data-a="share">➤<small>${r.reposts}</small></button><button data-a="save" class="${r.saved ? 'on' : ''}">🔖</button></div>
<div class="rl-meta"><div class="rl-who"><span class="av sm" style="background:${a.color}">${initials(a.name)}</span><b>${esc(a.handle)}</b><button data-a="follow">${followed[r.author] ? 'Подписан' : 'Подписаться'}</button></div><p>${esc(r.video ? r.quote : r.note)}</p><small>♪ ${esc(r.tag)} · оригинальный звук</small></div><div class="rl-bar"><i></i></div></section>`;
    }).join('');
    if (io) io.disconnect();
    io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) activate(+en.target.dataset.i); }), { root: sc(), threshold: .65 });
    [...sc().children].forEach((s) => io.observe(s));
  }
  function activate(i) {
    if (i === active) return; const p = slide(active); if (p) { p.classList.remove('ps'); const v = p.querySelector('video'); if (v) v.pause(); }
    active = i; paused = false; run();
  }
  function run() {
    cancelAnimationFrame(raf); const s = slide(active), r = state.reels[active]; if (!s) return;
    const c = s.querySelector('.rl-c'), bar = s.querySelector('.rl-bar i'), t = s.querySelector('.rl-t');
    if (c.tagName === 'VIDEO') { c.muted = muted; c.currentTime = 0; c.play().catch(() => {}); const f = () => { bar.style.width = (c.currentTime / (c.duration || 1) * 100) + '%'; raf = requestAnimationFrame(f); }; return f(); }
    let el = 0, last = performance.now(); const words = r.quote.split(' ');
    const f = (now) => { if (!paused) el += now - last; last = now; const p = (el % 9000) / 9000; paint(c, el, HUES[active % 4]); bar.style.width = p * 100 + '%'; t.textContent = words.slice(0, Math.min(words.length, Math.ceil(p * words.length * 1.6))).join(' '); raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
  }
  function setPaused(b) { paused = b; const s = slide(active); if (!s) return; s.classList.toggle('ps', b); const v = s.querySelector('video'); if (v) b ? v.pause() : v.play().catch(() => {}); }
  function like(i, s, dbl) {
    const r = state.reels[i], h = s.querySelector('.rl-heart'); if (!(dbl && r.liked)) { r.liked = !r.liked; r.likes += r.liked ? 1 : -1; }
    const b = s.querySelector('[data-a="like"]'); b.className = r.liked ? 'on' : ''; b.querySelector('small').textContent = r.likes;
    if (r.liked) { h.classList.remove('go'); void h.offsetWidth; h.classList.add('go'); }
  }
  function openCm(i) {
    const r = state.reels[i], p = post(r), c = $('rlCm'); c.dataset.i = i;
    c.innerHTML = `<div class="cm-h"><b>Комментарии · ${p.replies.length}</b><button id="cmX">✕</button></div><div class="cm-l">${p.replies.map((x) => `<p><b>${esc(getAuthor(x.author).name)} · ${esc(x.time)}</b>${esc(x.text)}</p>`).join('') || '<p>Пока пусто. Напишите первым.</p>'}</div><form id="cmF"><input placeholder="Добавить комментарий…" autocomplete="off"/><button>→</button></form>`;
    c.classList.add('open');
  }
  $('rlCm').addEventListener('click', (e) => { if (e.target.id === 'cmX') $('rlCm').classList.remove('open'); });
  $('rlCm').addEventListener('submit', (e) => {
    e.preventDefault(); const i = +$('rlCm').dataset.i, inp = $('rlCm').querySelector('input'), v = inp.value.trim(); if (!v) return;
    post(state.reels[i]).replies.push({ id: Date.now(), author: 'me', time: 'сейчас', dispute: false, nested: false, text: v });
    openCm(i); const sm = slide(i).querySelector('[data-a="cm"] small'); sm.textContent = post(state.reels[i]).replies.length;
  });
  let lt = 0, tt;
  sc().addEventListener('click', (e) => {
    const s = e.target.closest('.rl-s'); if (!s) return; const i = +s.dataset.i, b = e.target.closest('[data-a]'), r = state.reels[i];
    if (b) {
      const a = b.dataset.a;
      if (a === 'like') like(i, s, false);
      else if (a === 'cm') openCm(i);
      else if (a === 'share') { r.reposts++; b.querySelector('small').textContent = r.reposts; showToast('Ссылка на рилс скопирована'); }
      else if (a === 'save') { r.saved = !r.saved; b.className = r.saved ? 'on' : ''; showToast(r.saved ? 'Сохранено' : 'Убрано из сохранённого'); }
      else if (a === 'follow') { followed[r.author] = !followed[r.author]; document.querySelectorAll('.rl-s').forEach((x, k) => { if (state.reels[k].author === r.author) x.querySelector('[data-a="follow"]').textContent = followed[r.author] ? 'Подписан' : 'Подписаться'; }); }
      return;
    }
    $('rlCm').classList.remove('open'); const now = Date.now();
    if (now - lt < 300) { clearTimeout(tt); lt = 0; like(i, s, true); } else { lt = now; tt = setTimeout(() => setPaused(!paused), 300); }
  });
  function openRl(i) { render(); rl.classList.add('open'); document.body.style.overflow = 'hidden'; active = -1; sc().scrollTop = (i || 0) * sc().clientHeight; setTimeout(() => activate(i || 0), 60); }
  function closeRl() { rl.classList.remove('open'); document.body.style.overflow = ''; cancelAnimationFrame(raf); document.querySelectorAll('.rl-c').forEach((v) => v.pause && v.pause()); active = -1; }
  window.openRl = openRl;
  $('rlX').onclick = closeRl;
  $('rlAdd').onclick = () => { $('rcFile').value = ''; $('rcText').value = ''; $('rcModal').classList.add('open'); };
  $('rlMute').onclick = () => { muted = !muted; $('rlMute').textContent = muted ? '🔇' : '🔊'; const v = slide(active) && slide(active).querySelector('video'); if (v) v.muted = muted; showToast(muted ? 'Звук выключен' : 'Звук включён'); };
  addEventListener('keydown', (e) => {
    if (!rl.classList.contains('open') || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === 'Escape') return $('rlCm').classList.contains('open') ? $('rlCm').classList.remove('open') : closeRl();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sc().scrollBy({ top: (e.key === 'ArrowDown' ? 1 : -1) * sc().clientHeight, behavior: 'smooth' }); }
    else if (e.key === ' ') { e.preventDefault(); setPaused(!paused); } else if (e.key === 'm') $('rlMute').click(); else if (e.key === 'l' && slide(active)) like(active, slide(active), false);
  });
  // входы: иконка в шапке, вкладка, нижняя панель
  const rb = document.createElement('button'); rb.id = 'rlBtn'; rb.title = 'Рилсы'; rb.innerHTML = SVG; rb.onclick = () => openRl(0);
  (document.querySelector('.vbtn') || $('themeBtn')).before(rb);
  document.addEventListener('click', (e) => {
    if ((e.target.closest('.reel-icon-tab') && e.isTrusted) || e.target.closest('#bnav [data-n="reels"]')) { e.stopPropagation(); e.preventDefault(); openRl(0); }
  }, true);
  const un = state.reels.unshift; state.reels.unshift = function () { const n = un.apply(this, arguments); setTimeout(() => openRl(0), 80); return n; };
})();

(function () {
  const esc = escapeHtml, ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} };
  const vm = document.createElement('div'); vm.className = 'sv'; vm.id = 'vm';
  vm.innerHTML = '<div class="sc-card" style="max-height:88vh;overflow:auto"><h3 id="vmT"></h3><div id="vmB"></div><div class="sc-row" id="vmF"></div></div>';
  vm.onclick = (e) => { if (e.target === vm) vm.classList.remove('open'); }; document.body.append(vm);
  const M = (t, h, f) => { $('vmT').textContent = t; $('vmB').innerHTML = h; $('vmF').innerHTML = f || '<button class="small-btn" id="vmC">\u0417\u0430\u043a\u0440\u044b\u0442\u044c</button>'; vm.classList.add('open'); const c = $('vmC'); if (c) c.onclick = () => vm.classList.remove('open'); };
  const ask = async (q, fb) => { try { const sm = window.claude && await claude.use('sample'); if (!sm) throw 0; return (await sm(q, { cache: false, modelTier: 'quick' })).text; } catch (e) { return fb; } };
  const txt = (el, t) => { el.innerHTML = '<div class="sh-out"></div>'; el.firstChild.textContent = t; };

  // \u043f\u0440\u043e\u0444\u0438\u043b\u044c \u0441\u0434\u0432\u0438\u0433\u043e\u0432
  document.addEventListener('click', (e) => { if (e.target.closest('[data-action="shift"]')) ls('verve.mysh', (+ls('verve.mysh') || 0) + 1); }, true);
  function prof() {
    const mine = state.posts.filter((p) => p.author === 'me'), sh = mine.reduce((a, p) => a + p.shifts, 0), sp = mine.reduce((a, p) => a + p.sparks, 0), own = +ls('verve.mysh') || 0;
    const score = sh * 3 + sp + own * 2, lvl = score < 10 ? '\u041d\u043e\u0432\u0438\u0447\u043e\u043a \u0441\u043f\u043e\u0440\u0430' : score < 30 ? '\u0427\u0435\u0441\u0442\u043d\u044b\u0439 \u0441\u043f\u043e\u0440\u0449\u0438\u043a' : '\u041c\u0430\u0441\u0442\u0435\u0440 \u0441\u0434\u0432\u0438\u0433\u043e\u0432', nx = score < 10 ? 10 : score < 30 ? 30 : 100;
    const names = { reel: '\u041f\u0435\u0440\u0432\u044b\u0439 \u0440\u0438\u043b\u0441', rp: '\u041f\u043e\u0441\u0442 \u2192 \u0440\u0438\u043b\u0441', ai: '\u0420\u0430\u0437\u0431\u043e\u0440 \u0441 \u0418\u0418' }, ach = Object.keys(names).filter((k) => ls('verve.aw.' + k)).map((k) => names[k]);
    M('\u041f\u0440\u043e\u0444\u0438\u043b\u044c \u0441\u0434\u0432\u0438\u0433\u043e\u0432', `<div class="mp">\ud83d\udd01 \u0412\u044b \u0443\u0431\u0435\u0434\u0438\u043b\u0438 \u0434\u0440\u0443\u0433\u0438\u0445: <b>${sh}</b></div><div class="mp a">\ud83e\udde0 \u0412\u044b \u043f\u0435\u0440\u0435\u0434\u0443\u043c\u0430\u043b\u0438: <b>${own}</b></div><div class="mp">\u2726 \u0418\u0441\u043a\u0440: <b>${sp}</b> \u00b7 \u043f\u043e\u0441\u0442\u043e\u0432: <b>${mine.length}</b></div><div class="mp"><b>${lvl}</b> \u00b7 ${score}/${nx}<div style="height:6px;border-radius:9px;background:var(--surface-3);margin-top:6px"><i style="display:block;height:100%;width:${Math.min(100, score / nx * 100)}%;background:var(--grad);border-radius:9px"></i></div></div><div class="mp">\ud83c\udfc5 ${ach.length ? ach.join(', ') : '\u0414\u043e\u0441\u0442\u0438\u0436\u0435\u043d\u0438\u0439 \u043f\u043e\u043a\u0430 \u043d\u0435\u0442'}</div>`);
  }
  // \u0434\u0430\u0439\u0434\u0436\u0435\u0441\u0442
  async function digest() {
    M('\u0414\u0430\u0439\u0434\u0436\u0435\u0441\u0442 \u0434\u043d\u044f', '<div class="sh-out">\u0421\u043e\u0431\u0438\u0440\u0430\u044e\u2026</div>');
    const h = state.posts.find((p) => p.boiling) || state.posts[0];
    const base = state.posts.slice(0, 6).map((p) => `[${getAuthor(p.author).name}, ${p.sparks} \u0438\u0441\u043a\u0440, ${p.shifts} \u0441\u0434\u0432\u0438\u0433\u043e\u0432] ${p.text}`).join('\n');
    txt($('vmB'), await ask('\u0422\u044b \u0440\u0435\u0434\u0430\u043a\u0442\u043e\u0440 VERVE. \u0421\u0434\u0435\u043b\u0430\u0439 \u0432\u0435\u0447\u0435\u0440\u043d\u0438\u0439 \u0434\u0430\u0439\u0434\u0436\u0435\u0441\u0442 \u043f\u043e-\u0440\u0443\u0441\u0441\u043a\u0438 \u0431\u0435\u0437 markdown: 1) \u0441\u0430\u043c\u044b\u0439 \u0433\u043e\u0440\u044f\u0447\u0438\u0439 \u0441\u043f\u043e\u0440 2) \u043a\u0442\u043e \u0447\u0442\u043e \u0438\u0437\u043c\u0435\u043d\u0438\u043b 3) \u0447\u0442\u043e \u043f\u0440\u043e\u0447\u0438\u0442\u0430\u0442\u044c. \u0414\u043e 120 \u0441\u043b\u043e\u0432.\n' + base, '\u0421\u0430\u043c\u044b\u0439 \u0433\u043e\u0440\u044f\u0447\u0438\u0439 \u0441\u043f\u043e\u0440: ' + h.text + '\n\n' + h.summary));
  }
  // \u0438\u0434\u0435\u0438 \u0441 \u043f\u043e\u0438\u0441\u043a\u043e\u043c \u043f\u043e \u0441\u043c\u044b\u0441\u043b\u0443
  function ideas() {
    M('\u0421\u043e\u0445\u0440\u0430\u043d\u0451\u043d\u043d\u044b\u0435 \u0438\u0434\u0435\u0438', '<input id="idQ" placeholder="\u041d\u0430\u0439\u0442\u0438 \u043f\u043e \u0441\u043c\u044b\u0441\u043b\u0443 \u0438 \u043d\u0430\u0436\u0430\u0442\u044c Enter\u2026" style="width:100%;height:42px;padding:0 14px;border-radius:12px;background:var(--surface-2);border:1px solid var(--border)"><div id="idR"></div>');
    const items = () => [...state.posts.filter((p) => p.saved).map((p) => ({ t: p.text, a: getAuthor(p.author).name })), ...state.reels.filter((r) => r.saved).map((r) => ({ t: r.quote, a: '\u0440\u0438\u043b\u0441 \u00b7 ' + getAuthor(r.author).name }))];
    const show = (l) => { $('idR').innerHTML = l.map((x) => `<div class="mp"><b>${esc(x.a)}</b><br>${esc(x.t)}</div>`).join('') || '<div class="mp">\u041d\u0438\u0447\u0435\u0433\u043e \u043d\u0435\u0442. \u041d\u0430\u0436\u043c\u0438\u0442\u0435 \u00ab\u0441\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c\u00bb \u043d\u0430 \u043f\u043e\u0441\u0442\u0435 \u0438\u043b\u0438 \u0440\u0438\u043b\u0441\u0435.</div>'; };
    show(items());
    $('idQ').addEventListener('keydown', async (e) => {
      if (e.key !== 'Enter') return; const q = e.target.value.trim(), all = items(); if (!q) return show(all);
      $('idR').innerHTML = '<div class="mp">\u0418\u0449\u0443 \u043f\u043e \u0441\u043c\u044b\u0441\u043b\u0443\u2026</div>';
      const r = await ask('\u0417\u0430\u043f\u0440\u043e\u0441: "' + q + '". \u0412\u0435\u0440\u043d\u0438 \u0442\u043e\u043b\u044c\u043a\u043e \u043d\u043e\u043c\u0435\u0440\u0430 \u043f\u043e\u0434\u0445\u043e\u0434\u044f\u0449\u0438\u0445 \u043f\u043e \u0441\u043c\u044b\u0441\u043b\u0443 \u043f\u0443\u043d\u043a\u0442\u043e\u0432 \u0447\u0435\u0440\u0435\u0437 \u0437\u0430\u043f\u044f\u0442\u0443\u044e.\n' + all.map((x, i) => i + ': ' + x.t).join('\n'), null);
      if (r === null) return show(all.filter((x) => x.t.toLowerCase().includes(q.toLowerCase())));
      const ids = (r.match(/\d+/g) || []).map(Number); show(all.filter((_, i) => ids.includes(i)));
    });
  }
  const hr = document.querySelector('.hero-row');
  if (hr) [['profOpen', '\ud83e\udded \u041f\u0440\u043e\u0444\u0438\u043b\u044c \u0441\u0434\u0432\u0438\u0433\u043e\u0432', prof], ['digOpen', '\ud83d\udcf0 \u0414\u0430\u0439\u0434\u0436\u0435\u0441\u0442 \u0434\u043d\u044f', digest], ['ideaOpen', '\ud83d\udd16 \u0418\u0434\u0435\u0438', ideas]].forEach(([id, t, f]) => { const sp = document.createElement('span'); sp.id = id; sp.textContent = t; sp.onclick = f; hr.append(sp); });

  // \u0440\u0435\u0436\u0438\u043c \u00ab\u043e\u0441\u0442\u044b\u0442\u044c\u00bb
  document.addEventListener('submit', (e) => {
    const f = e.target.closest && e.target.closest('[data-reply-form]'); if (!f || f._ok) return;
    const p = state.posts.find((x) => x.id == f.dataset.replyForm); if (!p || !p.boiling) return;
    e.preventDefault(); e.stopPropagation(); const last = [...p.replies].reverse().find((r) => r.dispute) || p.replies[p.replies.length - 1]; let n = 10;
    M('\u041e\u0441\u0442\u044b\u043d\u044c\u0442\u0435 10 \u0441\u0435\u043a\u0443\u043d\u0434', '<div class="mp d">' + (last ? esc(getAuthor(last.author).name) + ': ' + esc(last.text) : '\u041f\u0435\u0440\u0435\u0447\u0438\u0442\u0430\u0439\u0442\u0435 \u0442\u0435\u0437\u0438\u0441.') + '</div><p style="font-size:13px;color:var(--ink-2)">\u0413\u043e\u0440\u044f\u0447\u0430\u044f \u0432\u0435\u0442\u043a\u0430. \u041e\u0442\u0432\u0435\u0447\u0430\u0439\u0442\u0435 \u043d\u0430 \u0442\u0435\u0437\u0438\u0441, \u0430 \u043d\u0435 \u043d\u0430 \u0447\u0435\u043b\u043e\u0432\u0435\u043a\u0430.</p>', '<button class="small-btn" id="vmC">\u041e\u0442\u043c\u0435\u043d\u0430</button><button class="pub-btn" id="vmGo" disabled>\u041f\u043e\u0434\u043e\u0436\u0434\u0438\u0442\u0435 10</button>');
    const t = setInterval(() => { n--; const g = $('vmGo'); if (!g) return clearInterval(t); if (n <= 0) { clearInterval(t); g.disabled = false; g.textContent = '\u041e\u0442\u043f\u0440\u0430\u0432\u0438\u0442\u044c'; } else g.textContent = '\u041f\u043e\u0434\u043e\u0436\u0434\u0438\u0442\u0435 ' + n; }, 1000);
    $('vmGo').onclick = () => { vm.classList.remove('open'); f._ok = true; f.requestSubmit(); };
  }, true);

  // \u043b\u0435\u043d\u0442\u0430-\u043f\u043e\u043b\u0437\u0443\u043d\u043a\u0438
  const mix = { spor: 1, code: 1, raw: 1 };
  const pn = document.createElement('div'); pn.className = 'side-panel';
  pn.innerHTML = '<div class="panel-head"><span>\u041c\u043e\u044f \u043b\u0435\u043d\u0442\u0430</span></div>' + [['spor', '\u0421\u043f\u043e\u0440\u044b'], ['code', '\u041a\u043e\u0434'], ['raw', '\u0421\u044b\u0440\u044b\u0435 \u043c\u044b\u0441\u043b\u0438']].map(([k, n]) => `<label class="mixr"><span>${n}</span><input type="range" min="0" max="2" value="1" data-mx="${k}"></label>`).join('') + '<span class="toggle-sub">0 \u0441\u043a\u0440\u044b\u0442\u044c \u00b7 1 \u043e\u0431\u044b\u0447\u043d\u043e \u00b7 2 \u0432\u044b\u0448\u0435 \u0432 \u043b\u0435\u043d\u0442\u0435</span>';
  document.querySelector('.rail-left').append(pn);
  const rf = renderFeed;
  renderFeed = function () {
    rf.apply(this, arguments); const fl = $('feedList'), fx = /flex|grid/.test(getComputedStyle(fl).display);
    fl.querySelectorAll('[data-post-id]:not(button)').forEach((c) => {
      const p = state.posts.find((x) => x.id == c.dataset.postId); if (!p) return; const t = [];
      if (p.boiling || p.replies.some((r) => r.dispute)) t.push('spor'); if (p.code) t.push('code'); if (p.raw) t.push('raw');
      c.style.display = t.some((k) => mix[k] === 0) ? 'none' : ''; if (fx) c.style.order = -t.filter((k) => mix[k] === 2).length;
    });
  };
  pn.addEventListener('input', (e) => { const k = e.target.dataset.mx; if (k) { mix[k] = +e.target.value; renderFeed(); } });

  // \u0442\u0440\u0435\u0434-\u043c\u0430\u0441\u0442\u0435\u0440
  const tb = document.createElement('button'); tb.className = 'tool-btn'; tb.type = 'button'; tb.textContent = '\ud83e\uddf5 \u0422\u0440\u0435\u0434'; $('toggleForkBtn').after(tb);
  tb.onclick = () => {
    const v = $('postText').value.trim(); if (v.length < 160) return showToast('\u0414\u043b\u044f \u0442\u0440\u0435\u0434\u0430 \u043d\u0443\u0436\u043d\u043e \u0442\u0435\u043a\u0441\u0442\u0430 \u043f\u043e\u0431\u043e\u043b\u044c\u0448\u0435 (\u043e\u0442 160 \u0441\u0438\u043c\u0432\u043e\u043b\u043e\u0432)');
    const parts = []; let cur = ''; (v.match(/[^.!?]+[.!?]*\s*/g) || [v]).forEach((s) => { if ((cur + s).length > 170 && cur) { parts.push(cur.trim()); cur = s; } else cur += s; }); if (cur.trim()) parts.push(cur.trim());
    const n = parts.length; state.posts.unshift({ id: Date.now(), author: 'me', space: 'all', time: '\u0442\u043e\u043b\u044c\u043a\u043e \u0447\u0442\u043e', raw: false, boiling: false, heatDeg: '40\u00b0', saved: false, text: '\ud83e\uddf5 1/' + n + ' ' + parts[0], forks: null, summary: '\u0422\u0440\u0435\u0434 \u0438\u0437 ' + n + ' \u0447\u0430\u0441\u0442\u0435\u0439.', sparks: 0, sparked: false, shifts: 0, checked: 0, openThread: true, replies: parts.slice(1).map((t, i) => ({ id: Date.now() + i + 1, author: 'me', time: '\u0441\u0435\u0439\u0447\u0430\u0441', dispute: false, nested: false, text: (i + 2) + '/' + n + ' ' + t })) });
    $('postText').value = ''; $('postText').dispatchEvent(new Event('input')); renderFeed(); showToast('\u0422\u0440\u0435\u0434 \u0438\u0437 ' + n + ' \u0447\u0430\u0441\u0442\u0435\u0439 \u043e\u043f\u0443\u0431\u043b\u0438\u043a\u043e\u0432\u0430\u043d');
  };

  // \u043e\u0431\u0449\u0430\u044f \u043b\u0435\u043d\u0442\u0430 \u0434\u043b\u044f \u0432\u0441\u0435\u0445, \u043a\u0442\u043e \u043e\u0442\u043a\u0440\u044b\u043b \u0441\u0441\u044b\u043b\u043a\u0443
  (async () => {
    try {
      const db = window.claude && await claude.use('db'), user = window.claude && await claude.use('user'); if (!db || !user) return;
      const me = await user.me(), uid = me.id || 'guest', col = db.collection('feed');
      document.addEventListener('click', (e) => {
        if (!e.target.closest('#publishBtn')) return;
        setTimeout(() => { const p = state.posts[0]; if (p && p.author === 'me' && !p.rid) { p.rid = 'r' + Date.now() + Math.random().toString(36).slice(2, 6); col.doc(p.rid).set({ rid: p.rid, uid, ts: Date.now(), text: p.text, code: p.code || '', raw: !!p.raw }).catch(() => {}); } }, 80);
      });
      col.orderBy('ts', 'desc').limit(40).onSnapshot(async (snap) => {
        const docs = snap.docs.map((d) => d.data()).filter((d) => d && d.rid && d.uid !== uid); if (!docs.length) return;
        const ps = await user.profiles([...new Set(docs.map((d) => d.uid))]); let add = 0;
        docs.forEach((d) => {
          const k = 'u_' + d.uid, pr = ps[d.uid] || {}; PEOPLE[k] = { name: pr.name || '\u0423\u0447\u0430\u0441\u0442\u043d\u0438\u043a', handle: '@' + (pr.name || 'user').toLowerCase().replace(/\s+/g, ''), color: pr.color || '#7a5af8', stance: 'center' };
          if (state.posts.some((p) => p.rid === d.rid)) return; add++;
          state.posts.push({ id: d.ts, rid: d.rid, author: k, space: 'all', time: '\u0432 \u043e\u0431\u0449\u0435\u0439 \u043b\u0435\u043d\u0442\u0435', raw: !!d.raw, boiling: false, heatDeg: '45\u00b0', saved: false, text: d.text, code: d.code || '', forks: null, summary: '', sparks: 0, sparked: false, shifts: 0, checked: 0, openThread: false, replies: [] });
        });
        if (add) { renderFeed(); showToast('\u041d\u043e\u0432\u044b\u0445 \u043f\u043e\u0441\u0442\u043e\u0432 \u0438\u0437 \u043e\u0431\u0449\u0435\u0439 \u043b\u0435\u043d\u0442\u044b: ' + add); }
      });
    } catch (e) {}
  })();
})();

(function () {
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} };
  const esc = escapeHtml, PROF = {}, FC = {}, slug = (n) => (String(n || 'user').toLowerCase().replace(/[^a-z0-9_]/g, '') || 'user');
  const FOL = new Set(JSON.parse(ls('verve.fol') || '[]'));
  let db = null, uid = null, cn = '', asked = false, followOnly = false;
  const og = getAuthor; getAuthor = function (k) { const a = og(k), o = PROF[k]; return o ? Object.assign({}, a, o) : a; };
  const am = $('authModal'), card = am.querySelector('.modal-card');

  function drawAcc() {
    const u = state.user;
    card.innerHTML = `<div class="modal-head"><h2 class="modal-title">\u0410\u043a\u043a\u0430\u0443\u043d\u0442</h2><button class="tool-btn" id="accX" aria-label="\u0417\u0430\u043a\u0440\u044b\u0442\u044c">\u2715</button></div>
<div class="mp ${uid ? 'a' : 'd'}">${uid ? '\u0412\u044b \u0432\u043e\u0448\u043b\u0438 \u0447\u0435\u0440\u0435\u0437 \u0430\u043a\u043a\u0430\u0443\u043d\u0442 Claude: <b>' + esc(cn) + '</b>. \u041f\u0440\u043e\u0444\u0438\u043b\u044c \u0441\u043e\u0445\u0440\u0430\u043d\u044f\u0435\u0442\u0441\u044f \u0432 \u043e\u0431\u0449\u0435\u0439 \u0431\u0430\u0437\u0435 \u0438 \u0432\u0438\u0434\u0435\u043d \u0434\u0440\u0443\u0433\u0438\u043c.' : '\u0412\u044b \u0433\u043e\u0441\u0442\u044c. \u0412\u043e\u0439\u0434\u0438\u0442\u0435 \u0432 claude.ai \u0438 \u043e\u0442\u043a\u0440\u043e\u0439\u0442\u0435 \u0441\u0441\u044b\u043b\u043a\u0443 \u0441\u043d\u043e\u0432\u0430, \u0447\u0442\u043e\u0431\u044b \u0441\u043e\u0437\u0434\u0430\u0442\u044c \u043e\u0431\u0449\u0438\u0439 \u043f\u0440\u043e\u0444\u0438\u043b\u044c. \u041f\u043e\u043a\u0430 \u0434\u0430\u043d\u043d\u044b\u0435 \u0442\u043e\u043b\u044c\u043a\u043e \u043d\u0430 \u044d\u0442\u043e\u043c \u0443\u0441\u0442\u0440\u043e\u0439\u0441\u0442\u0432\u0435.'}</div>
<div class="field-group"><label class="field-label" for="accName">\u0418\u043c\u044f</label><input class="field-input" id="accName" maxlength="40" value="${esc(u.name)}"></div>
<div class="field-group" style="margin-top:10px"><label class="field-label" for="accHandle">\u041d\u0438\u043a\u043d\u0435\u0439\u043c</label><input class="field-input" id="accHandle" maxlength="24" value="${esc(u.handle)}"></div>
<div class="field-group" style="margin-top:10px"><label class="field-label" for="accBio">\u041e \u0441\u0435\u0431\u0435</label><textarea class="field-input" id="accBio" rows="3" maxlength="160" style="height:auto;padding:10px 12px;resize:none">${esc(u.bio || '')}</textarea></div>
<div class="mp">\u041f\u043e\u0434\u043f\u0438\u0441\u043e\u043a: <b>${FOL.size}</b> \u00b7 \u043f\u043e\u0434\u043f\u0438\u0441\u0447\u0438\u043a\u043e\u0432: <b>${FC['u_' + uid] || 0}</b></div>
<button class="primary-btn" id="accSave" style="margin-top:12px">\u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c \u043f\u0440\u043e\u0444\u0438\u043b\u044c</button>`;
    $('accX').onclick = () => am.classList.remove('open'); $('accSave').onclick = saveProf;
  }
  function saveProf() {
    const name = $('accName').value.trim() || state.user.name; let h = ($('accHandle').value.trim().replace(/^@/, '').replace(/\s+/g, '') || slug(name)); h = '@' + h;
    Object.assign(state.user, { name, handle: h, bio: $('accBio').value.trim(), authed: true });
    ls('verve.prof', JSON.stringify({ name, handle: h, bio: state.user.bio }));
    if (db && uid) db.collection('profiles').doc(uid).set({ name, handle: h, bio: state.user.bio, color: state.user.color }).catch(() => showToast('\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0441\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c \u0432 \u043e\u0431\u0449\u0443\u044e \u0431\u0430\u0437\u0443'));
    renderUserBadges(); renderFeed(); am.classList.remove('open'); showToast('\u041f\u0440\u043e\u0444\u0438\u043b\u044c \u0441\u043e\u0445\u0440\u0430\u043d\u0451\u043d');
  }
  document.addEventListener('click', (e) => { if (e.target.closest('#openAuthBtn')) { e.stopPropagation(); e.preventDefault(); drawAcc(); am.classList.add('open'); } }, true);

  // \u043f\u043e\u0434\u043f\u0438\u0441\u043a\u0438
  function toggleFol(k) {
    FOL.has(k) ? FOL.delete(k) : FOL.add(k); ls('verve.fol', JSON.stringify([...FOL]));
    if (db && uid) db.collection('follows').doc(uid).set({ ids: [...FOL] }).catch(() => {}); renderFeed();
  }
  function showAuthor(k) {
    const a = getAuthor(k), n = state.posts.filter((p) => p.author === k).length;
    $('vmT').textContent = a.name;
    $('vmB').innerHTML = `<div class="mp"><b>${esc(a.handle)}</b><br>${esc(a.bio || '\u041f\u043e\u043a\u0430 \u0431\u0435\u0437 \u043e\u043f\u0438\u0441\u0430\u043d\u0438\u044f')}</div><div class="mp">\u041f\u043e\u0441\u0442\u043e\u0432: <b>${n}</b> \u00b7 \u043f\u043e\u0434\u043f\u0438\u0441\u0447\u0438\u043a\u043e\u0432: <b>${FC[k] || 0}</b></div>`;
    $('vmF').innerHTML = (k === 'me' ? '' : `<button class="small-btn" id="vmFol">${FOL.has(k) ? '\u041e\u0442\u043f\u0438\u0441\u0430\u0442\u044c\u0441\u044f' : '\u041f\u043e\u0434\u043f\u0438\u0441\u0430\u0442\u044c\u0441\u044f'}</button>`) + '<button class="small-btn" id="vmC">\u0417\u0430\u043a\u0440\u044b\u0442\u044c</button>';
    $('vmC').onclick = () => $('vm').classList.remove('open'); if ($('vmFol')) $('vmFol').onclick = () => { toggleFol(k); showAuthor(k); };
    $('vm').classList.add('open');
  }
  document.addEventListener('click', (e) => {
    const f = e.target.closest('[data-fol]'); if (f) { e.stopPropagation(); return toggleFol(f.dataset.fol); }
    const m = e.target.closest('#feedList .author-meta'); if (!m) return; const c = m.closest('[data-post-id]:not(button)'), p = c && state.posts.find((x) => x.id == c.dataset.postId); if (p) showAuthor(p.author);
  }, true);
  const rf = renderFeed;
  renderFeed = function () {
    rf.apply(this, arguments);
    document.querySelectorAll('#feedList [data-post-id]:not(button)').forEach((c) => {
      const p = state.posts.find((x) => x.id == c.dataset.postId); if (!p) return;
      if (followOnly && p.author !== 'me' && !FOL.has(p.author)) c.style.display = 'none';
      const t = c.querySelector('.head-tags'); if (t && p.author !== 'me') t.insertAdjacentHTML('afterbegin', `<button class="folb ${FOL.has(p.author) ? 'on' : ''}" data-fol="${esc(p.author)}">${FOL.has(p.author) ? '\u041f\u043e\u0434\u043f\u0438\u0441\u0430\u043d' : '+ \u041f\u043e\u0434\u043f\u0438\u0441\u0430\u0442\u044c\u0441\u044f'}</button>`);
    });
  };
  const fp = document.createElement('button'); fp.className = 'f-pill'; fp.textContent = '\u041f\u043e\u0434\u043f\u0438\u0441\u043a\u0438'; $('filterPills').append(fp);
  fp.onclick = () => { followOnly = !followOnly; $('filterPills').querySelectorAll('.f-pill').forEach((b) => b.classList.remove('active')); if (followOnly) { fp.classList.add('active'); renderFeed(); } else $('filterPills').querySelector('[data-filter="all"]').click(); };
  $('filterPills').addEventListener('click', (e) => { if (e.target.closest('[data-filter]') && followOnly) { followOnly = false; fp.classList.remove('active'); } }, true);

  // --- SUPABASE REALTIME SYNC (verve_posts, verve_dm, room presence) ---
  const SB_URL = 'https://qivzrwcpllgapqihtndv.supabase.co';
  const SB_KEY = 'sb_publishable_4XIqav3gyIgZObPD4bCwKA_trgR6A19';
  const SB_HDR = {
    'apikey': SB_KEY,
    'Authorization': 'Bearer ' + SB_KEY,
    'Content-Type': 'application/json',
    'Prefer': 'return=representation'
  };

  const local = JSON.parse(ls('verve.prof') || 'null');
  if (local) {
    Object.assign(state.user, local, { authed: true });
    renderUserBadges();
  }
  const clientId = (state.user && state.user.uid) || ('u_' + Math.random().toString(36).slice(2, 10));
  if (state.user && !state.user.uid) state.user.uid = clientId;

  function sbMapPost(row) {
    return {
      id: String(row.id),
      author: row.author_handle || '@user',
      authorName: row.author_name || 'Участник',
      color: row.author_color || '#e0b163',
      space: row.space || 'all',
      kind: 'thought',
      stance: 'center',
      text: row.text || '',
      time: row.created_at ? new Date(row.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'сейчас',
      likes: 0,
      reposts: 0,
      replies: [],
      heat: 1
    };
  }

  async function sbLoadPosts() {
    try {
      const res = await fetch(`${SB_URL}/rest/v1/verve_posts?select=*&order=created_at.desc&limit=100`, { headers: SB_HDR });
      if (!res.ok) return;
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length) {
        const mapped = rows.map(sbMapPost);
        const byId = new Map();
        mapped.forEach(p => byId.set(String(p.id), p));
        (state.posts || []).forEach(p => { if (!byId.has(String(p.id))) byId.set(String(p.id), p); });
        state.posts = Array.from(byId.values());
        renderFeed();
      }
    } catch (_) {}
  }

  async function sbPublishPost(text, space) {
    if (!text || !text.trim()) return;
    const uObj = state.user || {};
    const payload = {
      id: 'p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      author_name: uObj.name || 'Участник',
      author_handle: uObj.handle || '@user',
      author_color: uObj.color || '#e0b163',
      space: space || 'all',
      text: text.trim()
    };
    try {
      await fetch(`${SB_URL}/rest/v1/verve_posts`, {
        method: 'POST',
        headers: SB_HDR,
        body: JSON.stringify(payload)
      });
    } catch (_) {}
  }

  function sbRenderDmList(rows) {
    const box = document.querySelector('#dmList, .dm-list, [data-dm-list]');
    if (!box) return;
    box.innerHTML = rows.map(m => {
      const who = m.sender_name || 'Участник';
      const msg = m.text || '';
      return `<div class="dm-msg"><strong>${esc(who)}:</strong> <span>${esc(msg)}</span></div>`;
    }).join('');
    box.scrollTop = box.scrollHeight;
  }

  async function sbLoadDm() {
    try {
      const res = await fetch(`${SB_URL}/rest/v1/verve_dm?select=*&order=id.asc&limit=100`, { headers: SB_HDR });
      if (!res.ok) return;
      const rows = await res.json();
      if (Array.isArray(rows)) sbRenderDmList(rows);
    } catch (_) {}
  }

  async function sbSendDm(text) {
    if (!text || !text.trim()) return;
    const sender = (state.user && state.user.name) || 'Участник';
    try {
      await fetch(`${SB_URL}/rest/v1/verve_dm`, {
        method: 'POST',
        headers: SB_HDR,
        body: JSON.stringify({ sender_name: sender, text: text.trim() })
      });
      await sbLoadDm();
    } catch (_) {}
  }

  function sbBindUi() {
    const pubBtn = $('publishBtn') || document.querySelector('[data-publish], .publish-btn, button[type="submit"]');
    const postInput = $('postInput') || $('composerInput') || document.querySelector('textarea');
    if (pubBtn && postInput && !pubBtn.dataset.sbBound) {
      pubBtn.dataset.sbBound = '1';
      pubBtn.addEventListener('click', () => {
        const val = (postInput.value || '').trim();
        if (val) setTimeout(() => sbPublishPost(val, state.space || 'all'), 50);
      });
    }

    const dmInput = $('dmInput') || document.querySelector('input[placeholder*="Написать"]');
    if (dmInput && !dmInput.dataset.sbBound) {
      dmInput.dataset.sbBound = '1';
      const sendBtn = dmInput.parentElement && dmInput.parentElement.querySelector('button');
      const triggerDm = () => {
        const val = (dmInput.value || '').trim();
        if (!val) return;
        sbSendDm(val);
      };
      dmInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); triggerDm(); } });
      if (sendBtn) sendBtn.addEventListener('click', triggerDm);
    }
  }

  function sbInitRealtime() {
    const wsUrl = SB_URL.replace(/^https:/, 'wss:') + `/realtime/v1/websocket?apikey=${encodeURIComponent(SB_KEY)}&vsn=1.0.0`;
    let ws;
    let hb;
    let presenceCount = 0;

    function updateRoomBadge(count) {
      const el = $('roomCount') || document.querySelector('.room-sub');
      if (el) el.textContent = `${Math.max(0, count)} в комнате`;
    }

    function connect() {
      try { ws = new WebSocket(wsUrl); } catch (_) { return; }
      ws.onopen = () => {
        ws.send(JSON.stringify({
          topic: 'realtime:public:verve_posts',
          event: 'phx_join',
          payload: { config: { broadcast: { self: true }, presence: { key: clientId }, postgres_changes: [{ event: '*', schema: 'public', table: 'verve_posts' }, { event: '*', schema: 'public', table: 'verve_dm' }] } },
          ref: '1'
        }));
        ws.send(JSON.stringify({
          topic: 'realtime:public:verve_posts',
          event: 'presence',
          payload: { event: 'track', name: (state.user && state.user.name) || 'Участник', ts: Date.now() },
          ref: '2'
        }));
        hb = setInterval(() => {
          if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(Date.now()) }));
          }
        }, 25000);
      };
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.event === 'postgres_changes' && msg.payload && msg.payload.data) {
            const tbl = msg.payload.data.table;
            if (tbl === 'verve_posts') sbLoadPosts();
            if (tbl === 'verve_dm') sbLoadDm();
          }
          if (msg.event === 'presence_state' && msg.payload) {
            presenceCount = Object.keys(msg.payload).length || 1;
            updateRoomBadge(presenceCount);
          }
          if (msg.event === 'presence_diff' && msg.payload) {
            const joins = Object.keys(msg.payload.joins || {}).length;
            const leaves = Object.keys(msg.payload.leaves || {}).length;
            presenceCount = Math.max(1, (presenceCount || 1) + joins - leaves);
            updateRoomBadge(presenceCount);
          }
        } catch (_) {}
      };
      ws.onclose = () => {
        clearInterval(hb);
        setTimeout(connect, 3000);
      };
    }

    connect();
    setInterval(() => { sbLoadPosts(); sbLoadDm(); }, 5000);
  }

  function sbForceBind() {
    const pb = document.getElementById('publishBtn');
    const pt = document.getElementById('postText');
    if (pb && pt && !pb.dataset.sbDirect) {
      pb.dataset.sbDirect = '1';
      pb.addEventListener('click', () => {
        const txt = (pt.value || '').trim();
        if (!txt) return;
        const id = 'p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
        const u0 = state.user || {};
        const item = {
          id,
          author: u0.handle || '@user',
          authorName: u0.name || 'Участник',
          color: u0.color || '#e0b163',
          space: state.space || 'all',
          kind: 'thought',
          stance: 'center',
          text: txt,
          time: 'сейчас',
          likes: 0,
          reposts: 0,
          replies: [],
          heat: 1
        };
        if (Array.isArray(state.posts) && !state.posts.some(x => String(x.id) === id)) {
          state.posts.unshift(item);
          if (typeof renderFeed === 'function') renderFeed();
        }
        fetch(SB_URL + '/rest/v1/verve_posts', {
          method: 'POST',
          headers: SB_HDR,
          body: JSON.stringify({
            id,
            author_name: item.authorName,
            author_handle: item.author,
            author_color: item.color,
            space: item.space,
            text: txt
          })
        }).catch(() => {});
      });
    }

    const rg = document.getElementById('rcGo');
    if (rg && !rg.dataset.sbDirect) {
      rg.dataset.sbDirect = '1';
      rg.addEventListener('click', () => {
        const rf = document.getElementById('rcFile');
        const rt = document.getElementById('rcText');
        const f = rf && rf.files && rf.files[0];
        const t = (rt && rt.value || '').trim();
        if (!f && !t) return;
        const finish = (vid) => {
          const id = 'r_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
          const pid = (state.posts && state.posts[0] && state.posts[0].id) || 'root';
          const reel = {
            id,
            author: 'me',
            postId: pid,
            tag: f ? 'видео · вы' : 'тезис · вы',
            quote: t || 'Ваш рилс',
            note: 'Только что опубликовано',
            progress: 0,
            likes: 0,
            liked: false,
            reposts: 0,
            reposted: false,
            saved: false,
            video: vid || ''
          };
          if (Array.isArray(state.reels) && !state.reels.some(x => String(x.id) === id)) {
            state.reels.unshift(reel);
          }
          state.activeReelIdx = 0;
          const rm = document.getElementById('rcModal');
          if (rm) rm.classList.remove('open');
          const tab = document.querySelector('[data-mode="reels"]');
          if (tab) tab.click();
          setTimeout(() => {
            state.activeReelIdx = 0;
            if (typeof renderReels === 'function') renderReels();
          }, 30);
          if (window.sbPublishReel) window.sbPublishReel(reel);
        };
        if (f) {
          const rd = new FileReader();
          rd.onload = () => finish(rd.result);
          rd.onerror = () => finish(URL.createObjectURL(f));
          rd.readAsDataURL(f);
        } else {
          finish('');
        }
      });
    }
  }
  sbForceBind();
  setTimeout(sbForceBind, 800);
  sbBindUi();
  sbLoadPosts();
  sbLoadDm();
  sbInitRealtime();
})();