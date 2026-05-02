import { proxyActivities, sleep } from "@temporalio/workflow";

const activities = proxyActivities<{
  marketCheckActivity: () => Promise<unknown>;
  opportunityRankingActivity: () => Promise<unknown>;
  reconciliationActivity: () => Promise<unknown>;
  dailyPnlSummaryActivity: () => Promise<unknown>;
  incidentEscalationActivity: () => Promise<unknown>;
}>({
  startToCloseTimeout: "1 minute"
});

export async function oneMinuteMarketChecksWorkflow() {
  for (;;) {
    await activities.marketCheckActivity();
    await sleep("1 minute");
  }
}

export async function fiveMinuteOpportunityRankingWorkflow() {
  for (;;) {
    await activities.opportunityRankingActivity();
    await sleep("5 minutes");
  }
}

export async function oneMinuteReconciliationWorkflow() {
  for (;;) {
    await activities.reconciliationActivity();
    await sleep("1 minute");
  }
}

export async function dailyPnlSummaryWorkflow() {
  for (;;) {
    await activities.dailyPnlSummaryActivity();
    await sleep("1 day");
  }
}

export async function incidentEscalationWorkflow(timeoutMinutes = 15) {
  await sleep(`${timeoutMinutes} minutes`);
  return activities.incidentEscalationActivity();
}
