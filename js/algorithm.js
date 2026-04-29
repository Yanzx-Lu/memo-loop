/**
 * MemoLoop - SM-2 间隔重复算法简化版
 */

const Algorithm = {
  /**
   * 根据评分计算新的复习状态
   * @param {Object} card - 当前卡片
   * @param {number} quality - 评分 1-4 (1生疏, 2一般, 3熟练, 4完美)
   * @returns {Object} - 更新后的卡片字段
   */
  review(card, quality) {
    let { interval = 0, repetition = 0, efactor = 2.5 } = card;

    // EF 下限保护
    const MIN_EF = 1.3;

    if (quality >= 3) {
      // 成功回忆
      if (repetition === 0) {
        interval = 1;
      } else if (repetition === 1) {
        interval = 3;
      } else {
        interval = Math.round(interval * efactor);
      }
      repetition += 1;

      // 完美回忆时 EF 微增
      if (quality === 4) {
        efactor += 0.1;
      }
    } else {
      // 回忆失败，重置
      interval = 1;
      repetition = 0;
      efactor -= 0.2;
    }

    // EF 不能低于最小值
    efactor = Math.max(MIN_EF, efactor);

    // 熟练但不是完美时，interval 打个小折扣
    if (quality === 3 && repetition > 1) {
      interval = Math.round(interval * 0.8);
      if (interval < 1) interval = 1;
    }

    // 计算下次复习日期
    const nextReviewAt = this.addDays(new Date(), interval);

    return {
      interval,
      repetition,
      efactor,
      nextReviewAt: this.formatDate(nextReviewAt),
    };
  },

  /**
   * 计算从今天起 N 天后的日期
   */
  addDays(date, days) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  },

  /**
   * 格式化日期为 YYYY-MM-DD
   */
  formatDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  },

  /**
   * 获取今天的日期字符串
   */
  today() {
    return this.formatDate(new Date());
  },

  /**
   * 判断某张卡片今天是否需要复习
   */
  isDueToday(card) {
    return card.nextReviewAt <= this.today();
  },

  /**
   * 获取卡片掌握度标签
   */
  getMasteryLabel(card) {
    if (card.repetition >= 5 && card.efactor >= 2.5) return '已掌握';
    if (card.repetition >= 2) return '较熟悉';
    return '学习中';
  },

  /**
   * 获取掌握度颜色类
   */
  getMasteryColor(card) {
    if (card.repetition >= 5 && card.efactor >= 2.5) return 'text-green-600 bg-green-50';
    if (card.repetition >= 2) return 'text-blue-600 bg-blue-50';
    return 'text-amber-600 bg-amber-50';
  },

  /**
   * 获取距离下次复习的友好提示
   */
  getDueInfo(card) {
    const today = this.today();
    const nextDate = card.nextReviewAt;
    const todayObj = new Date(today);
    const nextObj = new Date(nextDate);
    const diffMs = nextObj.getTime() - todayObj.getTime();
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return { text: `已逾期 ${Math.abs(diffDays)} 天`, color: 'text-red-600', bg: 'bg-red-50', urgent: true };
    }
    if (diffDays === 0) {
      return { text: '今天复习', color: 'text-red-600', bg: 'bg-red-50', urgent: true };
    }
    if (diffDays === 1) {
      return { text: '明天复习', color: 'text-orange-500', bg: 'bg-orange-50', urgent: false };
    }
    if (diffDays <= 3) {
      return { text: `${diffDays} 天后复习`, color: 'text-amber-500', bg: 'bg-amber-50', urgent: false };
    }
    if (diffDays <= 7) {
      return { text: `${diffDays} 天后复习`, color: 'text-blue-500', bg: 'bg-blue-50', urgent: false };
    }
    return { text: `${diffDays} 天后复习`, color: 'text-gray-400', bg: 'bg-gray-50', urgent: false };
  },

  /**
   * 计算两个日期相差的天数
   */
  diffDays(dateStr1, dateStr2) {
    const d1 = new Date(dateStr1);
    const d2 = new Date(dateStr2);
    return Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
  },

  /**
   * 预览选择某评分后的下次复习间隔（天数）
   */
  previewNextInterval(card, quality) {
    let { interval = 0, repetition = 0, efactor = 2.5 } = card;
    const MIN_EF = 1.3;

    if (quality >= 3) {
      if (repetition === 0) interval = 1;
      else if (repetition === 1) interval = 3;
      else interval = Math.round(interval * efactor);
      repetition += 1;
      if (quality === 4) efactor += 0.1;
    } else {
      interval = 1;
      repetition = 0;
      efactor -= 0.2;
    }

    efactor = Math.max(MIN_EF, efactor);
    if (quality === 3 && repetition > 1) {
      interval = Math.round(interval * 0.8);
      if (interval < 1) interval = 1;
    }

    return interval;
  },

  /**
   * 格式化间隔为友好文本
   */
  formatInterval(days) {
    if (days === 1) return '明天';
    if (days === 2) return '后天';
    if (days <= 7) return `${days} 天后`;
    if (days <= 30) return `${days} 天后`;
    return `${Math.round(days / 30)} 月后`;
  },
};
