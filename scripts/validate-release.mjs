// Release workflow step: checks the release identity (package, version, dist tag, tag name) and, for a tag, that its commit is on main.
// Writes the validated dist tag to $GITHUB_OUTPUT when it runs in GitHub Actions.
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { validateRelease } from './release-policy.mjs';

const { name, version } = JSON.parse(readFileSync('package.json', 'utf8'));
const refType = process.env.RELEASE_REF_TYPE;
const distTag = validateRelease({ name, version, refType, ref: process.env.RELEASE_REF, distTag: process.env.RELEASE_DIST_TAG });
if (refType === 'tag') {
    // Throws when the tagged commit has not been reviewed into main.
    execFileSync('git', ['merge-base', '--is-ancestor', 'HEAD', 'origin/main'], { stdio: 'inherit' });
}
if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `dist_tag=${distTag}\n`);
}
console.log(`Release identity: ${name}@${version} on ${distTag}`);
