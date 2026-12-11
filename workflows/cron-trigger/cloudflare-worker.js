/**
 * Cloudflare Worker：每天北京时间 09:00 准点触发 GitHub Actions
 *
 * 为什么需要它：GitHub 的 schedule 是"尽力而为"调度，高峰期会延迟数小时
 * （本仓库实测 6~14 小时），改 cron 分钟数救不回来。定时调用 workflow_dispatch
 * 的接口则会立刻创建运行，不受调度队列影响。
 *
 * 部署步骤：
 *   1. GitHub → Settings → Developer settings → Fine-grained tokens
 *      只授权 tyh321/juejin-helper 仓库，权限 Repository permissions → Actions: Read and write
 *   2. npm i -g wrangler && wrangler login
 *   3. 在任意空目录建 wrangler.toml：
 *
 *        name = "juejin-helper-cron"
 *        main = "cloudflare-worker.js"
 *        compatibility_date = "2026-01-01"
 *
 *        [triggers]
 *        crons = ["0 1 * * *"]        # UTC 01:00 = 北京时间 09:00
 *
 *   4. wrangler secret put GITHUB_TOKEN   # 粘贴第 1 步的 PAT
 *      wrangler deploy
 *
 * 如果不想用 Cloudflare：任何能发 HTTP POST 的定时器都行（自己服务器的 crontab、
 * cron-job.org 的自定义 header、腾讯云函数定时触发器…），只要在 09:00 发这一个请求：
 *
 *   curl -sS -X POST \
 *     -H "Authorization: Bearer <PAT>" \
 *     -H "Accept: application/vnd.github+json" \
 *     https://api.github.com/repos/tyh321/juejin-helper/actions/workflows/auto.yml/dispatches \
 *     -d '{"ref":"main"}'
 *
 *   成功返回 204 空响应。
 */
export default {
  async scheduled(_event, env, _ctx) {
    const repo = "tyh321/juejin-helper";
    const url = `https://api.github.com/repos/${repo}/actions/workflows/auto.yml/dispatches`;

    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "juejin-helper-cron",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ ref: "main" })
    });

    const body = res.status === 204 ? "" : await res.text();
    console.log(`dispatch ${res.status} ${body}`);

    if (!res.ok) {
      throw new Error(`dispatch failed: ${res.status} ${body}`);
    }
  }
};
