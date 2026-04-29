/**
 * Settings 设置与数据视图
 */

const SettingsView = {
  render(container) {
    const stats = Storage.getStats();
    const data = Storage.load();

    container.innerHTML = `
      <div class="page-fade-in space-y-6 max-w-2xl">
        <div>
          <h2 class="text-2xl font-bold text-gray-900">设置</h2>
          <p class="text-gray-500 mt-1">管理你的学习数据</p>
        </div>

        <!-- 每日目标 -->
        <div class="bg-white rounded-2xl border border-gray-100 p-6">
          <h3 class="font-bold text-gray-900 mb-4">每日目标</h3>
          <div class="flex items-center gap-4">
            <input type="range" min="1" max="50" value="${stats.dailyGoal}"
              oninput="SettingsView.updateGoalDisplay(this.value)"
              onchange="SettingsView.saveGoal(this.value)"
              class="flex-1 accent-primary">
            <span id="goal-display" class="text-2xl font-bold text-primary w-16 text-right">${stats.dailyGoal}</span>
          </div>
          <p class="text-sm text-gray-400 mt-2">建议每天复习 5-15 个卡片，保持适度节奏</p>
        </div>

        <!-- 数据管理 -->
        <div class="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
          <h3 class="font-bold text-gray-900">数据管理</h3>

          <div class="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
            <div>
              <p class="font-medium text-gray-900">导出数据</p>
              <p class="text-sm text-gray-500">将所有卡片和复习记录导出为 JSON 文件</p>
            </div>
            <button onclick="Storage.exportToFile()" class="px-4 py-2 bg-white border border-gray-200 rounded-xl text-gray-700 font-medium hover:bg-gray-50 transition btn-press flex items-center gap-2">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
              导出
            </button>
          </div>

          <div class="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
            <div>
              <p class="font-medium text-gray-900">导入数据</p>
              <p class="text-sm text-gray-500">从 JSON 文件恢复或合并数据</p>
            </div>
            <div class="flex gap-2">
              <label class="px-4 py-2 bg-white border border-gray-200 rounded-xl text-gray-700 font-medium hover:bg-gray-50 transition btn-press cursor-pointer flex items-center gap-2">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path></svg>
                导入
                <input type="file" accept=".json" class="hidden" onchange="SettingsView.handleImport(event)">
              </label>
            </div>
          </div>

          <div class="flex items-center justify-between p-4 bg-red-50 rounded-xl border border-red-100">
            <div>
              <p class="font-medium text-red-700">清空所有数据</p>
              <p class="text-sm text-red-500">此操作不可恢复，请确保已导出备份</p>
            </div>
            <button onclick="SettingsView.clearAll()" class="px-4 py-2 bg-white border border-red-200 rounded-xl text-red-600 font-medium hover:bg-red-100 transition btn-press">
              清空
            </button>
          </div>
        </div>

        <!-- 演示数据 -->
        <div class="bg-white rounded-2xl border border-gray-100 p-6">
          <h3 class="font-bold text-gray-900 mb-4">演示数据</h3>
          <p class="text-sm text-gray-500 mb-4">首次使用可以加载演示数据，体验完整功能</p>
          <button onclick="SettingsView.loadDemo()" class="px-4 py-2 bg-primary text-white rounded-xl font-medium hover:bg-indigo-700 transition btn-press">
            加载演示数据
          </button>
        </div>

        <!-- 关于 -->
        <div class="bg-white rounded-2xl border border-gray-100 p-6">
          <h3 class="font-bold text-gray-900 mb-2">关于 MemoLoop</h3>
          <p class="text-sm text-gray-500">基于 SM-2 间隔重复算法的学习工具。数据完全存储在本地浏览器中，不会上传到任何服务器。</p>
          <div class="flex gap-4 mt-4 text-xs text-gray-400">
            <span>版本 1.0</span>
            <span>本地存储</span>
            <span>离线可用</span>
          </div>
        </div>
      </div>
    `;
  },

  updateGoalDisplay(val) {
    const el = document.getElementById('goal-display');
    if (el) el.textContent = val;
  },

  saveGoal(val) {
    Storage.setDailyGoal(parseInt(val));
    App.updateNavCounts();
  },

  async handleImport(e) {
    const file = e.target.files[0];
    if (!file) return;

    const mode = confirm('点击「确定」覆盖现有数据，点击「取消」合并数据（跳过重复）');
    try {
      await Storage.importFromFile(file, mode);
      alert('导入成功！');
      Router.resolve();
      App.updateNavCounts();
    } catch (err) {
      alert('导入失败：' + err.message);
    }
    e.target.value = '';
  },

  async clearAll() {
    if (!confirm('确定要清空所有数据吗？此操作不可恢复！')) return;
    if (!confirm('再次确认：你真的要删除所有学习记录吗？')) return;
    await Storage.clearAll();
    alert('数据已清空');
    Router.resolve();
    App.updateNavCounts();
  },

  loadDemo() {
    const demoData = {
      "version": 1,
      "cards": [
        {
          "id": "demo-001",
          "title": "艾宾浩斯遗忘曲线",
          "content": "德国心理学家艾宾浩斯(Hermann Ebbinghaus)发现的记忆遗忘规律。\n\n关键发现：\n- 遗忘在学习后20分钟开始\n- 1小时后保留约44%\n- 1天后保留约34%\n- 1个月后保留约21%\n\n核心启示：在遗忘临界点进行复习，可以用最少的时间达到最好的记忆效果。",
          "tags": ["心理学", "学习方法"],
          "createdAt": "2026-04-20",
          "nextReviewAt": "2026-04-29",
          "interval": 1,
          "repetition": 3,
          "efactor": 2.5,
          "reviewHistory": [
            { "date": "2026-04-20", "quality": 3 },
            { "date": "2026-04-21", "quality": 4 },
            { "date": "2026-04-24", "quality": 3 }
          ]
        },
        {
          "id": "demo-002",
          "title": "JavaScript 闭包 Closure",
          "content": "闭包是指函数能够记住并访问它的词法作用域，即使这个函数在当前作用域之外执行。\n\n```js\nfunction makeCounter() {\n  let count = 0;\n  return function() {\n    return ++count;\n  };\n}\nconst counter = makeCounter();\ncounter(); // 1\ncounter(); // 2\n```\n\n闭包的应用：\n- 数据私有化\n- 函数工厂\n- 柯里化\n- 防抖/节流",
          "tags": ["前端", "JavaScript"],
          "createdAt": "2026-04-22",
          "nextReviewAt": "2026-04-29",
          "interval": 1,
          "repetition": 2,
          "efactor": 2.3,
          "reviewHistory": [
            { "date": "2026-04-22", "quality": 2 },
            { "date": "2026-04-23", "quality": 3 }
          ]
        },
        {
          "id": "demo-003",
          "title": "HTTP 状态码 301 vs 302",
          "content": "301 Moved Permanently（永久重定向）\n- 搜索引擎会更新 URL\n- 缓存友好\n- 用于域名变更、协议升级\n\n302 Found（临时重定向）\n- 搜索引擎保留原 URL\n- 每次请求都会重新访问原地址\n- 用于临时维护、A/B 测试",
          "tags": ["网络", "HTTP"],
          "createdAt": "2026-04-25",
          "nextReviewAt": "2026-04-30",
          "interval": 5,
          "repetition": 1,
          "efactor": 2.5,
          "reviewHistory": [
            { "date": "2026-04-25", "quality": 4 }
          ]
        },
        {
          "id": "demo-004",
          "title": "SM-2 间隔重复算法",
          "content": "由 Piotr Wozniak 提出的 SuperMemo-2 算法核心公式：\n\nEF' = EF + (0.1 - (5-q) × (0.08 + (5-q) × 0.02))\n\n其中 q 为评分(0-5)，EF 为简易度因子。\n\n间隔计算：\n- I(1) = 1天\n- I(2) = 3天\n- I(n) = I(n-1) × EF\n\n评分影响：\n- 完美回忆 → 间隔指数增长\n- 回忆失败 → 重置间隔",
          "tags": ["算法", "学习方法"],
          "createdAt": "2026-04-26",
          "nextReviewAt": "2026-04-29",
          "interval": 3,
          "repetition": 2,
          "efactor": 2.6,
          "reviewHistory": [
            { "date": "2026-04-26", "quality": 3 },
            { "date": "2026-04-28", "quality": 4 }
          ]
        },
        {
          "id": "demo-005",
          "title": "费曼学习法 Feynman Technique",
          "content": "理查德·费曼提出的高效学习方法，分四步：\n\n1. 选择一个概念\n2. 假装教给一个孩子（用简单语言）\n3. 发现理解 gaps，回到源材料\n4. 简化和使用类比\n\n核心原则：如果你不能简单地解释它，你就还没有真正理解它。",
          "tags": ["学习方法"],
          "createdAt": "2026-04-27",
          "nextReviewAt": "2026-04-29",
          "interval": 2,
          "repetition": 1,
          "efactor": 2.5,
          "reviewHistory": [
            { "date": "2026-04-27", "quality": 3 }
          ]
        }
      ],
      "stats": {
        "streakDays": 5,
        "lastStudyDate": "2026-04-28",
        "dailyGoal": 10
      }
    };
    Storage.loadDemoData(demoData);
    alert('演示数据已加载！');
    Router.navigate('#/dashboard');
    App.updateNavCounts();
  },
};
