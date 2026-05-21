/**
 * Dashboard 仪表盘视图
 */

const DashboardView = {
  render(container) {
    const data = Storage.load();
    const cards = data.cards;
    const stats = data.stats;
    const today = Algorithm.today();

    // 今日待复习
    const dueCards = cards.filter(c => c.nextReviewAt <= today);
    const dueCount = dueCards.length;

    // 今日已复习（根据 history 判断今天是否有复习记录）
    const reviewedToday = cards.filter(c =>
      c.reviewHistory.some(h => h.date === today)
    ).length;

    // 平均掌握度（只统计有复习记录的卡片，避免新卡片拉低平均值）
    let avgMastery = 0;
    const cardsWithHistory = cards.filter(c => c.reviewHistory.length > 0);
    if (cardsWithHistory.length > 0) {
      const totalScore = cardsWithHistory.reduce((sum, c) => {
        const last = c.reviewHistory[c.reviewHistory.length - 1];
        return sum + last.quality;
      }, 0);
      avgMastery = Math.round((totalScore / cardsWithHistory.length) * 25); // 转为百分制近似
    }

    // 近30天热力图数据
    const heatmapData = this.getHeatmapData(cards, 30);

    container.innerHTML = `
      <div class="page-fade-in space-y-6">
        <!-- 欢迎语 -->
        <div class="flex items-center justify-between">
          <div>
            <h2 class="text-2xl font-bold text-gray-900">欢迎回来 👋</h2>
            <p class="text-gray-500 mt-1">${this.getGreeting()}，今天有 <span class="font-semibold text-primary">${dueCount}</span> 个内容待复习</p>
          </div>
          <a href="#/review" class="hidden md:inline-flex items-center gap-2 bg-primary text-white px-5 py-2.5 rounded-xl font-medium hover:bg-indigo-700 transition btn-press shadow-lg shadow-indigo-200">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            ${dueCount > 0 ? '开始复习' : '浏览卡片'}
          </a>
        </div>

        <!-- 统计卡片 -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div class="bg-white rounded-2xl p-5 card-hover border border-gray-100">
            <div class="flex items-center justify-between mb-3">
              <span class="text-gray-400 text-sm">今日待复习</span>
              <div class="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center">
                <svg class="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              </div>
            </div>
            <p class="text-3xl font-bold text-gray-900">${dueCount}</p>
            <p class="text-xs text-gray-400 mt-1">${reviewedToday > 0 ? `已复习 ${reviewedToday} 个` : '今天还没开始'}</p>
          </div>

          <div class="bg-white rounded-2xl p-5 card-hover border border-gray-100">
            <div class="flex items-center justify-between mb-3">
              <span class="text-gray-400 text-sm">总卡片数</span>
              <div class="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                <svg class="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path></svg>
              </div>
            </div>
            <p class="text-3xl font-bold text-gray-900">${cards.length}</p>
            <p class="text-xs text-gray-400 mt-1">持续积累中</p>
          </div>

          <div class="bg-white rounded-2xl p-5 card-hover border border-gray-100">
            <div class="flex items-center justify-between mb-3">
              <span class="text-gray-400 text-sm">连续学习</span>
              <div class="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center">
                <svg class="w-4 h-4 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z"></path></svg>
              </div>
            </div>
            <p class="text-3xl font-bold text-gray-900">${stats.streakDays}<span class="text-base font-normal text-gray-400">天</span></p>
            <p class="text-xs text-gray-400 mt-1">${stats.lastStudyDate === today ? '今天已完成' : '记得保持节奏'}</p>
          </div>

          <div class="bg-white rounded-2xl p-5 card-hover border border-gray-100">
            <div class="flex items-center justify-between mb-3">
              <span class="text-gray-400 text-sm">平均掌握度</span>
              <div class="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center">
                <svg class="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              </div>
            </div>
            <p class="text-3xl font-bold text-gray-900">${avgMastery}<span class="text-base font-normal text-gray-400">%</span></p>
            <p class="text-xs text-gray-400 mt-1">基于最近评分</p>
          </div>
        </div>

        <!-- 今日复习 & 迷你热力图 & 即将到来 -->
        <div class="grid md:grid-cols-3 gap-6">
          <!-- 今日任务 -->
          <div class="md:col-span-2 space-y-6">
            <div class="bg-white rounded-2xl border border-gray-100">
              <div class="p-5 border-b border-gray-100 flex items-center justify-between">
                <h3 class="font-bold text-gray-900">今日复习任务</h3>
                <span class="text-sm text-gray-400">${dueCount} 个待复习</span>
              </div>
              <div class="p-5">
                ${dueCount === 0 ? `
                  <div class="text-center py-8">
                    <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-green-50 flex items-center justify-center">
                      <svg class="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
                    </div>
                    <p class="text-gray-900 font-medium">太棒了！今天没有待复习内容</p>
                    <p class="text-sm text-gray-400 mt-1">你可以去添加新的学习内容</p>
                    <a href="#/cards" class="inline-block mt-4 text-primary font-medium hover:underline">去添加 →</a>
                  </div>
                ` : `
                  <div class="space-y-3 max-h-80 overflow-y-auto pr-1">
                    ${dueCards.slice(0, 6).map(card => `
                      <div class="flex items-center gap-4 p-4 rounded-xl bg-gray-50 hover:bg-gray-100 transition cursor-pointer" onclick="Router.navigate('#/review?id=${card.id}')">
                        <div class="w-10 h-10 rounded-lg bg-white flex items-center justify-center text-xl shadow-sm">📚</div>
                        <div class="flex-1 min-w-0">
                          <p class="font-medium text-gray-900 truncate">${this.escapeHtml(card.title)}</p>
                          <div class="flex items-center gap-2 mt-1">
                            <span class="text-xs px-2 py-0.5 rounded-full ${Algorithm.getMasteryColor(card)}">${Algorithm.getMasteryLabel(card)}</span>
                            ${(card.tags || []).slice(0, 2).map(t => `<span class="text-xs text-gray-400">#${this.escapeHtml(t)}</span>`).join('')}
                          </div>
                        </div>
                        <svg class="w-5 h-5 text-gray-300 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path></svg>
                      </div>
                    `).join('')}
                    ${dueCount > 6 ? `<p class="text-center text-sm text-gray-400 pt-2">还有 ${dueCount - 6} 个...</p>` : ''}
                  </div>
                  <a href="#/review" class="mt-4 block w-full text-center bg-primary text-white py-3 rounded-xl font-medium hover:bg-indigo-700 transition btn-press">
                    开始全部复习
                  </a>
                `}
              </div>
            </div>

            <!-- 即将到来 -->
            ${this.renderUpcoming(cards, today)}
          </div>

          <!-- 右侧列 -->
          <div class="space-y-6">
            <!-- 迷你热力图 -->
            <div class="bg-white rounded-2xl border border-gray-100 p-5">
              <h3 class="font-bold text-gray-900 mb-4">近30天复习</h3>
              <div class="flex flex-wrap gap-1.5">
                ${heatmapData.map(d => `
                  <div class="w-3 h-3 rounded-sm heatmap-cell ${d.level}" title="${d.date}: 复习 ${d.count} 个"></div>
                `).join('')}
              </div>
              <div class="flex items-center gap-3 mt-4 text-xs text-gray-400">
                <span>少</span>
                <div class="flex gap-1">
                  <div class="w-3 h-3 rounded-sm bg-gray-100"></div>
                  <div class="w-3 h-3 rounded-sm bg-green-200"></div>
                  <div class="w-3 h-3 rounded-sm bg-green-400"></div>
                  <div class="w-3 h-3 rounded-sm bg-green-600"></div>
                </div>
                <span>多</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 快速添加 -->
        <div class="bg-gradient-to-r from-primary to-indigo-700 rounded-2xl p-6 md:p-8 text-white">
          <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h3 class="text-xl font-bold">添加新学习内容</h3>
              <p class="text-indigo-100 mt-1 text-sm">记录你想长久记忆的知识，系统会自动安排复习时间</p>
            </div>
            <a href="#/cards" class="inline-flex items-center justify-center gap-2 bg-white text-primary px-6 py-3 rounded-xl font-semibold hover:bg-indigo-50 transition btn-press flex-shrink-0">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg>
              添加卡片
            </a>
          </div>
        </div>
      </div>
    `;
  },

  renderUpcoming(cards, today) {
    const upcoming = cards
      .filter(c => c.nextReviewAt > today)
      .sort((a, b) => new Date(a.nextReviewAt) - new Date(b.nextReviewAt))
      .slice(0, 5);

    if (upcoming.length === 0) return '';

    return `
      <div class="bg-white rounded-2xl border border-gray-100">
        <div class="p-5 border-b border-gray-100 flex items-center justify-between">
          <h3 class="font-bold text-gray-900">即将到来</h3>
          <a href="#/calendar" class="text-sm text-primary hover:underline">查看全部 →</a>
        </div>
        <div class="p-5 space-y-3">
          ${upcoming.map(card => {
            const dueInfo = Algorithm.getDueInfo(card);
            return `
              <div class="flex items-center gap-3">
                <div class="w-2 h-2 rounded-full ${dueInfo.urgent ? 'bg-red-400' : 'bg-indigo-400'} flex-shrink-0"></div>
                <span class="text-sm text-gray-700 truncate flex-1">${this.escapeHtml(card.title)}</span>
                <span class="text-xs px-2 py-0.5 rounded-full ${dueInfo.bg} ${dueInfo.color} whitespace-nowrap">${dueInfo.text}</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  },

  getGreeting() {
    const hour = new Date().getHours();
    if (hour < 6) return '夜深了';
    if (hour < 9) return '早上好';
    if (hour < 12) return '上午好';
    if (hour < 14) return '中午好';
    if (hour < 18) return '下午好';
    return '晚上好';
  },

  getHeatmapData(cards, days) {
    const result = [];
    const today = new Date(Algorithm.today());
    const counts = {};

    cards.forEach(card => {
      card.reviewHistory.forEach(h => {
        counts[h.date] = (counts[h.date] || 0) + 1;
      });
    });

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = Algorithm.formatDate(d);
      const count = counts[dateStr] || 0;
      let level = 'bg-gray-100';
      if (count >= 5) level = 'bg-green-600';
      else if (count >= 3) level = 'bg-green-400';
      else if (count >= 1) level = 'bg-green-200';
      result.push({ date: dateStr, count, level });
    }
    return result;
  },

  escapeHtml(text) {
    return App.escapeHtml(text);
  },
};
