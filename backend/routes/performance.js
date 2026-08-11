const express = require('express');
const { v4: uuidv4 } = require('uuid');
const supabase = require('../services/supabase');
const { generateHash } = require('../services/hash');
const { anchorHash } = require('../services/blockchain');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.post('/bulk-test', authenticate, async (req, res) => {
  try {
    const { count } = req.body;
    const numCount = parseInt(count, 10);
    const allowedCounts = [10, 50, 100, 500, 1000];

    if (!allowedCounts.includes(numCount)) {
      return res.status(400).json({ error: 'Invalid count. Must be 10, 50, 100, 500, or 1000.' });
    }

    const dummyEvents = [
      { event_type: 'ACCESS_CONTROL', resource: 'SECURE_CORE_A', outcome: 'success' },
      { event_type: 'DATA_RETRIEVAL', resource: 'TACTICAL_SATELLITE_LINK', outcome: 'success' },
      { event_type: 'KEY_ROTATION', resource: 'CRYPTO_KEYSTORE', outcome: 'success' },
      { event_type: 'SECURE_TRANSIT', resource: 'COMMS_TERMINAL', outcome: 'success' },
      { event_type: 'INTEGRITY_CHECK', resource: 'SYSTEM_EVAL_PANEL', outcome: 'success' }
    ];

    const results = [];
    const totalStart = Date.now();

    // Process events in parallel batches to be resilient and fast
    const batchSize = 25;
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < numCount; i += batchSize) {
      const batchPromises = [];
      const chunkEnd = Math.min(i + batchSize, numCount);

      for (let j = i; j < chunkEnd; j++) {
        const template = dummyEvents[j % dummyEvents.length];
        const log_id = uuidv4();
        const timestamp = new Date().toISOString();
        const user_id = req.user.id;
        const ip_address = req.ip || '127.0.0.1';

        const recordForHashing = {
          log_id,
          event_type: template.event_type,
          user_id,
          timestamp,
          ip_address,
          resource: template.resource,
          outcome: template.outcome,
        };

        const sha256Hash = generateHash(recordForHashing);

        const singleEventTask = async () => {
          const eventStart = Date.now();
          let dbSuccess = false;
          let bcSuccess = false;
          let bcLatency = 0;

          try {
            // 1. Supabase write
            const { error: dbError } = await supabase.from('audit_logs').insert({
              log_id,
              event_type: template.event_type,
              user_id,
              timestamp,
              ip_address,
              resource: template.resource,
              outcome: template.outcome,
              sha256_hash: sha256Hash,
              verification_status: 'verified',
            });

            if (dbError) {
              console.error('[Performance Test] DB write failed:', dbError.message);
            } else {
              dbSuccess = true;
            }

            // 2. Blockchain anchor
            const bcStart = Date.now();
            let txHash = null;
            try {
              txHash = await anchorHash(log_id, sha256Hash);
              bcSuccess = true;
            } catch (err) {
              console.error('[Performance Test] Blockchain anchor failed:', err.message);
            }
            bcLatency = Date.now() - bcStart;

            // 3. Store blockchain transaction hash if success
            if (txHash) {
              await supabase
                .from('audit_logs')
                .update({ blockchain_tx_hash: txHash })
                .eq('log_id', log_id);
            }
          } catch (err) {
            console.error('[Performance Test] Error processing event:', err.message);
          }

          const eventEnd = Date.now();
          const totalEventLatency = eventEnd - eventStart;

          if (dbSuccess && bcSuccess) {
            successCount++;
          } else {
            failCount++;
          }

          return {
            latency: totalEventLatency,
            bcLatency,
            success: dbSuccess && bcSuccess,
          };
        };

        batchPromises.push(singleEventTask());
      }

      const chunkResults = await Promise.all(batchPromises);
      results.push(...chunkResults);
    }

    const totalTimeMs = Date.now() - totalStart;

    // Calculate metrics
    const latencies = results.map(r => r.latency);
    const bcLatencies = results.map(r => r.bcLatency);

    const minLatencyMs = latencies.length > 0 ? Math.min(...latencies) : 0;
    const maxLatencyMs = latencies.length > 0 ? Math.max(...latencies) : 0;
    const avgLatencyMs = latencies.length > 0 ? (latencies.reduce((a, b) => a + b, 0) / latencies.length) : 0;
    const blockchainAnchoringAvgMs = bcLatencies.length > 0 ? (bcLatencies.reduce((a, b) => a + b, 0) / bcLatencies.length) : 0;
    const throughputPerSecond = totalTimeMs > 0 ? (numCount / totalTimeMs * 1000) : 0;

    const summary = {
      totalEvents: numCount,
      totalTimeMs,
      avgLatencyMs: parseFloat(avgLatencyMs.toFixed(2)),
      minLatencyMs: parseFloat(minLatencyMs.toFixed(2)),
      maxLatencyMs: parseFloat(maxLatencyMs.toFixed(2)),
      throughputPerSecond: parseFloat(throughputPerSecond.toFixed(2)),
      blockchainAnchoringAvgMs: parseFloat(blockchainAnchoringAvgMs.toFixed(2)),
      successCount,
      failCount
    };

    return res.status(200).json(summary);
  } catch (err) {
    console.error('[Performance Test] Handler Error:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
