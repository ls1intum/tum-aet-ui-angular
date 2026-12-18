import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { resizableStorageKey } from '@ui-sdk/angular/resizable';
import { TumAetUiSplitterParts } from './index';

@Component({
    imports: [TumAetUiSplitterParts],
    template: `
        <div
            uiResizable
            [step]="2"
            [orientation]="orientation()"
            [disabled]="disabled()"
            autoSaveId="review-test"
            (beforeLayoutChange)="locked() && $event.cancel()"
            (layoutCommit)="commits.push($event.value)"
        >
            <section uiResizablePanel id="submission" [defaultSize]="60" [minSize]="20">Submission</section>
            <div uiResizableHandle aria-label="Resize submission"></div>
            <section uiResizablePanel id="notes" [minSize]="30" collapsible><input aria-label="Feedback" /></section>
        </div>
    `,
})
class ReviewHost {
    readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
    readonly disabled = signal(false);
    readonly locked = signal(false);
    readonly commits: number[][] = [];
}

@Component({
    imports: [TumAetUiSplitterParts],
    template: `
        <div uiResizable [(layout)]="sizes" (layoutCommit)="commits.push($event.value)">
            <section uiResizablePanel>Submission</section>
            <div uiResizableHandle aria-label="Resize submission"></div>
            <section uiResizablePanel>Feedback</section>
        </div>
    `,
})
class ControlledReviewHost {
    readonly sizes = signal([55, 45]);
    readonly commits: number[][] = [];
}

describe('TumAetUiSplitterParts', () => {
    const key = resizableStorageKey('review-test');

    async function render() {
        const fixture = TestBed.createComponent(ReviewHost);
        fixture.detectChanges();
        await fixture.whenStable();
        const root = fixture.nativeElement as HTMLElement;
        const handle = root.querySelector<HTMLElement>('[role="separator"]')!;
        const press = async (key: string, shiftKey = false) => {
            for (const type of ['keydown', 'keyup']) {
                handle.dispatchEvent(new KeyboardEvent(type, { key, shiftKey, bubbles: true, cancelable: true }));
                await fixture.whenStable();
            }
        };
        return { fixture, host: fixture.componentInstance, root, handle, press };
    }

    beforeEach(() => localStorage.removeItem(key));
    afterEach(() => localStorage.removeItem(key));

    it('synchronizes controlled percentages on each step and commits on key release', async () => {
        const fixture = TestBed.createComponent(ControlledReviewHost);
        fixture.detectChanges();
        await fixture.whenStable();
        const host = fixture.componentInstance;
        const handle = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[role="separator"]')!;
        expect(handle.getAttribute('aria-valuenow')).toBe('55');
        host.sizes.set([40, 60]);
        await fixture.whenStable();
        expect(handle.getAttribute('aria-valuenow')).toBe('40');
        const key = { key: 'ArrowRight', bubbles: true, cancelable: true };
        handle.dispatchEvent(new KeyboardEvent('keydown', key));
        await fixture.whenStable();
        expect(host.sizes()).toEqual([41, 59]);
        expect(host.commits).toEqual([]);
        handle.dispatchEvent(new KeyboardEvent('keyup', key));
        await fixture.whenStable();
        expect(host.commits).toEqual([[41, 59]]);
    });

    it('names the pane, constrains the split and commits once per completed move', async () => {
        const { handle, press, host } = await render();
        expect(handle.getAttribute('aria-controls')).toBe('submission');
        expect(handle.getAttribute('aria-label')).toBe('Resize submission');
        expect(handle.tabIndex).toBe(0);
        await press('ArrowUp');
        await press('ArrowRight');
        await press('ArrowLeft', true);
        await press('Home');
        expect(host.commits).toEqual([
            [62, 38],
            [52, 48],
            [20, 80],
        ]);
        expect(handle.getAttribute('aria-valuenow')).toBe('20');
    });

    it('uses the vertical axis and leaves a disabled handle out of the tab order', async () => {
        const { fixture, handle, host, press } = await render();
        host.orientation.set('vertical');
        await fixture.whenStable();
        expect(handle.getAttribute('aria-orientation')).toBe('horizontal');
        await press('ArrowRight');
        await press('ArrowDown');
        expect(host.commits).toEqual([[62, 38]]);
        host.disabled.set(true);
        await fixture.whenStable();
        expect(handle.tabIndex).toBe(-1);
        await press('ArrowDown');
        expect(host.commits).toHaveLength(1);
    });

    it('retains the feedback draft while the second pane is collapsed and inert', async () => {
        const { handle, root, press } = await render();
        const input = root.querySelector('input')!;
        input.value = 'Use a loop';
        await press('Enter');
        expect(handle.getAttribute('aria-valuenow')).toBe('100');
        expect(input.closest('[inert]')).not.toBeNull();
        await press('Enter');
        expect(handle.getAttribute('aria-valuenow')).toBe('60');
        expect(root.querySelector('input')).toBe(input);
        expect(input.closest('[inert]')).toBeNull();
        expect(input.value).toBe('Use a loop');
    });

    it('restores a committed split and ignores canceled changes and malformed storage', async () => {
        localStorage.setItem(key, 'invalid');
        const { fixture, handle, host, press } = await render();
        expect(handle.getAttribute('aria-valuenow')).toBe('60');
        await press('ArrowRight');
        host.locked.set(true);
        await press('ArrowLeft');
        expect(host.commits).toEqual([[62, 38]]);
        fixture.destroy();
        expect((await render()).handle.getAttribute('aria-valuenow')).toBe('62');
    });
});
