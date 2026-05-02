export async function marketCheckActivity() {
  return { checkedAt: new Date().toISOString(), interval: "1m" };
}

export async function opportunityRankingActivity() {
  return { rankedAt: new Date().toISOString(), interval: "5m" };
}

export async function reconciliationActivity() {
  return { reconciledAt: new Date().toISOString(), interval: "1m" };
}

export async function dailyPnlSummaryActivity() {
  return { summarizedAt: new Date().toISOString(), interval: "1d" };
}

export async function incidentEscalationActivity() {
  return { escalatedAt: new Date().toISOString(), status: "escalated" };
}
