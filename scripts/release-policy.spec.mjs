import { describe, expect, it } from 'vitest';
import { validateRelease, validateVersion } from './release-policy.mjs';

const release = { name: '@tumaet/ui-angular', version: '0.4.0', refType: 'tag', ref: '@tumaet/ui-angular@0.4.0', distTag: 'latest' };

describe('release policy', () => {
    it('accepts canonical versions and recognizes prereleases', () => {
        expect(validateVersion('1.2.3')).toEqual({ prerelease: false });
        expect(validateVersion('0.5.0-rc.1')).toEqual({ prerelease: true });
    });

    it('rejects versions that do not identify one immutable package', () => {
        for (const version of ['1.2', 'v1.2.3', '01.2.3', '1.2.3-rc.01', '1.2.3+build.1', '']) {
            expect(() => validateVersion(version), version).toThrow();
        }
    });

    it('accepts a stable release from its tag', () => {
        expect(validateRelease(release)).toBe('latest');
        expect(validateRelease({ ...release, distTag: 'next' })).toBe('next');
    });

    it('validates a branch without a tag', () => {
        expect(validateRelease({ ...release, refType: 'branch', ref: 'main', distTag: 'next' })).toBe('next');
    });

    it('rejects a tag that does not match the package and version', () => {
        expect(() => validateRelease({ ...release, ref: '@tumaet/ui-angular@0.3.0' })).toThrow('The git tag must match');
        expect(() => validateRelease({ ...release, ref: '0.4.0' })).toThrow('The git tag must match');
    });

    it('keeps prereleases off latest and requires a known dist tag', () => {
        expect(() => validateRelease({ ...release, version: '0.5.0-rc.1', ref: '@tumaet/ui-angular@0.5.0-rc.1' })).toThrow('non-latest');
        expect(validateRelease({ ...release, version: '0.5.0-rc.1', ref: '@tumaet/ui-angular@0.5.0-rc.1', distTag: 'next' })).toBe('next');
        expect(() => validateRelease({ ...release, distTag: 'stable' })).toThrow('dist tag');
    });

    it('releases only this package', () => {
        expect(() => validateRelease({ ...release, name: '@tumaet/ui-react' })).toThrow();
    });
});
