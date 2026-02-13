/**
 * Utility functions for the DeepResearch API
 */

/**
 * Calculate progress percentage based on depth and breadth
 */
export function calculateProgress(
  currentDepth: number,
  maxDepth: number,
  currentQuery: number,
  totalQueries: number
): number {
  const depthProgress = ((maxDepth - currentDepth) / maxDepth) * 100;
  const queryProgress = (currentQuery / totalQueries) * (100 / maxDepth);
  return Math.min(Math.round(depthProgress + queryProgress), 95);
}
