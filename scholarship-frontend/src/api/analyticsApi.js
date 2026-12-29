import axiosClient from './axiosClient';

const normalizeAnalyticsOverview = (data = {}) => {
  const totals = data.totals ?? data.summary ?? {};

  return {
    ...data,
    totals: {
      applications:
        totals.applications ??
        totals.total_applications ??
        data.total_applications ??
        0,
      verified:
        totals.verified ??
        totals.verified_applications ??
        data.verified_applications ??
        0,
      openDeficiencies:
        totals.openDeficiencies ??
        totals.open_deficiencies ??
        data.open_deficiencies ??
        0,
      activeFellowships:
        totals.activeFellowships ??
        totals.active_fellowships ??
        data.active_fellowships ??
        0,
    },
    byStatus: Array.isArray(data.byStatus ?? data.by_status)
      ? (data.byStatus ?? data.by_status)
      : [],
    byScheme: Array.isArray(data.byScheme ?? data.by_scheme)
      ? (data.byScheme ?? data.by_scheme)
      : [],
    byState: Array.isArray(data.byState ?? data.by_state)
      ? (data.byState ?? data.by_state)
      : [],
  };
};

export const analyticsApi = {
  getOverview: async () => {
    const response = await axiosClient.get('/analytics/overview/');
    return normalizeAnalyticsOverview(response.data ?? response);
  },
};