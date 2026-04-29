/**
 * Calendar 学习日历视图 - 全年热力图 + 未来复习计划
 */

const CalendarView = {
  render(container) {
    const cards = Storage.getCards();
    const today = Algorithm.today();
    const currentYear = new Date().getFullYear();

    // 收集过去复习数据
    const reviewMap = {};
    cards.forEach(card => {
      card.reviewHistory.forEach(h => {
        reviewMap[h.date] = (reviewMap[h.date] || 0) + 1;
      });
    });

    // 收集未来复习计划
    const futureMap = {};
    cards.forEach(card => {
      if (card.nextReviewAt > today) {
        futureMap[card.nextReviewAt] = (futureMap[card.nextReviewAt] || 0) + 1;
      }
    });

    container.innerHTML = `
      <div class="page-fade-in space-y-6">
        <div>
          <h2 class="text-2xl font-bold text-gray-900">学习日历</h2>
          <p class="text-gray-500 mt-1">全年复习记录与未来计划</p>
        </div>

        <!-- 统计概览 -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div class="bg-white rounded-2xl p-5 text-center border border-gray-100">
            <p class="text-3xl font-bold text-primary">${Object.keys(reviewMap).length}</p>
            <p class="text-sm text-gray-500 mt-1">已复习天数</p>
          </div>
          <div class="bg-white rounded-2xl p-5 text-center border border-gray-100">
            <p class="text-3xl font-bold text-green-600">${Object.values(reviewMap).reduce((a, b) => a + b, 0)}</p>
            <p class="text-sm text-gray-500 mt-1">总复习次数</p>
          </div>
          <div class="bg-white rounded-2xl p-5 text-center border border-gray-100">
            <p class="text-3xl font-bold text-indigo-500">${Object.keys(futureMap).length}</p>
            <p class="text-sm text-gray-500 mt-1">未来复习天数</p>
          </div>
          <div class="bg-white rounded-2xl p-5 text-center border border-gray-100">
            <p class="text-3xl font-bold text-orange-500">${Math.max(...Object.values(reviewMap).concat([0]))}</p>
            <p class="text-sm text-gray-500 mt-1">单日最高次数</p>
          </div>
        </div>

        <!-- 热力图 -->
        <div class="bg-white rounded-2xl border border-gray-100 p-6 md:p-8">
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
            <h3 class="font-bold text-gray-900">${currentYear} 年</h3>
            <div class="flex items-center gap-4 text-xs text-gray-400">
              <div class="flex items-center gap-1.5">
                <span>过去</span>
                <div class="flex gap-1">
                  <div class="w-3 h-3 rounded-sm bg-gray-100"></div>
                  <div class="w-3 h-3 rounded-sm bg-green-200"></div>
                  <div class="w-3 h-3 rounded-sm bg-green-400"></div>
                  <div class="w-3 h-3 rounded-sm bg-green-600"></div>
                </div>
              </div>
              <div class="flex items-center gap-1.5">
                <span>未来</span>
                <div class="flex gap-1">
                  <div class="w-3 h-3 rounded-sm bg-indigo-200"></div>
                  <div class="w-3 h-3 rounded-sm bg-indigo-400"></div>
                  <div class="w-3 h-3 rounded-sm bg-indigo-600"></div>
                </div>
              </div>
            </div>
          </div>
          
          <div class="grid grid-cols-3 md:grid-cols-4 gap-6">
            ${this.renderYearHeatmap(currentYear, reviewMap, futureMap, today)}
          </div>
        </div>

        <!-- 未来复习计划 -->
        <div class="bg-white rounded-2xl border border-gray-100 p-6">
          <h3 class="font-bold text-gray-900 mb-4">未来 7 天复习计划</h3>
          ${this.renderUpcomingReviews(cards, today)}
        </div>

        <!-- 最近复习详情 -->
        <div class="bg-white rounded-2xl border border-gray-100 p-6">
          <h3 class="font-bold text-gray-900 mb-4">最近复习记录</h3>
          ${this.renderRecentReviews(cards)}
        </div>
      </div>
    `;
  },

  renderYearHeatmap(year, reviewMap, futureMap, today) {
    const months = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
    let html = '';

    for (let month = 0; month < 12; month++) {
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0=周日

      html += `
        <div class="flex flex-col items-center">
          <span class="text-sm font-medium text-gray-500 mb-3">${months[month]}</span>
          <div class="grid grid-cols-7 gap-1.5">
            ${Array.from({ length: firstDayOfWeek }, () => `<div class="w-4 h-4"></div>`).join('')}
            ${Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1;
              const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const isFuture = dateStr > today;
              let color = 'bg-gray-100';
              let title = `${dateStr}`;

              if (isFuture) {
                const futureCount = futureMap[dateStr] || 0;
                if (futureCount >= 5) color = 'bg-indigo-600';
                else if (futureCount >= 3) color = 'bg-indigo-400';
                else if (futureCount >= 1) color = 'bg-indigo-200';
                title += futureCount > 0 ? `: 计划复习 ${futureCount} 个` : ': 无计划';
              } else {
                const count = reviewMap[dateStr] || 0;
                if (count >= 5) color = 'bg-green-600';
                else if (count >= 3) color = 'bg-green-400';
                else if (count >= 1) color = 'bg-green-200';
                title += count > 0 ? `: 复习 ${count} 次` : ': 无记录';
              }

              // 今天高亮 — 使用 outline 避免 ring 导致视觉异常
              const isToday = dateStr === today;
              const todayClass = isToday ? 'outline outline-2 outline-offset-1 outline-primary' : '';

              return `<div class="w-4 h-4 rounded-sm ${color} ${todayClass} heatmap-cell cursor-pointer" title="${title}"></div>`;
            }).join('')}
          </div>
        </div>
      `;
    }

    return html;
  },

  renderUpcomingReviews(cards, today) {
    // 构建未来7天的复习计划
    const upcoming = [];
    for (let i = 0; i <= 7; i++) {
      const d = Algorithm.addDays(new Date(today), i);
      const dateStr = Algorithm.formatDate(d);
      const dayCards = cards.filter(c => c.nextReviewAt === dateStr);
      if (dayCards.length > 0) {
        upcoming.push({ date: dateStr, cards: dayCards, isToday: i === 0 });
      }
    }

    if (upcoming.length === 0) {
      return `<p class="text-center text-gray-400 py-8">未来 7 天没有复习计划</p>`;
    }

    const weekdayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

    return `
      <div class="space-y-4">
        ${upcoming.map(day => {
          const dateObj = new Date(day.date);
          const weekday = weekdayNames[dateObj.getDay()];
          const monthDay = `${dateObj.getMonth() + 1}月${dateObj.getDate()}日`;
          const diff = Algorithm.diffDays(today, day.date);
          let diffText = '';
          if (diff === 0) diffText = '今天';
          else if (diff === 1) diffText = '明天';
          else diffText = `${diff} 天后`;

          return `
            <div class="border border-gray-100 rounded-xl overflow-hidden">
              <div class="flex items-center justify-between px-4 py-3 ${day.isToday ? 'bg-red-50' : 'bg-gray-50'}">
                <div class="flex items-center gap-3">
                  <span class="text-sm font-semibold ${day.isToday ? 'text-red-600' : 'text-gray-700'}">${monthDay} ${weekday}</span>
                  <span class="text-xs px-2 py-0.5 rounded-full ${day.isToday ? 'bg-red-100 text-red-600' : 'bg-white text-gray-500'}">${diffText}</span>
                </div>
                <span class="text-xs text-gray-400">${day.cards.length} 个待复习</span>
              </div>
              <div class="divide-y divide-gray-50">
                ${day.cards.map(card => {
                  const dueInfo = Algorithm.getDueInfo(card);
                  return `
                    <div class="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition">
                      <div class="w-8 h-8 rounded-lg ${dueInfo.urgent ? 'bg-red-50 text-red-500' : 'bg-gray-100 text-gray-400'} flex items-center justify-center text-sm flex-shrink-0">
                        ${dueInfo.urgent ? '⏰' : '📖'}
                      </div>
                      <span class="text-sm text-gray-700 truncate flex-1">${this.escapeHtml(card.title)}</span>
                      <span class="text-xs px-2 py-0.5 rounded-full ${Algorithm.getMasteryColor(card)}">${Algorithm.getMasteryLabel(card)}</span>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  },

  renderRecentReviews(cards) {
    const reviews = [];
    cards.forEach(card => {
      card.reviewHistory.forEach(h => {
        reviews.push({
          date: h.date,
          title: card.title,
          quality: h.quality,
        });
      });
    });

    reviews.sort((a, b) => new Date(b.date) - new Date(a.date));
    const recent = reviews.slice(0, 20);

    if (recent.length === 0) {
      return `<p class="text-center text-gray-400 py-8">暂无复习记录</p>`;
    }

    const qualityMap = {
      1: { label: '生疏', color: 'text-red-600 bg-red-50' },
      2: { label: '一般', color: 'text-orange-600 bg-orange-50' },
      3: { label: '熟练', color: 'text-blue-600 bg-blue-50' },
      4: { label: '完美', color: 'text-green-600 bg-green-50' },
    };

    return `
      <div class="space-y-3">
        ${recent.map(r => {
          const q = qualityMap[r.quality];
          return `
            <div class="flex items-center justify-between p-3 rounded-xl bg-gray-50">
              <div class="flex items-center gap-3">
                <span class="text-sm text-gray-400 w-24 flex-shrink-0">${r.date}</span>
                <span class="font-medium text-gray-900 truncate max-w-xs">${this.escapeHtml(r.title)}</span>
              </div>
              <span class="text-xs px-2 py-1 rounded-full ${q.color}">${q.label}</span>
            </div>
          `;
        }).join('')}
      </div>
    `;
  },

  escapeHtml(text) {
    return App.escapeHtml(text);
  },
};
