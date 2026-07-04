/** Article URLs from https://billyokeyo.dev/rss.xml */
export const BLOG_BASE = "https://billyokeyo.dev";

export const labBlogUrls: Record<string, string> = {
  idempotency: `${BLOG_BASE}/posts/idempotency-explained/`,
  "race-conditions": `${BLOG_BASE}/posts/race-conditions-explained/`,
  transactions: `${BLOG_BASE}/posts/database-transactions-explained/`,
  "isolation-levels": `${BLOG_BASE}/posts/database-transactions-explained/`,
  "distributed-locks": `${BLOG_BASE}/posts/why-your-django-app-needs-redis-and-celery-in-production/`,
  "outbox-pattern": `${BLOG_BASE}/posts/building-scalable-backend-systems/`,
  "saga-pattern": `${BLOG_BASE}/posts/building-scalable-backend-systems/`,
  cqrs: `${BLOG_BASE}/posts/building-scalable-backend-systems/`,
  "event-driven": `${BLOG_BASE}/posts/building-scalable-backend-systems/`,
};

export const labBlogTitles: Record<string, string> = {
  idempotency: "Idempotency Explained: Building APIs That Survive Retries",
  "race-conditions": "Race Conditions Explained",
  transactions: "Database Transactions Explained",
  "isolation-levels": "Database Transactions Explained",
  "distributed-locks": "Why Your Django App Needs Redis and Celery in Production",
  "outbox-pattern": "How to Build Scalable Backend Systems",
  "saga-pattern": "How to Build Scalable Backend Systems",
  cqrs: "How to Build Scalable Backend Systems",
  "event-driven": "How to Build Scalable Backend Systems",
};

export function getBlogUrl(slug: string): string {
  return labBlogUrls[slug] ?? `${BLOG_BASE}/posts/building-scalable-backend-systems/`;
}

export function getBlogTitle(slug: string): string {
  return labBlogTitles[slug] ?? "Building Scalable Backend Systems";
}
