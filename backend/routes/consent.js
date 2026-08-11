const express          = require('express');
const supabase         = require('../services/supabase');
const {
  raiseConsentRequest,
  castApproval,
  executeApprovedAction,
} = require('../services/blockchain');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// POST /api/consent/raise — Audit Officer raises a consent request
router.post('/raise', authenticate, requireRole('audit_officer'), async (req, res) => {
  try {
    const { action_type, target_record_id } = req.body;

    if (!action_type || !target_record_id) {
      return res.status(400).json({ error: 'Missing action_type or target_record_id' });
    }

    // Raise on-chain
    const { txHash, requestId } = await raiseConsentRequest(action_type, target_record_id);

    // Save to Supabase
    const { data, error } = await supabase.from('consent_requests').insert({
      action_type,
      target_record_id,
      requested_by:        req.user.id,
      on_chain_request_id: requestId,
      status:              'pending',
    }).select().single();

    if (error) return res.status(500).json({ error: error.message });

    // Notify all Senior Approvers
    const { data: approvers } = await supabase
      .from('profiles')
      .select('id')
      .eq('role', 'senior_approver');

    if (approvers) {
      for (const approver of approvers) {
        await supabase.from('notifications').insert({
          recipient_user_id: approver.id,
          event_type:        'consent_request_raised',
          message:           `A new consent request has been raised for action: ${action_type}`,
          is_read:           false,
        });
      }
    }

    return res.status(201).json({ success: true, data, blockchain_tx: txHash });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/consent — fetch all consent requests
router.get('/', authenticate, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('consent_requests')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    return res.json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/consent/vote — Senior Approver votes
router.post('/vote', authenticate, requireRole('senior_approver'), async (req, res) => {
  try {
    const { consent_request_id, approve, private_key } = req.body;

    if (consent_request_id === undefined || approve === undefined || !private_key) {
      return res.status(400).json({ error: 'Missing fields' });
    }

    // Get the on-chain request ID
    const { data: request, error: reqError } = await supabase
      .from('consent_requests')
      .select('on_chain_request_id, action_type, requested_by')
      .eq('id', consent_request_id)
      .single();

    if (reqError || !request) {
      return res.status(404).json({ error: 'Consent request not found' });
    }

    // Cast vote on-chain
    const txHash = await castApproval(private_key, request.on_chain_request_id, approve);

    // Save vote to Supabase
    await supabase.from('approvals').insert({
      consent_request_id,
      approver_user_id:  req.user.id,
      decision:          approve,
      on_chain_tx_hash:  txHash,
    });

    // Check if threshold reached — update status from chain
    const { getConsentRequest } = require('../services/blockchain');
    const onChainReq = await getConsentRequest(request.on_chain_request_id);
    const newStatus  = ['pending','approved','rejected','executed'][onChainReq.status];

    await supabase
      .from('consent_requests')
      .update({ status: newStatus })
      .eq('id', consent_request_id);

    // Notify if resolved
    if (newStatus === 'approved' || newStatus === 'rejected') {
      await supabase.from('notifications').insert({
        recipient_user_id: request.requested_by,
        event_type:        `consent_${newStatus}`,
        message:           `Your consent request for "${request.action_type}" has been ${newStatus}.`,
        is_read:           false,
      });
    }

    return res.json({ success: true, status: newStatus, blockchain_tx: txHash });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/consent/execute — Audit Officer executes approved action
router.post('/execute', authenticate, requireRole('audit_officer'), async (req, res) => {
  try {
    const { consent_request_id } = req.body;

    const { data: request, error: reqError } = await supabase
      .from('consent_requests')
      .select('on_chain_request_id, action_type')
      .eq('id', consent_request_id)
      .single();

    if (reqError || !request) {
      return res.status(404).json({ error: 'Consent request not found' });
    }

    const txHash = await executeApprovedAction(request.on_chain_request_id);

    await supabase
      .from('consent_requests')
      .update({ status: 'executed' })
      .eq('id', consent_request_id);

    return res.json({ success: true, blockchain_tx: txHash });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;