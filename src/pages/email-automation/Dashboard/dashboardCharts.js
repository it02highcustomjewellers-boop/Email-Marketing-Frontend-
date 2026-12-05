export function donutSegments(items = []) {
  const counts = items.map(item => ({ ...item, count: Number(item.count) }))
    .filter(item => Number.isFinite(item.count) && item.count > 0);
  const total = counts.reduce((sum, item) => sum + item.count, 0);
  return counts.map(item => ({ ...item, value: item.count / total * 100 }));
}

const colors = { Sent: "#15c48a", Seen: "#8b50ee", Replied: "#168cf1", Interested: "#0e9d77", "Not Interested": "#64748b", Failed: "#ff3d55", Pending: "#e8a33b" };

export function campaignChartData(campaign) {
  // The server provides exclusive statuses for the selected reporting period.
  // Current/future pending inventory belongs to the Pending card, not this chart.
  const segments = donutSegments(Object.entries(campaign?.statusCounts || {}).map(([label, count]) => ({ label, count, color: colors[label] || "#64748b" })));
  return { total: segments.reduce((sum, item) => sum + item.count, 0), segments };
}
