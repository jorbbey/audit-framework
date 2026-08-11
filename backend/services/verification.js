const supabase = require('./supabase');
const { getStoredHash, emitNotification } = require('./blockchain');
const { generateHash }       = require('./hash');

const runVerification = async () => {
  try {
    // Fetch all log records
    const { data: logs, error } = await supabase
      .from('audit_logs')
      .select('*');

    if (error) {
      console.error('[Verification] Error fetching logs:', error.message);
      return;
    }

    for (const log of logs) {
      // Recompute hash from stored record
      const recordForHashing = {
        log_id:     log.log_id,
        event_type: log.event_type,
        user_id:    log.user_id,
        timestamp:  log.timestamp,
        ip_address: log.ip_address,
        resource:   log.resource,
        outcome:    log.outcome,
      };

      const recomputedHash = generateHash(recordForHashing);

      // Get the blockchain-stored hash
      const storedHash = await getStoredHash(log.log_id);

      if (!storedHash) {
        // Not yet anchored — skip
        continue;
      }

      const status = recomputedHash === storedHash ? 'verified' : 'tampered';

      // Update verification status in Supabase
      await supabase
        .from('audit_logs')
        .update({ verification_status: status })
        .eq('log_id', log.log_id);

      // If tampered — create notification in Supabase and emit on-chain
      if (status === 'tampered') {
        console.warn(`[Verification] TAMPER DETECTED on log: ${log.log_id}`);

        // Save notification to Supabase for all officers and approvers
        const { data: officers } = await supabase
          .from('profiles')
          .select('id, ethereum_address')
          .in('role', ['audit_officer', 'senior_approver']);

        if (officers) {
          for (const officer of officers) {
            await supabase.from('notifications').insert({
              recipient_user_id: officer.id,
              event_type:        'tamper_detected',
              message:           `Tamper detected on log record: ${log.log_id}`,
              is_read:           false,
            });

            // Also emit on-chain if they have an ethereum address
            if (officer.ethereum_address) {
              await emitNotification(
                officer.ethereum_address,
                'tamper_detected',
                `Tamper detected: ${log.log_id}`
              );
            }
          }
        }

        // Also notify the Regular User whose record was tampered
        if (log.user_id) {
          await supabase.from('notifications').insert({
            recipient_user_id: log.user_id,
            event_type:        'tamper_detected',
            message:           `An audit record related to your account has been flagged as tampered.`,
            is_read:           false,
          });
        }
      }
    }

    console.log('[Verification] Completed.');
  } catch (err) {
    console.error('[Verification] Unexpected error:', err.message);
  }
};

module.exports = { runVerification };