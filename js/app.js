/**
 * MemoLoop - 应用入口
 */

const App = {
  currentDate: null,

  async init() {
    // 等待 Storage 初始化完成（IndexedDB 加载/迁移）
    await Storage.init();

    // 记录页面打开时的日期
    this.currentDate = Algorithm.today();

    // 注册路由
    Router.register('/dashboard', (container) => DashboardView.render(container));
    Router.register('/cards', (container) => CardsView.render(container));
    Router.register('/review', (container) => ReviewView.render(container));
    Router.register('/calendar', (container) => CalendarView.render(container));
    Router.register('/stats', (container) => StatsView.render(container));
    Router.register('/settings', (container) => SettingsView.render(container));

    // 初始化路由
    Router.init();
    // 立即解析当前路由（防止 await Storage.init() 期间 load 事件已过期）
    Router.resolve();

    // 更新导航计数
    this.updateNavCounts();

    // 注册路由切换前清理（防止键盘事件泄漏等副作用）
    Router.onBeforeResolve(() => {
      if (ReviewView._keydownHandler) {
        document.removeEventListener('keydown', ReviewView._keydownHandler);
        ReviewView._keydownHandler = null;
      }
    });

    // 检查是否需要加载演示数据（首次访问）
    this.checkFirstVisit();

    // 启动日期变化检测（防止浏览器长期开启不刷新导致数据过期）
    this.startDateWatcher();
  },

  /**
   * 检测日期是否变化（定时 + 页面可见性变化）
   */
  startDateWatcher() {
    // 每分钟检查一次
    setInterval(() => this.checkDateChange(), 60000);

    // 页面从后台切回前台时立即检查
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        this.checkDateChange();
      }
    });
  },

  checkDateChange() {
    const now = Algorithm.today();
    if (now !== this.currentDate) {
      this.currentDate = now;
      this.onDateChanged();
    }
  },

  onDateChanged() {
    // 更新导航栏计数（待复习数量、今日目标进度等）
    this.updateNavCounts();

    // 如果在复习页面，不强制打断用户，显示提示条
    if (Router.currentRoute === '/review') {
      this.showDateChangeNotice();
    } else {
      // 其他页面安全刷新当前视图，确保日历/仪表盘/卡片列表都基于新日期
      Router.resolve();
    }
  },

  showDateChangeNotice() {
    if (document.getElementById('date-change-banner')) return;

    const banner = document.createElement('div');
    banner.id = 'date-change-banner';
    banner.className = 'fixed top-0 left-0 right-0 z-50 bg-gradient-to-r from-primary to-indigo-700 text-white text-center py-2.5 text-sm font-medium shadow-lg cursor-pointer animate-pulse';
    banner.innerHTML = `
      <span class="inline-flex items-center gap-2">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
        新的一天开始了！点击刷新今日复习任务
      </span>
    `;
    banner.onclick = () => window.location.reload();
    document.body.appendChild(banner);
  },

  updateNavCounts() {
    const cards = Storage.getCards();
    const today = Algorithm.today();
    const dueCount = cards.filter(c => c.nextReviewAt <= today).length;

    // 更新侧边栏数字
    const navBadge = document.getElementById('nav-due-count');
    const mobileBadge = document.getElementById('mobile-due-count');

    if (navBadge) {
      navBadge.textContent = dueCount;
      navBadge.classList.toggle('hidden', dueCount === 0);
    }
    if (mobileBadge) {
      mobileBadge.textContent = dueCount;
      mobileBadge.classList.toggle('hidden', dueCount === 0);
    }

    // 更新今日目标进度
    const reviewedToday = cards.filter(c =>
      c.reviewHistory.some(h => h.date === today)
    ).length;
    const stats = Storage.getStats();
    const goal = stats.dailyGoal;
    const percent = Math.min(100, Math.round((reviewedToday / goal) * 100));

    const currentEl = document.getElementById('sidebar-progress-current');
    const goalEl = document.getElementById('sidebar-progress-goal');
    const barEl = document.getElementById('sidebar-progress-bar');

    if (currentEl) currentEl.textContent = reviewedToday;
    if (goalEl) goalEl.textContent = goal;
    if (barEl) barEl.style.width = percent + '%';
  },

  /**
   * XSS 防护：转义 HTML 特殊字符
   */
  escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML.replace(/'/g, '&#39;');
  },

  checkFirstVisit() {
    const hasVisited = localStorage.getItem('memoloop_visited');
    if (!hasVisited && Storage.getCards().length === 0) {
      // 首次访问且没有数据，可以显示引导或自动加载演示数据
      localStorage.setItem('memoloop_visited', '1');
      // 可选：自动加载演示数据
      // SettingsView.loadDemo();
    }
  },
};

// 启动应用
document.addEventListener('DOMContentLoaded', () => {
  App.init().catch(err => {
    console.error('App init failed:', err);
    document.getElementById('app-content').innerHTML = `
      <div class="flex flex-col items-center justify-center h-64 text-gray-400">
        <svg class="w-16 h-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
        <p class="text-lg">应用启动失败</p>
        <p class="text-sm mt-1">请尝试刷新页面或清除浏览器数据</p>
      </div>
    `;
  });
});
