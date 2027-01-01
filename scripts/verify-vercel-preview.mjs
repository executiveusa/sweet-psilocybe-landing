// Read-only verification of the existing Git/Vercel preview integration.
// The job must not create a deployment or use a Vercel token.
import { pathToFileURL } from 'node:url';

export const REPO = 'executiveusa/sweet-psilocybe-landing';
export const CONTEXT = 'Vercel – sweet-psilocybe-landing';
const CREATOR = 'vercel[bot]';
const CREATOR_ID = 35613825;
const API = 'https://api.github.com';
const TARGET = /^\/the-pauli-effect\/sweet-psilocybe-landing\/[A-Za-z0-9_-]+$/;

function assertSha(sha) {
  if (typeof sha !== 'string' || !/^[a-f0-9]{40}$/.test(sha)) {
    throw Error('Expected exact 40-character PR head SHA');
  }
}

export function validatePreviewStatus(statuses, sha) {
  assertSha(sha);
  if (!Array.isArray(statuses)) throw Error('Malformed GitHub status response');
  // GitHub returns newest statuses first. Never accept an older successful
  // Vercel status if a later status is pending, failed or untrusted.
  const status = statuses.find(s => s?.context === CONTEXT);
  if (!status) throw Error('Expected Vercel preview context missing');
  if (status.url !== `${API}/repos/${REPO}/statuses/${sha}`) {
    throw Error('Vercel status does not bind the exact PR head SHA');
  }
  if (status.creator?.login !== CREATOR || status.creator?.id !== CREATOR_ID) {
    throw Error('Vercel status creator is not the verified GitHub integration');
  }
  if (status.state === 'pending') return { state:'pending' };
  if (status.state !== 'success') throw Error('Expected Vercel preview status failed');
  let url;
  try { url = new URL(status.target_url); } catch { throw Error('Invalid Vercel preview target'); }
  if (url.protocol !== 'https:' || url.host !== 'vercel.com' || url.username || url.password ||
      url.search || url.hash || !TARGET.test(url.pathname)) {
    throw Error('Unexpected Vercel preview target');
  }
  return { state:'success', target:url.href };
}

export async function waitForPreview({sha, read, sleep = ms => new Promise(r => setTimeout(r, ms)),
  maxAttempts = 30, intervalMs = 10000, maxWaitMs = 300000, now = Date.now}) {
  assertSha(sha);
  const deadline=now()+maxWaitMs;
  for (let attempt=1; attempt<=maxAttempts; attempt++) {
    const result=validatePreviewStatus(await read(sha),sha);
    if (result.state==='success') return result;
    const remaining=deadline-now();
    if (attempt===maxAttempts || remaining<=0) break;
    await sleep(Math.min(intervalMs,remaining));
  }
  throw Error('Timed out waiting for the exact Vercel preview');
}

async function main() {
  const { GH_TOKEN:token, PR_HEAD_SHA:sha, PR_HEAD_REPO:headRepo, GITHUB_REPOSITORY:repo }=process.env;
  assertSha(sha);
  if (repo!==REPO || headRepo!==REPO || !token) throw Error('Missing authorized read-only PR status context');
  const read=async exactSha=>{
    assertSha(exactSha);
    // Fixed host/repository, exact SHA. Do not follow redirects with a token.
    const response=await fetch(`${API}/repos/${REPO}/commits/${exactSha}/statuses?per_page=100`,{
      headers:{Authorization:`Bearer ${token}`,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},
      redirect:'error', signal:AbortSignal.timeout(10000)
    });
    if (!response.ok) throw Error(`GitHub status request failed (HTTP ${response.status})`);
    return response.json();
  };
  const result=await waitForPreview({sha,read});
  console.log(`Verified Git/Vercel preview for exact PR head ${sha}: ${result.target}`);
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  main().catch(error=>{console.error('Preview verification failed:',error.message); process.exitCode=1;});
}
