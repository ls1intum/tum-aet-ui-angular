import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TumAetUiPopoverParts } from './index';

@Component({
    imports: [TumAetUiPopoverParts],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <ng-container uiPopover (beforeOpenChange)="requested.set($event.value); $event.cancel()" (openChange)="open.set($event)">
            <button type="button" uiPopoverTrigger [disabled]="disabled()">Review</button>
            <div *uiPopoverContent>
                <h2 uiPopoverTitle>Submission summary</h2>
                <button type="button" uiPopoverClose>Done</button>
            </div>
        </ng-container>
    `,
})
class PopoverHost {
    readonly disabled = signal(false);
    readonly requested = signal(false);
    readonly open = signal(false);
}

describe('TumAetUiPopoverParts', () => {
    it('keeps the dialog unmounted and the trigger collapsed when opening is cancelled', async () => {
        const fixture = TestBed.createComponent(PopoverHost);
        await fixture.whenStable();
        const host: HTMLElement = fixture.nativeElement;
        const trigger = host.querySelector('button')!;
        expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
        trigger.click();
        await fixture.whenStable();
        expect(fixture.componentInstance.requested()).toBe(true);
        expect(fixture.componentInstance.open()).toBe(false);
        expect(trigger.getAttribute('aria-expanded')).toBe('false');
        expect(host.querySelector('[role="dialog"]')).toBeNull();
    });

    it('accepts a press only once the trigger becomes available', async () => {
        const fixture = TestBed.createComponent(PopoverHost);
        fixture.componentInstance.disabled.set(true);
        await fixture.whenStable();
        const trigger: HTMLButtonElement = fixture.nativeElement.querySelector('button');
        trigger.click();
        expect(fixture.componentInstance.requested()).toBe(false);
        fixture.componentInstance.disabled.set(false);
        await fixture.whenStable();
        trigger.click();
        expect(fixture.componentInstance.requested()).toBe(true);
    });
});
