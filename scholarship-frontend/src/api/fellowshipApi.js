import axiosClient from './axiosClient';

const toList = (res) => (Array.isArray(res) ? res : res?.results ?? []);

const normalizeProgressReport = (pr) => ({
  ...pr,
  id: pr.id,
  period: pr.period ?? pr.reporting_period ?? pr.quarter ?? 'Period',
  remarks: pr.remarks ?? pr.summary ?? pr.reviewer_remarks ?? '—',
  status: pr.status ?? 'SUBMITTED',
});

const normalizeDisbursement = (d) => ({
  ...d,
  id: d.id,
  quarter: d.quarter ?? d.period ?? d.disbursement_period ?? 'Period',
  amount: Number(d.amount ?? d.amount_inr ?? 0),
  reference: d.reference ?? d.transaction_reference ?? d.dbt_reference ?? '—',
  status: d.status ?? 'DISBURSED',
  date: d.date ?? d.disbursed_at ?? d.created_at ?? null,
});

const normalizeFellowship = (fel) => {
  const rawDisbursements = fel.disbursement_history ?? fel.disbursements;
  return {
    ...fel,
    id: fel.id,
    tracking_code: fel.tracking_code ?? fel.application_tracking_code ?? String(fel.application ?? fel.id),
    scholar_name: fel.scholar_name ?? fel.student_name ?? 'Scholar',
    scheme_code: fel.scheme_code ?? 'NFST',
    institution: fel.institution_name ?? fel.institution ?? fel.university_name ?? '—',
    status: fel.status ?? 'ACTIVE',
    start_date: fel.start_date ?? null,
    end_date: fel.expected_end_date ?? fel.end_date ?? null,
    progress_reports: Array.isArray(fel.progress_reports)
      ? fel.progress_reports.map(normalizeProgressReport)
      : [],
    disbursements: Array.isArray(rawDisbursements)
      ? rawDisbursements.map(normalizeDisbursement)
      : [],
  };
};

export const fellowshipApi = {
  list: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(
        ([, v]) => v !== '' && v !== null && v !== undefined && v !== 'ALL'
      )
    );
    const response = await axiosClient.get('/fellowships/', { params: cleanParams });
    return toList(response.data ?? response).map(normalizeFellowship);
  },

  addDisbursement: async (fellowshipId, { quarter, amount, reference }) => {
    const payload = {
      quarter: quarter.trim(),
      amount: Number(amount),
      reference: reference.trim(),
    };
    const response = await axiosClient.post(`/fellowships/${fellowshipId}/disbursements/`, payload);
    return response.data ?? response;
  },
};