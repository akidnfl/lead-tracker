import { supabase } from './supabase';

const API_URL = import.meta.env.VITE_API_URL || '';
export async function api(path = '', options = {}) {
    const headers = { ...options.headers};
    const { data: { session } } = await supabase.auth.getSession();
    if (session) headers.Authorization = `Bearer ${session.access_token}`;
    if (options.body) headers['Content-Type'] = 'application/json';
    const response = await fetch(`${API_URL}/leads${path}`, { ...options, headers });
    if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        const detail = payload.detail;
        const message = typeof detail === 'string' ? detail :
        Array.isArray(detail) ? detail.map(item => item.msg).join('; ') : `HTTP ${response.status}`;
        throw new Error(message);
    }
    return response.status === 204? null : response.json();
}