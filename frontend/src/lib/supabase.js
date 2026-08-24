import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
const apiBaseUrl = import.meta.env.VITE_API_URL || ''

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error('Missing Supabase front-end environment variables.')
}

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})

export { apiBaseUrl }
