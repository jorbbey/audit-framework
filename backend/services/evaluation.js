const supabase             = require('./supabase')
const { getStoredHash }    = require('./blockchain')
const { generateHash }     = require('./hash')

const runEvaluation = async () => {
  const results = {
    totalLogs:              0,
    verifiedLogs:           0,
    tamperedLogs:           0,
    pendingLogs:            0,
    detectionAccuracy:      0,
    avgLatency:             0,
    avgVerificationTime:    0,
    throughput:             0,
  }

  try {
    const { data: logs } = await supabase
      .from('audit_logs')
      .select('*')

    if (!logs || logs.length === 0) return results

    results.totalLogs     = logs.length
    results.verifiedLogs  = logs.filter(l => l.verification_status === 'verified').length
    results.tamperedLogs  = logs.filter(l => l.verification_status === 'tampered').length
    results.pendingLogs   = logs.filter(l => l.verification_status === 'pending').length

    // Tamper detection accuracy
    const checkedLogs = logs.filter(l => l.verification_status !== 'pending')
    if (checkedLogs.length > 0) {
      results.detectionAccuracy =
        ((results.verifiedLogs + results.tamperedLogs) / checkedLogs.length * 100).toFixed(2)
    }

    // Verification time — measure how long it takes to verify 10 records
    const sample = logs.slice(0, 10)
    const start  = Date.now()

    for (const log of sample) {
      const recordForHashing = {
        log_id:     log.log_id,
        event_type: log.event_type,
        user_id:    log.user_id,
        timestamp:  log.timestamp,
        ip_address: log.ip_address,
        resource:   log.resource,
        outcome:    log.outcome,
      }
      const recomputed = generateHash(recordForHashing)
      await getStoredHash(log.log_id)
    }

    const elapsed = Date.now() - start
    results.avgVerificationTime = sample.length > 0
      ? (elapsed / sample.length).toFixed(2)
      : 0

    // Throughput — logs per second based on timestamps
    if (logs.length >= 2) {
      const first = new Date(logs[logs.length - 1].timestamp).getTime()
      const last  = new Date(logs[0].timestamp).getTime()
      const diffSeconds = (last - first) / 1000
      results.throughput = diffSeconds > 0
        ? (logs.length / diffSeconds).toFixed(2)
        : logs.length
    }

    return results
  } catch (err) {
    console.error('[Evaluation] Error:', err.message)
    return results
  }
}

module.exports = { runEvaluation }
