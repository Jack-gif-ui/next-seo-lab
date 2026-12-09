import { readFile } from "node:fs/promises";

const [id, snapshotFile, beforeFile, afterFile] = process.argv.slice(2);
if (!id || !snapshotFile || !beforeFile || !afterFile) {
  console.error("Usage: npm run seo:report -- EXPERIMENT_ID assignments.json before.json after.json");
  process.exit(1);
}

async function readJson(file) {
  return JSON.parse(await readFile(file, "utf8"));
}

function canonicalUrl(value) {
  const url = new URL(value);
  if (!["http:", "https:"].includes(url.protocol) || url.search || url.hash) {
    throw new Error(`Expected a canonical HTTP(S) page URL: ${value}`);
  }
  return url.href;
}

function metricsByPage(input, file) {
  if (!input || (input.rows !== undefined && !Array.isArray(input.rows))) {
    throw new Error(`${file}: expected Search Console API response with rows`);
  }
  const pages = new Map();
  for (const { keys, clicks, impressions, position } of input.rows ?? []) {
    if (!Array.isArray(keys) || keys.length !== 1) {
      throw new Error(`${file}: query with only the "page" dimension`);
    }
    const url = canonicalUrl(keys[0]);
    if (pages.has(url)) throw new Error(`${file}: duplicate page ${url}`);
    if (
      ![clicks, impressions, position].every((value) => Number.isFinite(value) && value >= 0) ||
      clicks > impressions
    ) {
      throw new Error(`${file}: invalid search metrics for ${url}`);
    }
    pages.set(url, { clicks, impressions, position });
  }
  return pages;
}

function totals(pages, urls) {
  let clicks = 0;
  let impressions = 0;
  let weightedPosition = 0;
  for (const url of urls) {
    const row = pages.get(url);
    clicks += row.clicks;
    impressions += row.impressions;
    weightedPosition += row.position * row.impressions;
  }
  return {
    clicks,
    impressions,
    ctrPercent: impressions ? (100 * clicks) / impressions : null,
    averagePosition: impressions ? weightedPosition / impressions : null,
  };
}

function summarizeGroup(assignments, before, after, bucket) {
  const urls = assignments.filter((page) => page.bucket === bucket).map((page) => page.url);
  const matched = urls.filter((url) => before.has(url) && after.has(url));
  const baseline = totals(before, matched);
  const result = totals(after, matched);
  return {
    assignedPages: urls.length,
    pagesWithBeforeData: urls.filter((url) => before.has(url)).length,
    pagesWithAfterData: urls.filter((url) => after.has(url)).length,
    matchedPages: matched.length,
    unmatchedUrls: urls.filter((url) => !before.has(url) || !after.has(url)),
    before: baseline,
    after: result,
    ctrChangePoints: baseline.ctrPercent === null || result.ctrPercent === null
      ? null
      : result.ctrPercent - baseline.ctrPercent,
  };
}

try {
  const [snapshot, beforeJson, afterJson] = await Promise.all([
    readJson(snapshotFile), readJson(beforeFile), readJson(afterFile),
  ]);
  const experiment = snapshot.experiments?.find((item) => item.id === id);
  if (!experiment?.assignments?.length) {
    throw new Error(`No assignments for ${id} in the snapshot`);
  }

  const urls = new Set();
  const assignments = experiment.assignments.map(({ url, bucket }) => {
    const page = canonicalUrl(url);
    if (urls.has(page) || !["control", "treatment"].includes(bucket)) {
      throw new Error(`Invalid or duplicate assignment for ${page}`);
    }
    urls.add(page);
    return { url: page, bucket };
  });
  const before = metricsByPage(beforeJson, beforeFile);
  const after = metricsByPage(afterJson, afterFile);
  const control = summarizeGroup(assignments, before, after, "control");
  const treatment = summarizeGroup(assignments, before, after, "treatment");

  console.log(JSON.stringify({
    experimentId: id,
    version: experiment.version,
    startedAt: experiment.startedAt,
    assignmentSnapshotAt: snapshot.generatedAt,
    control,
    treatment,
    ctrDifferenceInChangesPoints:
      control.ctrChangePoints === null || treatment.ctrChangePoints === null
        ? null
        : treatment.ctrChangePoints - control.ctrChangePoints,
  }, null, 2));
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
