import { callAI } from "@/lib/ai/client";
import type { Comment } from "@/types/db";

export interface ClusterResult {
  name: string;
  description: string;
  severity: number; // 1–5
  color: string;
  commentIndices: number[];
}

export interface MasterTheme {
  name: string;
  description: string;
  severity: number;
  color: string;
  merges: string[]; // original cluster names that merged into this
}

const THEME_COLORS = [
  "#4d76ff", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6",
  "#06b6d4", "#f97316", "#84cc16", "#ec4899", "#6366f1",
  "#14b8a6", "#eab308", "#dc2626", "#9333ea", "#0ea5e9",
];

function getColor(index: number): string {
  return THEME_COLORS[index % THEME_COLORS.length];
}

function sanitizeComment(body: string): string {
  return body
    .replace(/<[^>]*>/g, "")   // strip HTML
    .replace(/\s+/g, " ")       // normalize whitespace
    .trim()
    .slice(0, 400);             // cap length
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

export async function clusterBatch(
  comments: { index: number; body: string }[]
): Promise<ClusterResult[]> {
  const commentList = comments
    .map((c) => `[${c.index}] ${sanitizeComment(c.body)}`)
    .join("\n");

  const prompt = `You are an expert audience researcher analyzing user comments from an online learning platform.

Analyze these ${comments.length} comments and identify 5-12 distinct thematic clusters.

Comments:
${commentList}

For each cluster, return a JSON object with:
- name: short specific label (3-6 words)
- description: one sentence summary
- severity: average pain/frustration level (1=mild, 5=critical)
- commentIndices: array of comment index numbers that belong to this cluster

Respond with ONLY a valid JSON array. No markdown, no explanation.

Example format:
[
  {
    "name": "Python Version Confusion",
    "description": "Users struggle with Python 2 vs 3 compatibility issues in tutorials.",
    "severity": 3,
    "commentIndices": [0, 5, 12, 23]
  }
]`;

  const text = await callAI(prompt, 4096);

  try {
    const parsed = JSON.parse(text) as ClusterResult[];
    return parsed.map((c) => ({ ...c, color: "#4d76ff" }));
  } catch {
    // Try to extract JSON from response
    const match = text.match(/\[[\s\S]*\]/);
    if (match) {
      try {
        const parsed = JSON.parse(match[0]) as ClusterResult[];
        return parsed.map((c) => ({ ...c, color: "#4d76ff" }));
      } catch {
        return [];
      }
    }
    return [];
  }
}

export async function mergeClusters(
  allClusters: { name: string; description: string; severity: number }[]
): Promise<MasterTheme[]> {
  const clusterList = allClusters
    .map((c, i) => `[${i}] "${c.name}": ${c.description}`)
    .join("\n");

  const prompt = `You are merging theme clusters from audience research.

Given these ${allClusters.length} cluster labels (from multiple analysis batches), merge duplicates and near-duplicates into 5-15 canonical master themes.

Clusters:
${clusterList}

Return ONLY a valid JSON array. Each object:
- name: canonical theme name (3-6 words)
- description: one sentence summary
- severity: average severity 1-5 (average of merged clusters)
- merges: array of original cluster names that were merged here

Example:
[
  {
    "name": "Tutorial Code Errors",
    "description": "Users encounter bugs and deprecated code in tutorial examples.",
    "severity": 3,
    "merges": ["Broken Code Examples", "Outdated Tutorial Code", "Code Not Working"]
  }
]`;

  const text = await callAI(prompt, 4096);

  try {
    const parsed = JSON.parse(text) as Omit<MasterTheme, "color">[];
    return parsed.map((t, i) => ({ ...t, color: getColor(i) }));
  } catch {
    const match = text.match(/\[[\s\S]*\]/);
    if (match) {
      try {
        const parsed = JSON.parse(match[0]) as Omit<MasterTheme, "color">[];
        return parsed.map((t, i) => ({ ...t, color: getColor(i) }));
      } catch {
        return [];
      }
    }
    return [];
  }
}

export async function runClusteringPipeline(
  comments: Comment[],
  batchSize = 150
): Promise<{
  masterThemes: MasterTheme[];
  commentThemeMap: Map<number, string>; // commentId -> masterThemeName
}> {
  const validComments = comments.filter((c) => c.body.trim().length >= 10);

  // Stage 1: Batch and cluster
  const indexed = validComments.map((c, i) => ({ index: i, id: c.id, body: c.body }));
  const batches = chunkArray(indexed, batchSize);

  const allBatchResults: {
    clusterName: string;
    commentIds: number[];
  }[] = [];
  const allClusterSummaries: { name: string; description: string; severity: number }[] = [];

  for (const batch of batches) {
    const batchInput = batch.map((b) => ({ index: b.index, body: b.body }));
    const clusters = await clusterBatch(batchInput);

    for (const cluster of clusters) {
      const commentIds = cluster.commentIndices
        .map((i) => batch[i]?.id)
        .filter(Boolean) as number[];
      allBatchResults.push({ clusterName: cluster.name, commentIds });
      allClusterSummaries.push({
        name: cluster.name,
        description: cluster.description,
        severity: cluster.severity,
      });
    }
  }

  // Stage 2: Merge into master themes
  let masterThemes: MasterTheme[] = [];
  if (allClusterSummaries.length > 0) {
    masterThemes = await mergeClusters(allClusterSummaries);
  }

  // Stage 3: Build comment → master theme map
  const commentThemeMap = new Map<number, string>();

  // Build lookup: original cluster name → master theme name
  const clusterToMaster = new Map<string, string>();
  for (const master of masterThemes) {
    for (const originalName of master.merges) {
      clusterToMaster.set(originalName.toLowerCase(), master.name);
    }
    // Also map master to itself
    clusterToMaster.set(master.name.toLowerCase(), master.name);
  }

  for (const batchResult of allBatchResults) {
    const masterName = clusterToMaster.get(batchResult.clusterName.toLowerCase());
    if (masterName) {
      for (const commentId of batchResult.commentIds) {
        if (!commentThemeMap.has(commentId)) {
          commentThemeMap.set(commentId, masterName);
        }
      }
    }
  }

  return { masterThemes, commentThemeMap };
}
