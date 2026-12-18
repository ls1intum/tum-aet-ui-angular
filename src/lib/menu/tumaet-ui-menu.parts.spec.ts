import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TumAetUiMenuParts } from './index';

@Component({
    imports: [TumAetUiMenuParts],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <ng-container uiMenu [open]="false" (openChange)="requested.set($event)">
            <button type="button" uiMenuTrigger [disabled]="disabled()">Course actions</button>
            <div *uiMenuContent>
                <div uiMenuItem value="students">Add students</div>
            </div>
        </ng-container>
    `,
})
class MenuHost {
    readonly disabled = signal(false);
    readonly requested = signal(false);
}

describe('TumAetUiMenuParts', () => {
    it('requests opening from Arrow Down and waits for the controlled state to change', async () => {
        const fixture = TestBed.createComponent(MenuHost);
        await fixture.whenStable();
        const host: HTMLElement = fixture.nativeElement;
        const trigger = host.querySelector('button')!;
        expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
        trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
        await fixture.whenStable();
        expect(fixture.componentInstance.requested()).toBe(true);
        expect(trigger.getAttribute('aria-expanded')).toBe('false');
        expect(host.querySelector('[role="menu"]')).toBeNull();
    });

    it('keeps a disabled native trigger out of the tab order and ignores presses', async () => {
        const fixture = TestBed.createComponent(MenuHost);
        fixture.componentInstance.disabled.set(true);
        await fixture.whenStable();
        const trigger: HTMLButtonElement = fixture.nativeElement.querySelector('button');
        expect(trigger.disabled).toBe(true);
        trigger.focus();
        trigger.click();
        expect(document.activeElement).not.toBe(trigger);
        expect(fixture.componentInstance.requested()).toBe(false);
    });
});
