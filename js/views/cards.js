/**
 * Cards 学习内容管理视图
 */

const CardsView = {
  pageSize: 20,
  currentPage: 1,

  render(container) {
    this.container = container;
    this.renderLayout();
    this.refreshList();
  },

  renderLayout() {
    const data = Storage.load();
    const cards = data.cards;
    const today = Algorithm.today();
    const allTags = [...new Set(cards.flatMap(c => c.tags || []))];
    const activeTag = this.activeTag || '';

    this.container.innerHTML = `
      <div class="page-fade-in space-y-6">
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 class="text-2xl font-bold text-gray-900">学习内容</h2>
            <p class="text-gray-500 mt-1" id="cards-subtitle">共 ${cards.length} 个卡片，${cards.filter(c => c.nextReviewAt <= today).length} 个待复习</p>
          </div>
          <button onclick="CardsView.openModal()" class="inline-flex items-center gap-2 bg-primary text-white px-5 py-2.5 rounded-xl font-medium hover:bg-indigo-700 transition btn-press shadow-lg shadow-indigo-200">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg>
            添加卡片
          </button>
        </div>

        <!-- 搜索和筛选 -->
        <div class="flex flex-col md:flex-row gap-3">
          <div class="relative flex-1">
            <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
            <input type="text" id="cards-search-input" placeholder="搜索标题、内容或标签..."
              value="${this.searchQuery || ''}"
              oninput="CardsView.setSearch(this.value)"
              class="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-indigo-100 outline-none transition">
          </div>
        </div>

        <!-- 标签筛选 -->
        <div id="cards-tags-area" class="flex gap-2 overflow-x-auto pb-1 md:pb-0">
          ${this.renderTagsHtml(allTags, activeTag)}
        </div>

        <!-- 卡片列表 -->
        <div id="cards-list-area"></div>
      </div>
    `;
  },

  renderTagsHtml(allTags, activeTag) {
    if (allTags.length === 0) return '';
    return `
      <button data-tag="" onclick="CardsView.setTag('')" class="px-4 py-2 rounded-xl text-sm font-medium transition ${!activeTag ? 'bg-primary text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}">全部</button>
      ${allTags.map(tag => `
        <button data-tag="${this.escapeHtml(tag)}" onclick="CardsView.setTag('${this.escapeHtml(tag)}')" class="px-4 py-2 rounded-xl text-sm font-medium transition whitespace-nowrap ${activeTag === tag ? 'bg-primary text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}">${this.escapeHtml(tag)}</button>
      `).join('')}
    `;
  },

  refreshList() {
    const data = Storage.load();
    const cards = data.cards;
    const today = Algorithm.today();
    const searchQuery = this.searchQuery || '';
    const activeTag = this.activeTag || '';

    // 筛选
    let filtered = cards;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(c =>
        c.title.toLowerCase().includes(q) ||
        c.content.toLowerCase().includes(q) ||
        (c.tags || []).some(t => t.toLowerCase().includes(q))
      );
    }
    if (activeTag) {
      filtered = filtered.filter(c => (c.tags || []).includes(activeTag));
    }

    // 排序：待复习在前
    filtered.sort((a, b) => {
      const aDue = a.nextReviewAt <= today ? 0 : 1;
      const bDue = b.nextReviewAt <= today ? 0 : 1;
      if (aDue !== bDue) return aDue - bDue;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    const listArea = document.getElementById('cards-list-area');
    if (!listArea) return;

    // 分页
    const total = filtered.length;
    const displayCount = Math.min(total, this.currentPage * this.pageSize);
    const displayCards = filtered.slice(0, displayCount);
    const hasMore = displayCount < total;

    listArea.innerHTML = total === 0 ? `
      <div class="text-center py-16 page-fade-in">
        <div class="w-20 h-20 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
          <svg class="w-10 h-10 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
        </div>
        <p class="text-gray-500 font-medium">${searchQuery || activeTag ? '没有找到匹配的卡片' : '还没有学习内容'}</p>
        <p class="text-sm text-gray-400 mt-1">${searchQuery || activeTag ? '试试其他关键词' : '点击右上角添加你的第一张卡片'}</p>
      </div>
    ` : `
      <div class="grid gap-4 page-fade-in cards-list-grid">
        ${displayCards.map(card => {
          const isDue = card.nextReviewAt <= today;
          return `
            <div class="bg-white rounded-2xl p-5 border border-gray-100 card-hover group">
              <div class="flex items-start gap-4">
                <div class="w-12 h-12 rounded-xl ${isDue ? 'bg-red-50 text-red-500' : 'bg-gray-100 text-gray-400'} flex items-center justify-center flex-shrink-0 text-xl">
                  ${isDue ? '⏰' : '📖'}
                </div>
                <div class="flex-1 min-w-0">
                  <div class="flex items-start justify-between gap-3">
                    <div>
                      <h3 class="font-semibold text-gray-900">${this.escapeHtml(card.title)}</h3>
                      <p class="text-sm text-gray-500 mt-1 line-clamp-2">${(() => { const s = this.stripMarkdown(card.content); const e = this.escapeHtml(s); return e.substring(0, 120) + (s.length > 120 ? '...' : ''); })()}</p>
                    </div>
                    <div class="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition md:opacity-0">
                      <button onclick="CardsView.editCard('${card.id}')" class="p-2 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-primary transition">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                      </button>
                      <button onclick="CardsView.deleteCard('${card.id}')" class="p-2 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                      </button>
                    </div>
                  </div>
                  <div class="flex items-center gap-3 mt-3 flex-wrap">
                    <span class="text-xs px-2 py-1 rounded-full ${Algorithm.getMasteryColor(card)}">${Algorithm.getMasteryLabel(card)}</span>
                    ${(() => {
                      const dueInfo = Algorithm.getDueInfo(card);
                      return `<span class="text-xs px-2 py-1 rounded-full ${dueInfo.bg} ${dueInfo.color} font-medium">${dueInfo.text}</span>`;
                    })()}
                    ${(card.tags || []).map(t => `<span class="text-xs text-gray-400">#${this.escapeHtml(t)}</span>`).join('')}
                    <span class="text-xs text-gray-400 ml-auto">复习 ${card.reviewHistory.length} 次</span>
                  </div>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
      ${hasMore ? `
        <div class="text-center pt-4">
          <button onclick="CardsView.loadMore()" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-medium hover:bg-gray-50 transition btn-press">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path></svg>
            加载更多 (${total - displayCount} 个)
          </button>
        </div>
      ` : ''}
    `;
  },

  loadMore() {
    this.currentPage++;
    this.refreshList();
    // 滚动到新加载内容的位置
    setTimeout(() => {
      const btn = document.querySelector('#cards-list-area button[onclick*="loadMore"]');
      if (btn) {
        const y = btn.getBoundingClientRect().top + window.scrollY - 200;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    }, 50);
  },

  setSearch(val) {
    this.searchQuery = val;
    this.currentPage = 1;
    this.refreshList();
  },

  setTag(tag) {
    this.activeTag = tag;
    // 更新标签按钮样式（通过 data-tag 属性匹配，避免 HTML 实体编码问题）
    const tagsArea = document.getElementById('cards-tags-area');
    if (tagsArea) {
      const buttons = tagsArea.querySelectorAll('button');
      buttons.forEach(btn => {
        const btnTag = btn.getAttribute('data-tag') || '';
        const isActive = (tag === '' && btnTag === '') || (tag !== '' && btnTag === tag);
        if (isActive) {
          btn.className = btn.className.replace('bg-white text-gray-600 border border-gray-200 hover:bg-gray-50', 'bg-primary text-white');
        } else {
          btn.className = btn.className.replace('bg-primary text-white', 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50');
        }
      });
    }
    this.refreshList();
  },

  openModal(cardId = null) {
    const card = cardId ? Storage.getCard(cardId) : null;
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 z-50 flex items-center justify-center p-4 modal-overlay';
    modal.innerHTML = `
      <div class="absolute inset-0 bg-black/40" onclick="CardsView.closeModal()"></div>
      <div class="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto page-fade-in flex flex-col">
        <div class="p-6 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
          <h3 class="text-lg font-bold text-gray-900">${card ? '编辑卡片' : '添加新卡片'}</h3>
          <button onclick="CardsView.closeModal()" class="p-2 rounded-lg hover:bg-gray-100 text-gray-400">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>
        <form onsubmit="CardsView.saveForm(event, '${card ? card.id : ''}')" class="p-6 space-y-4 flex-1">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1.5">标题 / 问题</label>
            <input type="text" name="title" required value="${card ? this.escapeHtml(card.title) : ''}"
              placeholder="例如：JavaScript 闭包是什么？"
              class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-indigo-100 outline-none transition">
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1.5">详细内容 / 答案</label>
            <div id="card-editor" class="rounded-xl border border-gray-200 overflow-hidden"></div>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1.5">标签（用逗号分隔）</label>
            <input type="text" name="tags"
              value="${card ? this.escapeHtml(card.tags.join(', ')) : ''}"
              placeholder="例如：前端, JavaScript, 面试题"
              class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-indigo-100 outline-none transition">
          </div>
          <div class="flex gap-3 pt-2">
            <button type="button" onclick="CardsView.closeModal()" class="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-medium hover:bg-gray-50 transition">取消</button>
            <button type="submit" class="flex-1 px-4 py-2.5 rounded-xl bg-primary text-white font-medium hover:bg-indigo-700 transition btn-press">${card ? '保存修改' : '添加卡片'}</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(modal);

    // 初始化 Vditor 富文本编辑器
    setTimeout(() => {
      this._vditor = new Vditor('card-editor', {
        mode: 'wysiwyg',
        height: 400,
        minHeight: 300,
        lang: 'zh_CN',
        placeholder: '在这里写下详细的内容、解释、示例...',
        promptURLs: true,
        link: {
          click: (bom) => {
            // wysiwyg 模式下点击链接时在新标签页打开
            const a = bom.element;
            if (a && a.href) {
              window.open(a.href, '_blank');
            }
          }
        },
        toolbar: [
          'headings', 'bold', 'italic', 'strike', '|',
          'line', 'quote', 'list', 'ordered-list', 'check', '|',
          'code', 'inline-code', '|',
          'link', 'table', '|',
          {
            name: 'upload-image',
            tip: '上传图片',
            icon: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>',
            click: () => {
              const input = document.createElement('input');
              input.type = 'file';
              input.accept = 'image/*';
              input.onchange = (e) => {
                const file = e.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (event) => {
                  const base64 = event.target.result;
                  CardsView._vditor.insertValue(`\n![${file.name}](${base64})\n`);
                };
                reader.readAsDataURL(file);
              };
              input.click();
            }
          },
          '|',
          'undo', 'redo', '|',
          'fullscreen', 'edit-mode'
        ],
        cache: { enable: false },
        value: card ? card.content : '',
        cdn: 'https://cdn.jsdelivr.net/npm/vditor@3.11.2',
      });
    }, 50);
  },

  closeModal() {
    if (this._vditor) {
      this._vditor.destroy();
      this._vditor = null;
    }
    const modal = document.querySelector('.modal-overlay');
    if (modal) modal.remove();
  },

  editCard(id) {
    this.openModal(id);
  },

  deleteCard(id) {
    if (!confirm('确定要删除这张卡片吗？相关的复习记录也会一并删除。')) return;
    Storage.deleteCard(id);
    this.render(this.container);
    App.updateNavCounts();
  },

  saveForm(e, cardId) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const tagsStr = fd.get('tags').toString();
    const tags = tagsStr.split(/[,，]/).map(t => t.trim()).filter(t => t);

    const content = this._vditor ? this._vditor.getValue().trim() : '';

    const existing = cardId ? Storage.getCard(cardId) : null;
    const card = {
      id: cardId || 'card-' + Date.now(),
      title: fd.get('title').toString().trim(),
      content,
      tags,
      createdAt: existing ? existing.createdAt : Algorithm.today(),
      nextReviewAt: existing ? existing.nextReviewAt : Algorithm.today(),
      interval: existing ? existing.interval : 0,
      repetition: existing ? existing.repetition : 0,
      efactor: existing ? existing.efactor : 2.5,
      reviewHistory: existing ? existing.reviewHistory : [],
    };

    Storage.saveCard(card);
    this.closeModal();
    this.render(this.container);
    App.updateNavCounts();
  },

  escapeHtml(text) {
    return App.escapeHtml(text);
  },

  stripMarkdown(text) {
    if (!text) return '';
    return text
      // 代码块 → [代码]
      .replace(/```[\s\S]*?```/g, ' [代码] ')
      // 行内代码
      .replace(/`([^`]+)`/g, '$1')
      // 标题 #
      .replace(/#{1,6}\s+/g, '')
      // 粗体 ** __
      .replace(/(\*\*|__)(.*?)\1/g, '$2')
      // 斜体 * _
      .replace(/(\*|_)(.*?)\1/g, '$2')
      // 删除线 ~~
      .replace(/~~(.*?)~~/g, '$1')
      // 链接 [text](url)
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      // 图片 ![alt](url)
      .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
      // 引用 >
      .replace(/^>\s+/gm, '')
      // 无序列表 - * +
      .replace(/^[-*+]\s+/gm, '')
      // 有序列表 1. 2.
      .replace(/^\d+\.\s+/gm, '')
      // 分隔线 ---
      .replace(/^---+$/gm, '')
      // 任务列表 - [x] - [ ]
      .replace(/^-\s*\[[ x]\]\s*/gm, '')
      // 合并多余空白
      .replace(/\s+/g, ' ')
      .trim();
  },
};
