/**
 * MemoLoop - 数据存储层
 * 基于 IndexedDB + 内存缓存，保持对外同步接口
 * 容量限制：IndexedDB 通常为 50MB+（按磁盘空间动态分配）
 */

const Storage = {
  DB_NAME: 'memoloop_db',
  DB_VERSION: 1,

  // IndexedDB 实例
  _db: null,
  // 内存缓存：{ cards: [], stats: {}, meta: {} }
  _memoryData: null,
  // 防抖写入定时器
  _persistTimer: null,
  // 是否已初始化
  _ready: false,

  /**
   * 异步初始化（必须在 App.init() 之前完成）
   */
  async init() {
    if (this._ready) return;
    this._db = await this._openDB();
    this._memoryData = await this._loadFromDB();

    // 首次启动：从 LocalStorage 自动迁移
    if (!this._memoryData.meta?.migrated) {
      await this._migrateFromLocalStorage();
    }

    this._ready = true;
  },

  /**
   * 打开/创建 IndexedDB
   */
  _openDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains('cards')) {
          db.createObjectStore('cards', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('stats')) {
          db.createObjectStore('stats');
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta');
        }
      };
    });
  },

  /**
   * 从 IndexedDB 加载全部数据到内存
   */
  _loadFromDB() {
    return new Promise((resolve, reject) => {
      const result = this.getDefaultData();

      const tx = this._db.transaction(['cards', 'stats', 'meta'], 'readonly');

      // 加载所有卡片
      const cardStore = tx.objectStore('cards');
      cardStore.getAll().onsuccess = (e) => {
        result.cards = e.target.result || [];
      };

      // 加载 stats
      const statsStore = tx.objectStore('stats');
      statsStore.get('global').onsuccess = (e) => {
        if (e.target.result) {
          result.stats = { ...result.stats, ...e.target.result };
        }
      };

      // 加载 meta
      const metaStore = tx.objectStore('meta');
      metaStore.get('meta').onsuccess = (e) => {
        if (e.target.result) {
          result.meta = e.target.result;
        }
      };

      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error);
    });
  },

  /**
   * 后台持久化：将内存数据写入 IndexedDB
   */
  _writeToDB() {
    return new Promise((resolve, reject) => {
      const tx = this._db.transaction(['cards', 'stats', 'meta'], 'readwrite');

      const cardStore = tx.objectStore('cards');
      const statsStore = tx.objectStore('stats');
      const metaStore = tx.objectStore('meta');

      // 清空后批量写入卡片（简单粗暴但可靠）
      cardStore.clear().onsuccess = () => {
        this._memoryData.cards.forEach(card => {
          cardStore.put(card);
        });
      };

      statsStore.put(this._memoryData.stats, 'global');
      metaStore.put(this._memoryData.meta || {}, 'meta');

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  /**
   * 防抖持久化：合并多次写操作为一次 DB 写入
   */
  _schedulePersist() {
    if (this._persistTimer) clearTimeout(this._persistTimer);
    this._persistTimer = setTimeout(() => {
      this._persistTimer = null;
      this._writeToDB().catch(err => {
        console.error('IndexedDB persist error:', err);
      });
    }, 300);
  },

  /**
   * LocalStorage → IndexedDB 自动迁移
   */
  async _migrateFromLocalStorage() {
    // 如果 IndexedDB 已经有数据（如导入或加载过演示数据），跳过迁移
    if (this._memoryData.cards.length > 0) {
      this._memoryData.meta = { ...(this._memoryData.meta || {}), migrated: true, migratedAt: Date.now() };
      await this._writeToDB();
      return;
    }

    try {
      const raw = localStorage.getItem('memoloop_data');
      if (raw) {
        const oldData = JSON.parse(raw);
        this._memoryData = {
          ...this.getDefaultData(),
          ...oldData,
          stats: { ...this.getDefaultData().stats, ...(oldData.stats || {}) },
        };
        await this._writeToDB();
        localStorage.removeItem('memoloop_data');
      }
    } catch (e) {
      console.error('Migration error:', e);
    }
    this._memoryData.meta = { ...(this._memoryData.meta || {}), migrated: true, migratedAt: Date.now() };
    await this._writeToDB();
  },

  /**
   * 初始化默认数据结构
   */
  getDefaultData() {
    return {
      version: 1,
      cards: [],
      stats: {
        streakDays: 0,
        lastStudyDate: null,
        dailyGoal: 10,
      },
      meta: {},
    };
  },

  /**
   * 读取全部数据（同步，返回内存缓存）
   */
  load() {
    return this._memoryData;
  },

  /**
   * 保存全部数据（同步更新内存 + 后台持久化）
   */
  save(data) {
    this._memoryData = {
      ...this._memoryData,
      ...data,
      stats: { ...this._memoryData.stats, ...(data.stats || {}) },
    };
    this._schedulePersist();
    return true;
  },

  /**
   * 获取所有卡片（同步）
   */
  getCards() {
    return this._memoryData.cards;
  },

  /**
   * 根据 ID 获取卡片（同步）
   */
  getCard(id) {
    return this._memoryData.cards.find(c => c.id === id);
  },

  /**
   * 添加/更新卡片（同步更新内存 + 后台持久化）
   */
  saveCard(card) {
    // reviewHistory 截断：防止无限增长，保留最近 50 条足够统计和回溯
    const MAX_HISTORY = 50;
    if (card.reviewHistory?.length > MAX_HISTORY) {
      card.reviewHistory = card.reviewHistory.slice(-MAX_HISTORY);
    }

    const idx = this._memoryData.cards.findIndex(c => c.id === card.id);
    if (idx >= 0) {
      this._memoryData.cards[idx] = { ...this._memoryData.cards[idx], ...card };
    } else {
      this._memoryData.cards.push(card);
    }
    this._schedulePersist();
    return card;
  },

  /**
   * 删除卡片
   */
  deleteCard(id) {
    this._memoryData.cards = this._memoryData.cards.filter(c => c.id !== id);
    this._schedulePersist();
  },

  /**
   * 更新学习统计（连续天数等）
   */
  updateStatsAfterReview() {
    const today = Algorithm.today();
    const stats = this._memoryData.stats;

    if (stats.lastStudyDate === today) {
      // 今天已经学过，不增加 streak
    } else if (stats.lastStudyDate === Algorithm.formatDate(Algorithm.addDays(new Date(today), -1))) {
      stats.streakDays += 1;
    } else {
      stats.streakDays = 1;
    }

    stats.lastStudyDate = today;
    this._schedulePersist();
  },

  /**
   * 获取统计数据（同步）
   */
  getStats() {
    return this._memoryData.stats;
  },

  /**
   * 设置每日目标
   */
  setDailyGoal(goal) {
    this._memoryData.stats.dailyGoal = goal;
    this._schedulePersist();
  },

  /**
   * 导出数据为 JSON 文件（从内存组装）
   */
  exportToFile() {
    const data = {
      version: this._memoryData.version,
      cards: this._memoryData.cards,
      stats: this._memoryData.stats,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `memoloop_backup_${Algorithm.today()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  /**
   * 从 JSON 文件导入数据（合并或覆盖）
   */
  importFromFile(file, overwrite = false) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const imported = JSON.parse(e.target.result);
          if (!imported.cards || !Array.isArray(imported.cards)) {
            throw new Error('文件格式不正确');
          }

          if (overwrite) {
            this._memoryData = {
              ...this.getDefaultData(),
              ...imported,
              stats: { ...this.getDefaultData().stats, ...(imported.stats || {}) },
            };
          } else {
            const existingIds = new Set(this._memoryData.cards.map(c => c.id));
            imported.cards.forEach(c => {
              if (!existingIds.has(c.id)) {
                this._memoryData.cards.push(c);
              }
            });
          }

          await this._writeToDB();
          resolve(true);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error('文件读取失败'));
      reader.readAsText(file);
    });
  },

  /**
   * 清空所有数据
   */
  async clearAll() {
    localStorage.removeItem('memoloop_data');
    if (this._db) {
      const tx = this._db.transaction(['cards', 'stats', 'meta'], 'readwrite');
      tx.objectStore('cards').clear();
      tx.objectStore('stats').clear();
      tx.objectStore('meta').clear();
      await new Promise((resolve, reject) => {
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    }
    this._memoryData = this.getDefaultData();
  },

  /**
   * 加载演示数据
   */
  loadDemoData(demoData) {
    this._memoryData = {
      ...this.getDefaultData(),
      ...demoData,
      stats: { ...this.getDefaultData().stats, ...(demoData.stats || {}) },
    };
    this._schedulePersist();
  },
};
