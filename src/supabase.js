import { createClient } from '@supabase/supabase-js';

const url = 'https://nothwswbnrcfiqwckkyf.supabase.co';

const key = 'sb_publishable_3xDtQbZ6PARtnJ0ajD1pVA_JpgGs7s_';

export const supabaseConfigured = Boolean(url && key);

export const supabase = createClient(url, key);
