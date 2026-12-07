import { useCallback, useState } from 'react';
import { downloadCsv, performanceCsv } from '../utils/referralReport';
import { loadFullSummary, useReferralSummary } from './useReferralSummary';

/** The Referral Performance tab: the summary with its own filters, plus a by-clinic CSV export. */
export function useReferralPerformance() {
  const report = useReferralSummary();
  const { filters } = report;
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(null);

  // Fetched fresh with the filters as they are now, so the file matches even if Apply wasn't pressed.
  const exportCsv = useCallback(async () => {
    setExporting(true);
    setExportError(null);
    try {
      downloadCsv('referral_performance_by_clinic.csv', performanceCsv(await loadFullSummary(filters)));
    } catch (err) {
      setExportError(err);
    } finally {
      setExporting(false);
    }
  }, [filters]);

  return { ...report, exporting, exportError, exportCsv };
}
