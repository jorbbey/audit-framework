const express    = require('express');
const supabase   = require('../services/supabase');

const router = express.Router();

// POST /api/auth/signup
router.post('/signup', async (req, res) => {
  try {
    const { email, password, role } = req.body;

    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return res.status(400).json({ error: error.message });

    // Create profile with role
    await supabase.from('profiles').insert({
      id:   data.user.id,
      email,
      role: role || 'regular_user',
    });

    return res.status(201).json({ success: true, user: data.user });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return res.status(401).json({ error: error.message });

    // Get profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, ethereum_address')
      .eq('id', data.user.id)
      .single();

    return res.json({
      token: data.session.access_token,
      user: {
        id:              data.user.id,
        email:           data.user.email,
        role:            profile?.role || 'regular_user',
        ethereumAddress: profile?.ethereum_address,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;