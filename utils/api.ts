// Centralized API base for frontend
// - Reads VITE_API_BASE (set in .env files)
// - If empty/undefined, defaults to same-origin via relative '/api'

export const API_BASE = (import.meta.env.VITE_API_BASE ?? '').replace(/\/+$/, '');
export const API = API_BASE ? `${API_BASE}/api` : '/api';

