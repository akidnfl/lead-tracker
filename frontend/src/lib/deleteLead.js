import { api } from './api';
export async function deleteLead(lead) {
    if (!window.confirm(`Delete ${lead.business_name}?`)) return false;
    await api(`/${lead.id}`, { method: 'DELETE' });
    return true;
}