const express          = require('express');
const supabase         = require('../services/supabase');
const { registerParticipant } = require('../services/blockchain');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

const ROLE_MAP = {
  regular_user:    0,
  audit_officer:   1,
  senior_approver: 2,
};

// POST /api/participants/register
router.post('/register', authenticate, requireRole('audit_officer'), async (req, res) => {
  try {
    const { user_id, role, ethereum_address } = req.body;

    if (!user_id || !role || !ethereum_address) {
      return res.status(400).json({ error: 'Missing user_id, role, or ethereum_address' });
    }

    if (!ROLE_MAP.hasOwnProperty(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    // Register on-chain
    const txHash = await registerParticipant(ethereum_address, ROLE_MAP[role]);

    // Update profile in Supabase
    const { error } = await supabase
      .from('profiles')
      .update({ role, ethereum_address })
      .eq('id', user_id);

    if (error) return res.status(500).json({ error: error.message });

    return res.json({ success: true, blockchain_tx: txHash });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/participants
router.get('/', authenticate, requireRole('audit_officer', 'senior_approver'), async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, role, ethereum_address');

    if (error) return res.status(500).json({ error: error.message });
    return res.json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;