import axiosClient from './axiosClient';

const toList = (res) => (Array.isArray(res) ? res : res?.results ?? []);

const formatMetadataSummary = (log) => {
  if (typeof log.summary === 'string' && log.summary.trim()) return log.summary;
  if (typeof log.description === 'string' && log.description.trim()) return log.description;
  if (typeof log.details === 'string' && log.details.trim()) return log.details;

  const meta = log.metadata ?? log.details ?? log.changes;
  if (meta && typeof meta === 'object') {
    const entries = Object.entries(meta)
      .filter(([, v]) => v !== null && v !== undefined && v !== '')
      .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`);
    return entries.length ? entries.join(' • ') : '—';
  }
  return '—';
};

const normalizeAuditLog = (log) => {
  const actorObj = typeof log.actor === 'object' && log.actor !== null ? log.actor : null;

  return {
    ...log,
    id: log.id,
    created_at: log.created_at ?? log.timestamp ?? null,
    actor_name:
      log.actor_name ??
      actorObj?.full_name ??
      actorObj?.email ??
      log.actor_email ??
      (typeof log.actor === 'string' ? log.actor : 'System'),
    actor_role: log.actor_role ?? actorObj?.role ?? 'SYSTEM',
    action: log.action ?? 'UNKNOWN',
    entity_type: log.entity_type ?? log.target_type ?? log.resource_type ?? 'ENTITY',
    entity_id: String(log.entity_id ?? log.target_id ?? log.resource_id ?? '—'),
    summary: formatMetadataSummary(log),
    ip_address: log.ip_address ?? '—',
  };
};

export const auditApi = {
  list: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, v]) => v !== '' && v !== null && v !== undefined && v !== 'ALL'
      )
    );
    const response = await axiosClient.get('/audit-logs/', { params: cleanParams });
    const rows = toList(response.data ?? response);
    return rows.map(normalizeAuditLog);
  },
};