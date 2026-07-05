/**
 * runtime-metrics.js
 * Collects runtime metrics: planning duration, token usage, validation failures,
 * retry count, artifact count, memory hits, context size.
 */

const fs = require("fs");
const path = require("path");

class RuntimeMetrics {
  constructor() {
    this.sessions = {};
    this.currentSession = null;
  }

  startSession(projectName) {
    this.currentSession = {
      projectName,
      startTime: Date.now(),
      events: [],
      counters: {
        planningDuration: 0,
        tokenUsage: 0,
        validationFailures: 0,
        retryCount: 0,
        artifactCount: 0,
        memoryHits: 0,
        cacheHits: 0,
        contextSize: 0,
        stateTransitions: 0,
        conflictResolutions: 0
      },
      timers: {},
      history: []
    };
    this.sessions[projectName] = this.currentSession;
    return this.currentSession;
  }

  getSession(projectName) {
    if (!this.sessions[projectName]) {
      return this.startSession(projectName);
    }
    this.currentSession = this.sessions[projectName];
    return this.currentSession;
  }

  startTimer(name) {
    if (!this.currentSession) return;
    this.currentSession.timers[name] = Date.now();
  }

  stopTimer(name) {
    if (!this.currentSession) return;
    const start = this.currentSession.timers[name];
    if (start) {
      const duration = Date.now() - start;
      this.currentSession.counters[name] = (this.currentSession.counters[name] || 0) + duration;
      delete this.currentSession.timers[name];
      return duration;
    }
    return 0;
  }

  increment(counter, value = 1) {
    if (!this.currentSession) return;
    if (this.currentSession.counters[counter] !== undefined) {
      this.currentSession.counters[counter] += value;
    }
  }

  record(metric, value) {
    if (!this.currentSession) return;
    this.currentSession.counters[metric] = value;
  }

  trackEvent(eventType, data = {}) {
    if (!this.currentSession) return;
    this.currentSession.events.push({
      type: eventType,
      timestamp: new Date().toISOString(),
      ...data
    });
  }

  getReport(projectName) {
    const session = this.sessions[projectName];
    if (!session) return null;

    const totalDuration = Date.now() - session.startTime;

    return {
      project: projectName,
      duration: totalDuration,
      durationHuman: `${(totalDuration / 1000).toFixed(2)}s`,
      counters: { ...session.counters },
      eventCount: session.events.length,
      timestamp: new Date().toISOString()
    };
  }

  getHistory(projectName) {
    const session = this.sessions[projectName];
    if (!session) return [];
    return session.history;
  }

  snapshot(projectName) {
    const session = this.sessions[projectName];
    if (!session) return;
    session.history.push({
      timestamp: new Date().toISOString(),
      counters: { ...session.counters }
    });
  }

  estimateTokens(text) {
    if (!text) return 0;
    // Rough estimate: ~4 chars per token for Vietnamese/English mixed text
    return Math.ceil(text.length / 3.5);
  }

  report() {
    const reports = {};
    Object.keys(this.sessions).forEach(name => {
      reports[name] = this.getReport(name);
    });
    return reports;
  }
}

module.exports = new RuntimeMetrics();
