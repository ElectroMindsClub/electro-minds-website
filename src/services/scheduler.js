const cron = require('node-cron');
const { runSocialSync } = require('./socialSync.service');

let scheduledTask = null;

function startSocialSyncScheduler() {
  const enabled = String(process.env.AUTO_SYNC_ENABLED || 'false').toLowerCase() === 'true';
  const expression = process.env.SOCIAL_SYNC_CRON || '0 */6 * * *';
  const mode = process.env.SOCIAL_SYNC_ENGINE || 'auto';

  if (!enabled) {
    console.log('Auto-Sync    : Disabled (set AUTO_SYNC_ENABLED=true in .env to enable)');
    return null;
  }

  if (!cron.validate(expression)) {
    console.error(`Auto-Sync    : Invalid cron expression "${expression}"`);
    return null;
  }

  scheduledTask = cron.schedule(expression, async () => {
    console.log(`[Social Auto-Sync] Triggered (${mode}) at ${new Date().toISOString()}`);
    try {
      const report = await runSocialSync({ mode });
      console.log(`[Social Auto-Sync] Completed: added=${report.added || 0}, merged=${report.merged || 0}, errors=${(report.errors || []).length}`);
    } catch (err) {
      console.error(`[Social Auto-Sync] Failed: ${err.message}`);
    }
  });

  console.log(`Auto-Sync    : Active (${expression}, mode=${mode})`);
  return scheduledTask;
}

module.exports = { startSocialSyncScheduler };
