const fs = require('fs');
const path = require('path');

// Tracks live session telemetry snapshots every 10s & compiles Post-LIVE GMV + Conversion Scorecard
class LiveSessionScorecardTracker {
  constructor(scratchDir) {
    this.scratchDir = scratchDir;
    this.active = false;
    this.startedAt = 0;
    this.mode = 'rtmps';
    this.initialOrders = null;
    this.peakViewers = 0;
    this.samples = [];
    this.pinDurationsByTitle = {};
    this.lastSampleTs = 0;
    this.lastPushTs = 0;
    this.questionsPinnedCount = 0;
    this.clipsSavedCount = 0;
    this.reconnectCount = 0;
    this.lastScorecard = null;
  }

  start(mode = 'rtmps', currentTelemetry = {}) {
    this.active = true;
    this.startedAt = Date.now();
    this.mode = mode;
    this.initialOrders = typeof currentTelemetry.ordersTotal === 'number' ? currentTelemetry.ordersTotal : 0;
    this.peakViewers = Number(currentTelemetry.viewers) || 0;
    this.samples = [];
    this.pinDurationsByTitle = {};
    this.lastSampleTs = Date.now();
    this.lastPushTs = 0;
    this.questionsPinnedCount = 0;
    this.clipsSavedCount = 0;
    this.reconnectCount = 0;
    this.recordSample(currentTelemetry, true);
  }

  recordQuestionPinned() {
    if (this.active) this.questionsPinnedCount += 1;
  }

  recordClipSaved() {
    if (this.active) this.clipsSavedCount += 1;
  }

  recordReconnect() {
    if (this.active) this.reconnectCount += 1;
  }

  recordSample(telemetry = {}, forcePush = false) {
    if (!this.active) return;
    const now = Date.now();
    const dtSec = Math.max(0, (now - this.lastSampleTs) / 1000);
    this.lastSampleTs = now;

    const v = Number(telemetry.viewers) || 0;
    if (v > this.peakViewers) this.peakViewers = v;
    const ord = Number(telemetry.ordersTotal) || 0;
    if (this.initialOrders === null) this.initialOrders = ord;

    const pinTitle = telemetry.pinnedProduct && telemetry.pinnedProduct.title
      ? String(telemetry.pinnedProduct.title).trim()
      : '';
    if (pinTitle && dtSec > 0 && dtSec < 60) {
      this.pinDurationsByTitle[pinTitle] = (this.pinDurationsByTitle[pinTitle] || 0) + dtSec;
    }

    // Enforce 10s sample interval (720 * 10s = 2 full hours of LIVE telemetry history)
    if (forcePush || this.samples.length === 0 || now - this.lastPushTs >= 10000) {
      this.lastPushTs = now;
      this.samples.push({
        tSec: Math.round((now - this.startedAt) / 1000),
        viewers: v,
        orders: ord,
        gmvText: telemetry.gmvText || '',
        pinnedTitle: pinTitle
      });
      if (this.samples.length > 720) this.samples.shift();
    }
  }

  finish(finalTelemetry = {}) {
    this.recordSample(finalTelemetry, true);
    const endedAt = Date.now();
    const durationSec = Math.max(1, Math.round((endedAt - (this.startedAt || endedAt)) / 1000));
    const endOrders = Number(finalTelemetry.ordersTotal) || 0;
    const ordersGained = Math.max(0, endOrders - (this.initialOrders || 0));

    let gmvNum = 0;
    const gmvMatch = String(finalTelemetry.gmvText || '').replace(/,/g, '').match(/\$([0-9]+(?:\.[0-9]+)?)/);
    if (gmvMatch) gmvNum = parseFloat(gmvMatch[1]) || 0;
    const hourlyGmvPace = durationSec >= 30 && gmvNum > 0
      ? Math.round((gmvNum / durationSec) * 3600)
      : 0;

    let topPinnedProduct = (finalTelemetry.pinnedProduct && finalTelemetry.pinnedProduct.title) || 'None pinned';
    let bestPinSec = 0;
    Object.keys(this.pinDurationsByTitle).forEach((k) => {
      if (this.pinDurationsByTitle[k] > bestPinSec) {
        bestPinSec = this.pinDurationsByTitle[k];
        topPinnedProduct = k;
      }
    });

    const avgViewers = this.samples.length
      ? Math.round(this.samples.reduce((a, s) => a + s.viewers, 0) / this.samples.length)
      : this.peakViewers;

    const scorecard = {
      id: `scorecard_${endedAt}`,
      startedAt: new Date(this.startedAt || endedAt).toISOString(),
      endedAt: new Date(endedAt).toISOString(),
      mode: this.mode,
      handle: finalTelemetry.handle || '@shop_live',
      durationSec,
      peakViewers: this.peakViewers,
      avgViewers,
      ordersTotal: endOrders,
      ordersGained,
      gmvText: finalTelemetry.gmvText || (ordersGained > 0 ? `${ordersGained} orders` : '$0'),
      hourlyGmvPace: hourlyGmvPace > 0 ? `$${hourlyGmvPace.toLocaleString()}/hr` : '--',
      topPinnedProduct,
      questionsPinnedCount: this.questionsPinnedCount,
      clipsSavedCount: this.clipsSavedCount,
      reconnectCount: this.reconnectCount
    };

    this.active = false;
    this.lastScorecard = scorecard;
    try {
      const scPath = path.join(this.scratchDir, 'latest_live_scorecard.json');
      fs.writeFileSync(scPath, JSON.stringify(scorecard, null, 2), 'utf8');
    } catch (e) {}
    return scorecard;
  }
}

module.exports = {
  LiveSessionScorecardTracker
};
