const express = require('express');
const { v4: uuidv4 } = require('uuid');
const supabase = require('../services/supabase');
const { generateHash } = require('../services/hash');
const { anchorHash } = require('../services/blockchain');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// POST /api/audit — log a new audit event
router.post('/', authenticate, async (req, res) => {
  try {
    const { event_type, resource, outcome, ip_address } = req.body;

    if (!event_type || !resource || !outcome) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const log_id    = uuidv4();
    const timestamp = new Date().toISOString();
    const user_id   = req.user.id;

    // Build the record to hash
    const recordForHashing = {
      log_id, event_type, user_id, timestamp, ip_address, resource, outcome,
    };

    const sha256Hash = generateHash(recordForHashing);

    // Write full record to Supabase
    const { error: dbError } = await supabase.from('audit_logs').insert({
      log_id,
      event_type,
      user_id,
      timestamp,
      ip_address: ip_address || req.ip,
      resource,
      outcome,
      sha256_hash:         sha256Hash,
      verification_status: 'pending',
    });

    if (dbError) {
      return res.status(500).json({ error: dbError.message });
    }

    // Anchor hash on blockchain
    const txHash = await anchorHash(log_id, sha256Hash);

    // Store the blockchain transaction hash
    await supabase
      .from('audit_logs')
      .update({ blockchain_tx_hash: txHash })
      .eq('log_id', log_id);

    return res.status(201).json({
      success: true,
      log_id,
      sha256_hash:       sha256Hash,
      blockchain_tx_hash: txHash,
    });
  } catch (err) {
    console.error('[Audit] Error:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/audit — fetch audit logs (role-filtered)
router.get('/', authenticate, async (req, res) => {
  try {
    let query = supabase.from('audit_logs').select('*').order('timestamp', { ascending: false });

    // Regular users only see their own logs
    if (req.user.role === 'regular_user') {
      query = query.eq('user_id', req.user.id);
    }

    const { data, error } = await query;
    if (error) return res.status(500).json({ error: error.message });

    return res.json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/audit/verify-now — trigger verification manually
router.post('/verify-now', authenticate, async (req, res) => {
  try {
    const { runVerification } = require('../services/verification');
    await runVerification();
    return res.json({ success: true, message: 'Verification complete' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/audit/:log_id/tamper — simulate a database tamper attack
router.post('/:log_id/tamper', authenticate, requireRole('audit_officer', 'senior_approver'), async (req, res) => {
  try {
    const { log_id } = req.params;

    // Fetch the target log record
    const { data: log, error: fetchError } = await supabase
      .from('audit_logs')
      .select('*')
      .eq('log_id', log_id)
      .single();

    if (fetchError || !log) {
      return res.status(404).json({ error: 'Log record not found' });
    }

    // Deliberately modify the record data in Supabase without modifying the hash or blockchain
    const { error: updateError } = await supabase
      .from('audit_logs')
      .update({
        outcome: log.outcome + ' [ALTERED BY MALICIOUS INSIDER]',
        verification_status: 'pending' // Reset to pending so verification must be rerun to detect it
      })
      .eq('log_id', log_id);

    if (updateError) {
      return res.status(500).json({ error: updateError.message });
    }

    return res.json({ success: true, message: 'Log record successfully tampered with in database.' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;