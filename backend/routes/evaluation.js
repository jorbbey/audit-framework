const express             = require('express')
const { runEvaluation }   = require('../services/evaluation')
const { authenticate, requireRole } = require('../middleware/auth')
const { v4: uuidv4 }      = require('uuid')
const { generateHash }    = require('../services/hash')
const { anchorHash }      = require('../services/blockchain')
const supabase            = require('../services/supabase')

const router = express.Router()

router.get('/', authenticate, requireRole('audit_officer', 'senior_approver'), async (req, res) => {
  try {
    const results = await runEvaluation()
    return res.json(results)
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
})

// POST /api/evaluation/bulk-test — performance testing endpoint
router.post('/bulk-test', authenticate, requireRole('audit_officer', 'senior_approver'), async (req, res) => {
  try {
    const count = parseInt(req.body.count, 10) || 10
    if (![10, 50, 100, 500, 1000].includes(count)) {
      return res.status(400).json({ error: 'Count must be 10, 50, 100, 500, or 1000' })
    }

    const dummyEvents = [
      { event_type: 'ACCESS_CONTROL_CHECK', resource: 'SYS_RECON_ALPHA', outcome: 'success' },
      { event_type: 'INTEL_DATA_QUERY', resource: 'INTEL_SATELLITE_A', outcome: 'success' },
      { event_type: 'CREDENTIAL_ROTATION', resource: 'AUTH_KEYRING', outcome: 'success' },
      { event_type: 'COMMUNICATION_ENCRYPT', resource: 'COMMS_SECURE_CHANNEL', outcome: 'success' },
      { event_type: 'MISSION_PARAM_LOAD', resource: 'TAC_COMMAND_CENTER', outcome: 'success' },
    ]

    const start = Date.now()
    const batchSize = 25 // processing in smaller batches to be resilient
    
    for (let i = 0; i < count; i += batchSize) {
      const batchPromises = []
      const endIdx = Math.min(i + batchSize, count)
      
      for (let j = i; j < endIdx; j++) {
        const template = dummyEvents[j % dummyEvents.length]
        const log_id = uuidv4()
        const timestamp = new Date().toISOString()
        const user_id = req.user.id
        const ip_address = req.ip || '127.0.0.1'

        const recordForHashing = {
          log_id,
          event_type: template.event_type,
          user_id,
          timestamp,
          ip_address,
          resource: template.resource,
          outcome: template.outcome,
        }

        const sha256Hash = generateHash(recordForHashing)

        batchPromises.push((async () => {
          // Write record to Supabase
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
          })

          if (dbError) throw dbError

          // Anchor hash on blockchain
          const txHash = await anchorHash(log_id, sha256Hash)

          // Store blockchain transaction hash
          await supabase
            .from('audit_logs')
            .update({ blockchain_tx_hash: txHash })
            .eq('log_id', log_id)
        })())
      }
      await Promise.all(batchPromises)
    }

    const elapsedMs = Date.now() - start
    const avgLatencyMs = (elapsedMs / count).toFixed(2)
    const throughput = (count / (elapsedMs / 1000)).toFixed(2)

    return res.json({
      success: true,
      count,
      elapsedMs,
      avgLatencyMs,
      throughput,
      message: `Bulk logged ${count} audit events successfully.`
    })
  } catch (err) {
    console.error('[Bulk Test] Error:', err.message)
    return res.status(500).json({ error: err.message })
  }
})

module.exports = router