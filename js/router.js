/**
 * MemoLoop - Hash 路由管理
 */

const Router = {
  routes: {},
  currentRoute: null,
  beforeHandlers: [],

  /**
   * 注册路由
   */
  register(path, handler) {
    this.routes[path] = handler;
  },

  /**
   * 解析当前 hash
   */
  parse() {
    const hash = window.location.hash || '#/dashboard';
    return hash.replace('#', '').split('?')[0] || '/dashboard';
  },

  /**
   * 获取查询参数
   */
  getQuery() {
    const hash = window.location.hash || '';
    const queryString = hash.split('?')[1] || '';
    const params = {};
    queryString.split('&').forEach(pair => {
      const [k, v] = pair.split('=');
      if (k) params[decodeURIComponent(k)] = decodeURIComponent(v || '');
    });
    return params;
  },

  /**
   * 导航到指定路径
   */
  navigate(path) {
    window.location.hash = path;
  },

  /**
   * 执行当前路由对应的处理器
   */
  resolve() {
    // 触发路由切换前回调（清理当前视图副作用）
    this.beforeHandlers.forEach(h => h());

    const path = this.parse();
    this.currentRoute = path;

    // 更新导航栏激活状态
    document.querySelectorAll('[data-nav]').forEach(el => {
      const navPath = el.getAttribute('data-nav');
      if (navPath === path) {
        el.classList.add('text-indigo-600', 'bg-indigo-50');
        el.classList.remove('text-gray-500');
      } else {
        el.classList.remove('text-indigo-600', 'bg-indigo-50');
        el.classList.add('text-gray-500');
      }
    });

    const app = document.getElementById('app-content');
    app.innerHTML = '<div class="flex items-center justify-center h-64"><div class="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div></div>';

    const handler = this.routes[path];
    if (handler) {
      // 给一个小延迟让 loading 有机会显示
      setTimeout(() => {
        app.innerHTML = '';
        handler(app);
      }, 50);
    } else {
      app.innerHTML = `
        <div class="flex flex-col items-center justify-center h-64 text-gray-400">
          <svg class="w-16 h-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          <p class="text-lg">页面不存在</p>
          <a href="#/dashboard" class="mt-2 text-indigo-600 hover:underline">返回首页</a>
        </div>
      `;
    }
  },

  /**
   * 注册路由切换前回调（用于清理当前视图副作用）
   */
  onBeforeResolve(handler) {
    this.beforeHandlers.push(handler);
  },

  /**
   * 初始化路由监听
   */
  init() {
    window.addEventListener('hashchange', () => this.resolve());
    window.addEventListener('load', () => this.resolve());
  },
};
