import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import process from 'node:process';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parse } from 'yaml';

const root = resolve(import.meta.dirname, '..');
const workflow = parse(readFileSync(resolve(root, '.github/workflows/release.yml'), 'utf8'));

it('withholds publishing credentials until the build and both consumer checks pass', () => {
    expect(workflow.permissions).toEqual({});
    expect(
        Object.entries(workflow.jobs)
            .filter(([, job]) => job.permissions?.['id-token'] === 'write')
            .map(([name]) => name),
    ).toEqual(['stage']);
    expect(workflow.jobs.stage.needs).toEqual(expect.arrayContaining(['build', 'consumer']));
    expect(Object.keys(workflow.on)).toEqual(['workflow_dispatch']);
    expect(workflow.jobs.stage.if).toBe("github.ref_type == 'tag'");
    expect(workflow.jobs.stage.environment).toBe('npm-tum-aet-ui');
    expect(workflow.jobs.stage.steps.some((step) => step.uses?.startsWith('actions/checkout'))).toBe(false);
});

describe('release identity', () => {
    let directory;
    const gitEnvironment = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
    const git = (...args) => execFileSync('git', args, { cwd: directory, stdio: 'pipe', env: gitEnvironment });
    const commit = (message) => git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '--quiet', '--allow-empty', '-m', message);

    beforeEach(() => {
        directory = mkdtempSync(resolve(tmpdir(), 'tum-aet-ui-release-'));
        git('init', '--quiet');
        commit('Reviewed commit');
        git('update-ref', 'refs/remotes/origin/main', 'HEAD');
    });

    afterEach(() => rmSync(directory, { recursive: true, force: true }));

    it.each([
        { name: 'accepts a reviewed release', accepted: true },
        { name: 'accepts a prerelease on next', version: '1.3.0-rc.1', distTag: 'next', accepted: true },
        { name: 'allows rehearsal on an unmerged branch commit', refType: 'branch', ref: 'feature/ui', unmerged: true, accepted: true },
        { name: 'rejects a tag for a different version', ref: '@tumaet/ui-angular@2.0.0' },
        { name: 'rejects another package tag', ref: '@tumaet/ui-react@1.2.3' },
        { name: 'rejects a plain version tag', ref: '1.2.3' },
        { name: 'rejects a noncanonical version', version: 'v1.2.3' },
        { name: 'rejects a prerelease on latest', version: '1.3.0-rc.1' },
        { name: 'rejects build metadata', version: '1.2.3+build' },
        { name: 'rejects an unmerged release commit', unmerged: true },
    ])('$name', ({ version = '1.2.3', ref = `@tumaet/ui-angular@${version}`, refType = 'tag', distTag = 'latest', unmerged = false, accepted = false }) => {
        writeFileSync(resolve(directory, 'package.json'), JSON.stringify({ name: '@tumaet/ui-angular', version }));
        if (unmerged) {
            commit('Unreviewed commit');
        }
        const result = spawnSync(process.execPath, [resolve(root, 'scripts/validate-release.mjs')], {
            cwd: directory,
            env: { ...gitEnvironment, RELEASE_REF_TYPE: refType, RELEASE_REF: ref, RELEASE_DIST_TAG: distTag, GITHUB_OUTPUT: '' },
            encoding: 'utf8',
        });
        expect(result.status, result.stderr).toBe(accepted ? 0 : 1);
    });
});
