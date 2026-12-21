/**
 * Async simulated REST API adapter layer.
 * Replace these functions with real fetch()/Axios calls when connecting a production backend.
 */
export async function simulatedDelay<T>(value: T, ms = 120): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, ms));
  return value;
}

export const API_ENDPOINTS = {
  complaints: '/api/v1/complaints',
  incidents: '/api/v1/incidents',
  departments: '/api/v1/departments',
  officers: '/api/v1/officers',
  tasks: '/api/v1/tasks',
  evidence: '/api/v1/evidence',
  feedback: '/api/v1/feedback',
  escalations: '/api/v1/escalations',
  notifications: '/api/v1/notifications',
  auditLogs: '/api/v1/audit-logs',
  auth: '/api/v1/auth',
} as const;
