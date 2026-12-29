import React from 'react';
import AlertBanner from './AlertBanner';

export default function DemoConfigNotice() {
  return (
    <AlertBanner variant="info" title="Demonstration Scheme Rules Active">
      NFST and NOS eligibility criteria and document checklists displayed here are configurable demonstration rules for development. Official Ministry of Tribal Affairs (MoTA) guidelines can be configured via the Scheme Administration module without changing application code.
    </AlertBanner>
  );
}
