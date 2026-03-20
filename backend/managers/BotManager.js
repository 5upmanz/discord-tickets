const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs').promises;
const { Workspace } = require('../../shared');

/**
 * Bot Process Manager
 * Manages multiple bot instances (one per workspace)
 */
class BotManager {
  constructor() {
    this.processes = new Map(); // workspaceId -> { process, config, restarts, lastRestart }
    this.logStreams = new Map(); // workspaceId -> WriteStream
    this.logsDir = path.join(__dirname, '../../logs/bots');
    this.maxRestarts = 5; // Max restarts within restartWindow
    this.restartWindow = 60000; // 1 minute
  }

  /**
   * Initialize the bot manager
   */
  async initialize() {
    try {
      // Create logs directory if it doesn't exist
      await fs.mkdir(this.logsDir, { recursive: true });
      console.log('[BotManager] Initialized');

      // Auto-start bots that were running before shutdown
      await this.autoStartBots();
    } catch (error) {
      console.error('[BotManager] Initialization error:', error);
    }
  }

  /**
   * Auto-start bots that should be running
   */
  async autoStartBots() {
    try {
      const workspaces = await Workspace.find({
        botStatus: 'running',
        isActive: true,
        isSuspended: false
      });

      console.log(`[BotManager] Auto-starting ${workspaces.length} bots...`);

      for (const workspace of workspaces) {
        // Check if bot can run (includes grace period check)
        if (!workspace.canUseBot()) {
          console.log(`[BotManager] Workspace ${workspace.workspaceName} cannot use bot (subscription expired)`);
          workspace.botStatus = 'stopped';
          workspace.botLastError = 'Subscription expired';
          await workspace.save();
          continue;
        }

        if (workspace.isBotConfigured()) {
          await this.startBot(workspace.workspaceId);
        } else {
          // Update status if bot is not configured
          workspace.botStatus = 'not_configured';
          await workspace.save();
        }
      }
    } catch (error) {
      console.error('[BotManager] Auto-start error:', error);
    }
  }

  /**
   * Start a bot for a workspace
   */
  async startBot(workspaceId) {
    try {
      // Check if already running
      if (this.processes.has(workspaceId)) {
        throw new Error('Bot is already running');
      }

      // Get workspace
      const workspace = await Workspace.findOne({ workspaceId });
      if (!workspace) {
        throw new Error('Workspace not found');
      }

      // Check if bot can run (includes grace period check)
      if (!workspace.canUseBot()) {
        const subscriptionStatus = workspace.getSubscriptionStatus();
        throw new Error(`Cannot start bot: ${subscriptionStatus.message}`);
      }

      // Show warning if in grace period
      const graceDays = workspace.getRemainingGraceDays();
      if (graceDays !== null && graceDays > 0) {
        console.warn(`[BotManager] ⚠️ Workspace ${workspace.workspaceName} is in grace period (${graceDays} days remaining)`);
      }

      if (!workspace.isBotConfigured()) {
        throw new Error('Bot configuration is incomplete');
      }

      console.log(`[BotManager] Starting bot for workspace: ${workspace.workspaceName}`);

      // Update status to starting
      workspace.botStatus = 'starting';
      await workspace.save();

      // Create log file
      const logFile = path.join(this.logsDir, `${workspaceId}.log`);
      const logStream = require('fs').createWriteStream(logFile, { flags: 'a' });
      this.logStreams.set(workspaceId, logStream);

      // Log startup
      this.log(workspaceId, `=== Bot Starting at ${new Date().toISOString()} ===`);

      // Spawn bot process
      const botPath = path.join(__dirname, '../index.js');
      const process = spawn('node', [botPath], {
        env: {
          ...process.env,
          WORKSPACE_ID: workspaceId,
          DISCORD_BOT_TOKEN: workspace.botConfig.discordBotToken,
          DISCORD_CLIENT_ID: workspace.botConfig.discordClientId,
          DISCORD_CLIENT_SECRET: workspace.botConfig.discordClientSecret,
          DISCORD_GUILD_ID: workspace.botConfig.discordGuildId,
          SETUP_CHANNEL_ID: workspace.botConfig.setupChannelId,
          NODE_ENV: process.env.NODE_ENV || 'production'
        },
        stdio: ['ignore', 'pipe', 'pipe'],
        detached: false
      });

      // Store process info
      this.processes.set(workspaceId, {
        process,
        config: workspace.botConfig,
        restarts: 0,
        lastRestart: Date.now(),
        startedAt: Date.now()
      });

      // Handle stdout
      process.stdout.on('data', (data) => {
        this.log(workspaceId, data.toString());
      });

      // Handle stderr
      process.stderr.on('data', (data) => {
        this.log(workspaceId, `[ERROR] ${data.toString()}`);
      });

      // Handle process exit
      process.on('exit', async (code, signal) => {
        console.log(`[BotManager] Bot process exited for ${workspaceId}: code=${code}, signal=${signal}`);
        this.log(workspaceId, `=== Bot Stopped at ${new Date().toISOString()} (code: ${code}, signal: ${signal}) ===`);

        // Clean up
        this.processes.delete(workspaceId);
        const stream = this.logStreams.get(workspaceId);
        if (stream) {
          stream.end();
          this.logStreams.delete(workspaceId);
        }

        // Update workspace status
        const ws = await Workspace.findOne({ workspaceId });
        if (ws && ws.botStatus === 'running') {
          // Auto-restart if it crashed
          if (code !== 0 && signal !== 'SIGTERM') {
            await this.handleBotCrash(workspaceId, code);
          } else {
            ws.botStatus = 'stopped';
            ws.botPid = null;
            await ws.save();
          }
        }
      });

      // Handle process error
      process.on('error', async (error) => {
        console.error(`[BotManager] Bot process error for ${workspaceId}:`, error);
        this.log(workspaceId, `[PROCESS ERROR] ${error.message}`);

        const ws = await Workspace.findOne({ workspaceId });
        if (ws) {
          ws.botStatus = 'error';
          ws.botLastError = error.message;
          ws.botPid = null;
          await ws.save();
        }
      });

      // Update workspace with running status
      setTimeout(async () => {
        const ws = await Workspace.findOne({ workspaceId });
        if (ws && this.processes.has(workspaceId)) {
          ws.botStatus = 'running';
          ws.botPid = process.pid;
          ws.botLastStarted = new Date();
          ws.botLastError = null;
          await ws.save();
          console.log(`[BotManager] Bot started successfully for ${ws.workspaceName} (PID: ${process.pid})`);
        }
      }, 3000); // Give bot 3 seconds to start

      return { success: true, pid: process.pid };
    } catch (error) {
      console.error(`[BotManager] Failed to start bot for ${workspaceId}:`, error);

      // Update workspace with error
      const workspace = await Workspace.findOne({ workspaceId });
      if (workspace) {
        workspace.botStatus = 'error';
        workspace.botLastError = error.message;
        workspace.botPid = null;
        await workspace.save();
      }

      throw error;
    }
  }

  /**
   * Stop a bot for a workspace
   */
  async stopBot(workspaceId) {
    try {
      const processInfo = this.processes.get(workspaceId);
      if (!processInfo) {
        throw new Error('Bot is not running');
      }

      console.log(`[BotManager] Stopping bot for workspace: ${workspaceId}`);
      this.log(workspaceId, `=== Bot Stopping at ${new Date().toISOString()} ===`);

      // Kill process
      processInfo.process.kill('SIGTERM');

      // Wait for graceful shutdown
      await new Promise((resolve) => {
        const timeout = setTimeout(() => {
          // Force kill if not stopped
          if (this.processes.has(workspaceId)) {
            processInfo.process.kill('SIGKILL');
          }
          resolve();
        }, 5000);

        processInfo.process.on('exit', () => {
          clearTimeout(timeout);
          resolve();
        });
      });

      // Update workspace
      const workspace = await Workspace.findOne({ workspaceId });
      if (workspace) {
        workspace.botStatus = 'stopped';
        workspace.botPid = null;
        await workspace.save();
      }

      console.log(`[BotManager] Bot stopped for workspace: ${workspaceId}`);
      return { success: true };
    } catch (error) {
      console.error(`[BotManager] Failed to stop bot for ${workspaceId}:`, error);
      throw error;
    }
  }

  /**
   * Restart a bot
   */
  async restartBot(workspaceId) {
    try {
      console.log(`[BotManager] Restarting bot for workspace: ${workspaceId}`);

      if (this.processes.has(workspaceId)) {
        await this.stopBot(workspaceId);
      }

      // Wait a bit before starting
      await new Promise(resolve => setTimeout(resolve, 2000));

      await this.startBot(workspaceId);

      return { success: true };
    } catch (error) {
      console.error(`[BotManager] Failed to restart bot for ${workspaceId}:`, error);
      throw error;
    }
  }

  /**
   * Handle bot crash and auto-restart
   */
  async handleBotCrash(workspaceId, exitCode) {
    try {
      const processInfo = this.processes.get(workspaceId);
      const now = Date.now();

      console.log(`[BotManager] Bot crashed for ${workspaceId} (exit code: ${exitCode})`);

      const workspace = await Workspace.findOne({ workspaceId });
      if (!workspace) return;

      // Check restart count within window
      if (processInfo) {
        // Reset restart count if outside window
        if (now - processInfo.lastRestart > this.restartWindow) {
          processInfo.restarts = 0;
        }

        processInfo.restarts++;
        processInfo.lastRestart = now;

        // Check if exceeded max restarts
        if (processInfo.restarts > this.maxRestarts) {
          console.error(`[BotManager] Bot for ${workspaceId} exceeded max restarts`);
          this.log(workspaceId, `[ERROR] Exceeded max restarts (${this.maxRestarts} in ${this.restartWindow}ms). Auto-restart disabled.`);

          workspace.botStatus = 'error';
          workspace.botLastError = `Exceeded max restarts (${this.maxRestarts} in ${this.restartWindow / 1000}s)`;
          workspace.botPid = null;
          await workspace.save();
          return;
        }
      }

      // Auto-restart
      console.log(`[BotManager] Auto-restarting bot for ${workspaceId}...`);
      this.log(workspaceId, `[AUTO-RESTART] Attempt ${processInfo ? processInfo.restarts : 1}`);

      workspace.botStatus = 'starting';
      await workspace.save();

      // Wait before restart
      await new Promise(resolve => setTimeout(resolve, 3000));

      await this.startBot(workspaceId);
    } catch (error) {
      console.error(`[BotManager] Failed to auto-restart bot for ${workspaceId}:`, error);

      const workspace = await Workspace.findOne({ workspaceId });
      if (workspace) {
        workspace.botStatus = 'error';
        workspace.botLastError = error.message;
        await workspace.save();
      }
    }
  }

  /**
   * Get bot status
   */
  getBotStatus(workspaceId) {
    const processInfo = this.processes.get(workspaceId);
    if (!processInfo) {
      return { running: false };
    }

    return {
      running: true,
      pid: processInfo.process.pid,
      uptime: Date.now() - processInfo.startedAt,
      restarts: processInfo.restarts,
      memory: process.memoryUsage()
    };
  }

  /**
   * Get logs for a workspace
   */
  async getLogs(workspaceId, lines = 100) {
    try {
      const logFile = path.join(this.logsDir, `${workspaceId}.log`);
      const content = await fs.readFile(logFile, 'utf-8');
      const allLines = content.split('\n');
      const lastLines = allLines.slice(-lines);
      return lastLines.join('\n');
    } catch (error) {
      if (error.code === 'ENOENT') {
        return 'No logs available';
      }
      throw error;
    }
  }

  /**
   * Clear logs for a workspace
   */
  async clearLogs(workspaceId) {
    try {
      const logFile = path.join(this.logsDir, `${workspaceId}.log`);
      await fs.writeFile(logFile, '');
      console.log(`[BotManager] Cleared logs for ${workspaceId}`);
    } catch (error) {
      console.error(`[BotManager] Failed to clear logs for ${workspaceId}:`, error);
    }
  }

  /**
   * Log message to workspace log file
   */
  log(workspaceId, message) {
    const stream = this.logStreams.get(workspaceId);
    if (stream) {
      const timestamp = new Date().toISOString();
      stream.write(`[${timestamp}] ${message}\n`);
    }
  }

  /**
   * Stop all bots (for shutdown)
   */
  async stopAll() {
    console.log('[BotManager] Stopping all bots...');
    const workspaceIds = Array.from(this.processes.keys());

    for (const workspaceId of workspaceIds) {
      try {
        await this.stopBot(workspaceId);
      } catch (error) {
        console.error(`[BotManager] Error stopping bot ${workspaceId}:`, error);
      }
    }

    // Close all log streams
    for (const [workspaceId, stream] of this.logStreams) {
      stream.end();
    }
    this.logStreams.clear();

    console.log('[BotManager] All bots stopped');
  }

  /**
   * Get all running bots
   */
  getAllRunningBots() {
    const running = [];
    for (const [workspaceId, processInfo] of this.processes) {
      running.push({
        workspaceId,
        pid: processInfo.process.pid,
        uptime: Date.now() - processInfo.startedAt,
        restarts: processInfo.restarts
      });
    }
    return running;
  }
}

// Singleton instance
const botManager = new BotManager();

module.exports = botManager;
