/**
 * Review 复习模式视图
 */

const ReviewView = {
  queue: [],
  currentIndex: 0,
  currentCard: null,
  isFlipped: false,
  todayReviewed: [],

  render(container) {
    this.container = container;
    const query = Router.getQuery();
    const cards = Storage.getCards();
    const today = Algorithm.today();

    // 构建复习队列
    if (query.id) {
      // 复习指定卡片
      const card = cards.find(c => c.id === query.id);
      this.queue = card ? [card] : [];
    } else {
      // 复习所有今日到期卡片
      this.queue = cards.filter(c => c.nextReviewAt <= today);
    }

    this.currentIndex = 0;
    this.isFlipped = false;
    this.todayReviewed = [];

    if (this.queue.length === 0) {
      this.renderEmpty();
      return;
    }

    this.renderCard();
  },

  renderEmpty() {
    this.cleanupKeyboard();
    this.container.innerHTML = `
      <div class="page-fade-in flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div class="w-24 h-24 rounded-full bg-green-50 flex items-center justify-center mb-6">
          <svg class="w-12 h-12 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
        </div>
        <h2 class="text-2xl font-bold text-gray-900">今日任务已完成 🎉</h2>
        <p class="text-gray-500 mt-2 max-w-sm">目前没有需要复习的内容，你可以添加新知识或去浏览已学内容。</p>
        <div class="flex gap-3 mt-6">
          <a href="#/cards" class="px-6 py-3 rounded-xl bg-primary text-white font-medium hover:bg-indigo-700 transition btn-press">添加新内容</a>
          <a href="#/dashboard" class="px-6 py-3 rounded-xl border border-gray-200 text-gray-600 font-medium hover:bg-gray-50 transition">返回首页</a>
        </div>
      </div>
    `;
  },

  renderCard() {
    // 清理旧的键盘监听，防止重复绑定
    this.cleanupKeyboard();

    this.currentCard = this.queue[this.currentIndex];
    const totalCards = this.queue.length;
    const completedCards = this.todayReviewed.length;
    const progress = totalCards > 0 ? (completedCards / totalCards) * 100 : 0;
    const card = this.currentCard;

    this.container.innerHTML = `
      <div class="page-fade-in max-w-2xl mx-auto">
        <!-- 顶部进度 -->
        <div class="flex items-center justify-between mb-6">
          <div class="flex items-center gap-3">
            <button onclick="Router.navigate('#/dashboard')" class="p-2 rounded-lg hover:bg-gray-200 text-gray-400 transition">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
            <span class="text-sm text-gray-500">复习进度</span>
            <span class="text-sm font-medium text-gray-900">${this.currentIndex + 1} / ${this.queue.length}</span>
          </div>
          <div class="w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
            <div class="h-full bg-primary rounded-full transition-all duration-300" style="width: ${progress}%"></div>
          </div>
        </div>

        <!-- 卡片区 -->
        <div class="relative" style="min-height: 480px;">
          <!-- 正面 -->
          <div class="${this.isFlipped ? 'hidden' : 'flex'} bg-white rounded-3xl shadow-xl border border-gray-100 p-8 md:p-12 flex-col items-center justify-center cursor-pointer page-fade-in" onclick="ReviewView.flip()">
            <div class="w-16 h-16 rounded-2xl bg-primary-light flex items-center justify-center mb-6">
              <svg class="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path></svg>
            </div>
            <h3 class="text-2xl md:text-3xl font-bold text-gray-900 text-center">${this.escapeHtml(card.title)}</h3>
            <div class="flex gap-2 mt-4">
              ${(card.tags || []).map(t => `<span class="text-sm text-gray-400">#${this.escapeHtml(t)}</span>`).join('')}
            </div>
            <p class="text-gray-400 text-sm mt-8">点击或按空格键显示答案</p>
          </div>

          <!-- 背面 -->
          <div class="${this.isFlipped ? 'flex' : 'hidden'} bg-white rounded-3xl shadow-xl border border-gray-100 p-8 md:p-12 flex-col page-fade-in">
            <div class="flex-1 overflow-y-auto max-h-[320px]">
              <div class="flex items-center gap-2 mb-4">
                <span class="text-xs px-2 py-1 rounded-full ${Algorithm.getMasteryColor(card)}">${Algorithm.getMasteryLabel(card)}</span>
                <span class="text-xs text-gray-400">已复习 ${card.reviewHistory.length} 次</span>
              </div>
              <h3 class="text-xl font-bold text-gray-900 mb-4">${this.escapeHtml(card.title)}</h3>
              <div id="review-card-content" class="text-gray-700 text-base leading-relaxed"></div>
            </div>

            <!-- 评分区 -->
            <div class="mt-6 pt-6 border-t border-gray-100">
              <p class="text-sm text-gray-500 text-center mb-4">你对这个内容的掌握程度如何？</p>
              <div class="grid grid-cols-4 gap-3">
                ${[1, 2, 3, 4].map(q => {
                  const days = Algorithm.previewNextInterval(card, q);
                  const labels = {
                    1: { emoji: '😵', label: '生疏', color: 'red' },
                    2: { emoji: '😐', label: '一般', color: 'orange' },
                    3: { emoji: '🙂', label: '熟练', color: 'blue' },
                    4: { emoji: '🤩', label: '完美', color: 'green' },
                  };
                  const info = labels[q];
                  const colorMap = {
                    red: { bg: 'bg-red-50', hover: 'hover:bg-red-100', text: 'text-red-600', sub: 'text-red-400' },
                    orange: { bg: 'bg-orange-50', hover: 'hover:bg-orange-100', text: 'text-orange-600', sub: 'text-orange-400' },
                    blue: { bg: 'bg-blue-50', hover: 'hover:bg-blue-100', text: 'text-blue-600', sub: 'text-blue-400' },
                    green: { bg: 'bg-green-50', hover: 'hover:bg-green-100', text: 'text-green-600', sub: 'text-green-400' },
                  };
                  const c = colorMap[info.color];
                  const intervalText = Algorithm.formatInterval(days);
                  return `
                    <button onclick="ReviewView.rate(${q})" class="rate-btn flex flex-col items-center gap-2 p-4 rounded-2xl ${c.bg} ${c.hover} ${c.text} transition btn-press">
                      <span class="text-2xl">${info.emoji}</span>
                      <span class="text-sm font-medium">${info.label}</span>
                      <span class="text-xs ${c.sub}">${intervalText}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              <div class="flex justify-center gap-4 mt-3 text-xs text-gray-400">
                <span>快捷键：1 2 3 4</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    // 键盘快捷键
    this.setupKeyboard();

    // 背面内容用 Vditor 渲染 Markdown
    if (this.isFlipped && this.currentCard) {
      setTimeout(() => {
        const el = document.getElementById('review-card-content');
        if (el && typeof Vditor !== 'undefined') {
          Vditor.preview(el, this.currentCard.content, {
            theme: { current: 'light' },
            hljs: { style: 'github', lineNumber: true },
            cdn: 'https://cdn.jsdelivr.net/npm/vditor@3.11.2',
            transform: (html) => {
              // 链接在新标签页打开
              return html.replace(/<a\s/g, '<a target="_blank" rel="noopener noreferrer" ');
            }
          });
        }
      }, 0);
    }
  },

  flip() {
    this.isFlipped = true;
    this.renderCard();
  },

  rate(quality) {
    const card = this.currentCard;
    const result = Algorithm.review(card, quality);

    // 更新卡片数据
    const updated = {
      ...card,
      ...result,
      reviewHistory: [
        ...card.reviewHistory,
        { date: Algorithm.today(), quality },
      ],
    };

    Storage.saveCard(updated);
    Storage.updateStatsAfterReview();
    // 同步更新队列中的引用，避免旧对象残留
    this.queue[this.currentIndex] = updated;
    this.currentCard = updated;
    this.todayReviewed.push({ card: updated, quality });

    this.currentIndex++;

    if (this.currentIndex >= this.queue.length) {
      this.renderSummary();
    } else {
      this.isFlipped = false;
      this.renderCard();
    }

    App.updateNavCounts();
  },

  renderSummary() {
    this.cleanupKeyboard();
    const total = this.todayReviewed.length;
    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0 };
    this.todayReviewed.forEach(r => distribution[r.quality]++);

    this.container.innerHTML = `
      <div class="page-fade-in flex flex-col items-center justify-center min-h-[60vh] text-center max-w-md mx-auto">
        <div class="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-indigo-700 flex items-center justify-center mb-6 shadow-xl shadow-indigo-200">
          <svg class="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
        </div>
        <h2 class="text-2xl font-bold text-gray-900">复习完成！🎉</h2>
        <p class="text-gray-500 mt-2">本次共复习了 ${total} 个内容</p>

        <div class="w-full mt-8 space-y-3">
          ${distribution[4] > 0 ? `
            <div class="flex items-center gap-3 bg-green-50 rounded-xl p-4">
              <span class="text-2xl">🤩</span>
              <div class="flex-1 text-left">
                <p class="font-medium text-green-700">完美掌握</p>
                <p class="text-sm text-green-600">${distribution[4]} 个</p>
              </div>
            </div>
          ` : ''}
          ${distribution[3] > 0 ? `
            <div class="flex items-center gap-3 bg-blue-50 rounded-xl p-4">
              <span class="text-2xl">🙂</span>
              <div class="flex-1 text-left">
                <p class="font-medium text-blue-700">比较熟练</p>
                <p class="text-sm text-blue-600">${distribution[3]} 个</p>
              </div>
            </div>
          ` : ''}
          ${distribution[2] > 0 ? `
            <div class="flex items-center gap-3 bg-orange-50 rounded-xl p-4">
              <span class="text-2xl">😐</span>
              <div class="flex-1 text-left">
                <p class="font-medium text-orange-700">需要加强</p>
                <p class="text-sm text-orange-600">${distribution[2]} 个</p>
              </div>
            </div>
          ` : ''}
          ${distribution[1] > 0 ? `
            <div class="flex items-center gap-3 bg-red-50 rounded-xl p-4">
              <span class="text-2xl">😵</span>
              <div class="flex-1 text-left">
                <p class="font-medium text-red-700">重新学习</p>
                <p class="text-sm text-red-600">${distribution[1]} 个</p>
              </div>
            </div>
          ` : ''}
        </div>

        <div class="flex gap-3 mt-8">
          <a href="#/dashboard" class="px-6 py-3 rounded-xl bg-primary text-white font-medium hover:bg-indigo-700 transition btn-press">返回首页</a>
          <a href="#/stats" class="px-6 py-3 rounded-xl border border-gray-200 text-gray-600 font-medium hover:bg-gray-50 transition">查看统计</a>
        </div>
      </div>
    `;
  },

  setupKeyboard() {
    this.cleanupKeyboard();
    this._keydownHandler = (e) => {
      if (!this.currentCard) return;
      if (e.key === ' ' && !this.isFlipped) {
        e.preventDefault();
        this.flip();
      } else if (this.isFlipped && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        this.rate(parseInt(e.key));
      } else if (e.key === 'Escape') {
        e.preventDefault();
        Router.navigate('#/dashboard');
      }
    };
    document.addEventListener('keydown', this._keydownHandler);
  },

  cleanupKeyboard() {
    if (this._keydownHandler) {
      document.removeEventListener('keydown', this._keydownHandler);
      this._keydownHandler = null;
    }
  },



  escapeHtml(text) {
    return App.escapeHtml(text);
  },
};
