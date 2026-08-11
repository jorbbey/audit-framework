const { createClient } = require('@supabase/supabase-js');

let supabaseClient = null;

function getSupabase() {
  if (!supabaseClient) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_ANON_KEY;
    if (!url || !key) {
      console.warn('[AI Studio] SUPABASE_URL or SUPABASE_ANON_KEY is missing. Using safe mock.');
      const noOp = {
        select: () => noOp,
        insert: () => noOp,
        update: () => noOp,
        delete: () => noOp,
        from: () => noOp,
        eq: () => noOp,
        order: () => noOp,
        limit: () => noOp,
        single: () => noOp,
        maybeSingle: () => noOp,
        then: (resolve) => resolve({ data: [], error: null }),
      };
      return noOp;
    }
    try {
      supabaseClient = createClient(url, key);
    } catch (err) {
      console.error('[AI Studio] Failed to initialize Supabase client:', err.message);
      const noOp = {
        select: () => noOp,
        insert: () => noOp,
        update: () => noOp,
        delete: () => noOp,
        from: () => noOp,
        eq: () => noOp,
        order: () => noOp,
        limit: () => noOp,
        single: () => noOp,
        maybeSingle: () => noOp,
        then: (resolve) => resolve({ data: [], error: null }),
      };
      return noOp;
    }
  }
  return supabaseClient;
}

const supabaseProxy = new Proxy({}, {
  get: (target, prop) => {
    const client = getSupabase();
    if (typeof client[prop] === 'function') {
      return client[prop].bind(client);
    }
    return client[prop];
  }
});

module.exports = supabaseProxy;