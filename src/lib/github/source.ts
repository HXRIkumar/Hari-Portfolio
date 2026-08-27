import type { ActivityEvent, Repo, WorkItem } from '@/types/content'
import { mockActivity, mockCurrentWork, mockRepos } from '@/content/github.mock'

/**
 * GitHub data, behind an interface so the mock → live REST swap is a one-file
 * change. UI depends ONLY on `getGitHubSource()`, never on the fixtures.
 */
export interface GitHubSource {
  recentRepos(): Promise<Repo[]>
  recentActivity(): Promise<ActivityEvent[]>
  currentWork(): Promise<WorkItem[]>
}

class MockGitHubSource implements GitHubSource {
  async recentRepos(): Promise<Repo[]> {
    return [...mockRepos].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }
  async recentActivity(): Promise<ActivityEvent[]> {
    return [...mockActivity].sort((a, b) => b.date.localeCompare(a.date))
  }
  async currentWork(): Promise<WorkItem[]> {
    return mockCurrentWork
  }
}

/* ──────────────────────────────────────────────────────────────
   SWAP POINT (Phase 6): implement RestGitHubSource against the
   GitHub REST API (token from env, cached/revalidated server-side)
   and select it when GITHUB_SOURCE === 'rest'. UI needs no changes.
   ────────────────────────────────────────────────────────────── */
export function getGitHubSource(): GitHubSource {
  // const source = process.env.GITHUB_SOURCE ?? 'mock'
  // if (source === 'rest') return new RestGitHubSource(...)
  return new MockGitHubSource()
}
