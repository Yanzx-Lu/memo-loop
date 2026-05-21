/**
 * Stats 统计详情视图
 */

const StatsView = {
  chartInstances: [],

  render(container) {
    this.container = container;
    this.refresh();
  },

  refresh() {
    const cards = Storage.getCards();
    const today = Algorithm.today();

    // 销毁旧图表
    this.chartInstances.forEach(c => c.destroy());
    this.chartInstances = [];

    // 统计数据
    const totalCards = cards.length;
    const dueCards = cards.filter(c => c.nextReviewAt <= today).length;
    const masteredCards = cards.filter(c => c.repetition >= 5 && c.efactor >= 2.5).length;
    const learningCards = cards.filter(c => c.reviewHistory.length > 0 && !(c.repetition >= 5 && c.efactor >= 2.5)).length;
    const newCards = cards.filter(c => c.reviewHistory.length === 0).length;

    // 复习趋势数据（近30天）
    const trendLabels = [];
    const trendData = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = Algorithm.formatDate(d);
      trendLabels.push(`${d.getMonth() + 1}/${d.getDate()}`);

      let count = 0;
      cards.forEach(card => {
        count += card.reviewHistory.filter(h => h.date === dateStr).length;
      });
      trendData.push(count);
    }

    // 掌握度分布
    const qualityDistribution = { 1: 0, 2: 0, 3: 0, 4: 0 };
    cards.forEach(card => {
      const last = card.reviewHistory[card.reviewHistory.length - 1];
      if (last) qualityDistribution[last.quality]++;
    });

    // 标签分布
    const tagCount = {};
    cards.forEach(card => {
      (card.tags || []).forEach(tag => {
        tagCount[tag] = (tagCount[tag] || 0) + 1;
      });
    });
    const sortedTags = Object.entries(tagCount).sort((a, b) => b[1] - a[1]).slice(0, 8);

    this.container.innerHTML = `
      <div class="page-fade-in space-y-6">
        <div>
          <h2 class="text-2xl font-bold text-gray-900">学习统计</h2>
          <p class="text-gray-500 mt-1">数据驱动的学习分析</p>
        </div>

        <!-- 概览卡片 -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div class="bg-white rounded-2xl p-5 border border-gray-100">
            <p class="text-sm text-gray-400">总卡片数</p>
            <p class="text-2xl font-bold text-gray-900 mt-1">${totalCards}</p>
          </div>
          <div class="bg-white rounded-2xl p-5 border border-gray-100">
            <p class="text-sm text-gray-400">今日待复习</p>
            <p class="text-2xl font-bold text-red-600 mt-1">${dueCards}</p>
          </div>
          <div class="bg-white rounded-2xl p-5 border border-gray-100">
            <p class="text-sm text-gray-400">已掌握</p>
            <p class="text-2xl font-bold text-green-600 mt-1">${masteredCards}</p>
          </div>
          <div class="bg-white rounded-2xl p-5 border border-gray-100">
            <p class="text-sm text-gray-400">学习中</p>
            <p class="text-2xl font-bold text-blue-600 mt-1">${learningCards}</p>
          </div>
        </div>

        <!-- 趋势图 -->
        <div class="bg-white rounded-2xl border border-gray-100 p-6">
          <h3 class="font-bold text-gray-900 mb-4">近30天复习趋势</h3>
          <div class="h-64">
            <canvas id="trendChart"></canvas>
          </div>
        </div>

        <div class="grid md:grid-cols-2 gap-6">
          <!-- 掌握度分布 -->
          <div class="bg-white rounded-2xl border border-gray-100 p-6">
            <h3 class="font-bold text-gray-900 mb-4">掌握度分布</h3>
            <div class="h-56 flex items-center justify-center">
              <canvas id="qualityChart"></canvas>
            </div>
            <div class="grid grid-cols-4 gap-2 mt-4 text-center">
              <div><div class="w-3 h-3 rounded-full bg-red-400 mx-auto mb-1"></div><p class="text-xs text-gray-500">生疏 ${qualityDistribution[1]}</p></div>
              <div><div class="w-3 h-3 rounded-full bg-orange-400 mx-auto mb-1"></div><p class="text-xs text-gray-500">一般 ${qualityDistribution[2]}</p></div>
              <div><div class="w-3 h-3 rounded-full bg-blue-400 mx-auto mb-1"></div><p class="text-xs text-gray-500">熟练 ${qualityDistribution[3]}</p></div>
              <div><div class="w-3 h-3 rounded-full bg-green-400 mx-auto mb-1"></div><p class="text-xs text-gray-500">完美 ${qualityDistribution[4]}</p></div>
            </div>
          </div>

          <!-- 标签分布 -->
          <div class="bg-white rounded-2xl border border-gray-100 p-6">
            <h3 class="font-bold text-gray-900 mb-4">标签分布</h3>
            ${sortedTags.length === 0 ? `
              <div class="h-56 flex items-center justify-center text-gray-400">暂无标签数据</div>
            ` : `
              <div class="h-56 flex items-center justify-center">
                <canvas id="tagChart"></canvas>
              </div>
            `}
          </div>
        </div>

        <!-- 学习阶段分布 -->
        <div class="bg-white rounded-2xl border border-gray-100 p-6">
          <h3 class="font-bold text-gray-900 mb-4">学习阶段分布</h3>
          <div class="flex items-center gap-6">
            <div class="flex-1 h-4 bg-gray-100 rounded-full overflow-hidden flex">
              ${totalCards > 0 ? `
                <div class="h-full bg-green-500" style="width: ${(masteredCards / totalCards * 100).toFixed(1)}%"></div>
                <div class="h-full bg-blue-500" style="width: ${(learningCards / totalCards * 100).toFixed(1)}%"></div>
                <div class="h-full bg-gray-300" style="width: ${(newCards / totalCards * 100).toFixed(1)}%"></div>
              ` : ''}
            </div>
          </div>
          <div class="flex gap-6 mt-3 text-sm">
            <div class="flex items-center gap-2">
              <div class="w-3 h-3 rounded-full bg-green-500"></div>
              <span class="text-gray-600">已掌握 (${masteredCards})</span>
            </div>
            <div class="flex items-center gap-2">
              <div class="w-3 h-3 rounded-full bg-blue-500"></div>
              <span class="text-gray-600">学习中 (${learningCards})</span>
            </div>
            <div class="flex items-center gap-2">
              <div class="w-3 h-3 rounded-full bg-gray-300"></div>
              <span class="text-gray-600">未开始 (${newCards})</span>
            </div>
          </div>
        </div>
      </div>
    `;

    // 初始化图表
    setTimeout(() => {
      this.initTrendChart(trendLabels, trendData);
      this.initQualityChart(qualityDistribution);
      if (sortedTags.length > 0) {
        this.initTagChart(sortedTags);
      }
    }, 100);
  },

  initTrendChart(labels, data) {
    const ctx = document.getElementById('trendChart');
    if (!ctx) return;
    const chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: '复习次数',
          data,
          borderColor: '#4f46e5',
          backgroundColor: 'rgba(79, 70, 229, 0.1)',
          fill: true,
          tension: 0.4,
          pointRadius: 2,
          pointHoverRadius: 5,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1 },
            grid: { color: '#f3f4f6' },
          },
          x: {
            grid: { display: false },
            ticks: { maxTicksLimit: 7 },
          },
        },
      },
    });
    this.chartInstances.push(chart);
  },

  initQualityChart(distribution) {
    const ctx = document.getElementById('qualityChart');
    if (!ctx) return;
    const chart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['生疏', '一般', '熟练', '完美'],
        datasets: [{
          data: [distribution[1], distribution[2], distribution[3], distribution[4]],
          backgroundColor: ['#f87171', '#fb923c', '#60a5fa', '#4ade80'],
          borderWidth: 0,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
          legend: { display: false },
        },
      },
    });
    this.chartInstances.push(chart);
  },

  initTagChart(tags) {
    const ctx = document.getElementById('tagChart');
    if (!ctx) return;
    const chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: tags.map(t => t[0]),
        datasets: [{
          label: '卡片数',
          data: tags.map(t => t[1]),
          backgroundColor: '#818cf8',
          borderRadius: 6,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1 },
            grid: { color: '#f3f4f6' },
          },
          x: {
            grid: { display: false },
          },
        },
      },
    });
    this.chartInstances.push(chart);
  },
};
