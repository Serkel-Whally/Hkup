const AdminAuditLog = require('../models/AdminAuditLog');

async function recordAdminAudit({ actor, action, entityType, entityId, details = {}, outcome = 'RECORDED', session }) {
  if (!actor?._id || !actor.email || !action || !entityType || entityId === undefined || entityId === null) {
    throw new Error('Complete administrator audit context is required');
  }
  const payload = {
    actorId: actor._id,
    actorEmail: String(actor.email).slice(0, 254),
    actorRole: Array.isArray(actor.roles) ? actor.roles.filter((role) => role !== 'User').join(',').slice(0, 40) || 'Admin' : 'Admin',
    action: String(action).slice(0, 80),
    entityType,
    entityId: String(entityId).slice(0, 120),
    details,
    outcome,
    createdAt: new Date(),
  };
  const [entry] = await AdminAuditLog.create([payload], session ? { session } : undefined);
  return entry;
}

module.exports = { recordAdminAudit };
