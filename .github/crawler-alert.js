// 🕷 The crawlers' alert (.github/workflows/crawlers.yml): a crawler that fails opens one issue for itself,
// "🕷 Crawler alert: <crawler>", or adds the new failure to the one already open; the next passing run closes it.
module.exports = async ({ github, context, name, failed }) => {
  const { owner, repo } = context.repo;
  const title = `🕷 Crawler alert: ${name}`;
  const run = `${context.serverUrl}/${owner}/${repo}/actions/runs/${context.runId}`;
  const open = (await github.paginate(github.rest.issues.listForRepo, { owner, repo, state: 'open', per_page: 100 }))
    .find((i) => !i.pull_request && i.title === title);
  const when = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  if (failed) {
    const body = `The crawler **${name}** found a problem on ${when}. Its log says which check failed: ${run}\n\nThis issue closes by itself once the crawler passes again.`;
    if (open) await github.rest.issues.createComment({ owner, repo, issue_number: open.number, body: `Still failing on ${when}: ${run}` });
    else await github.rest.issues.create({ owner, repo, title, body });
  } else if (open) {
    await github.rest.issues.createComment({ owner, repo, issue_number: open.number, body: `✅ Passing again on ${when}: ${run}` });
    await github.rest.issues.update({ owner, repo, issue_number: open.number, state: 'closed' });
  }
};
