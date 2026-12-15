import assert from 'node:assert/strict';
import semver from 'semver';

export const PACKAGE_NAME = '@tumaet/ui-angular';
export const DIST_TAGS = ['latest', 'next', 'alpha', 'beta', 'rc'];

/** A version is a canonical SemVer version without build metadata, which npm drops and so cannot identify an immutable release. */
export function validateVersion(version) {
    assert.equal(typeof version, 'string');
    const parsed = semver.parse(version);
    assert.ok(parsed, 'Use a valid SemVer version');
    assert.equal(parsed.version, version, 'Versions must use their canonical SemVer identity');
    assert.equal(parsed.build.length, 0, 'Build metadata is not supported');
    return { prerelease: parsed.prerelease.length > 0 };
}

/**
 * Checks what the Release workflow is about to stage: the package, its version, the npm dist tag and, for a tag ref, that the tag names
 * this package and version. A prerelease never goes to `latest`. Returns the dist tag.
 */
export function validateRelease({ name, version, refType, ref, distTag }) {
    assert.equal(name, PACKAGE_NAME);
    const { prerelease } = validateVersion(version);
    assert.ok(DIST_TAGS.includes(distTag), 'Choose an explicit supported npm dist tag');
    assert.ok(!prerelease || distTag !== 'latest', 'Prereleases must use a non-latest dist tag');
    assert.ok(['branch', 'tag'].includes(refType), 'Unknown release ref type');
    if (refType === 'tag') {
        assert.equal(ref, `${name}@${version}`, 'The git tag must match the package name and version');
    }
    return distTag;
}
