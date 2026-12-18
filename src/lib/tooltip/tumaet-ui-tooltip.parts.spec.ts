import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TumAetUiTooltipParts } from './index';

@Component({
    imports: [TumAetUiTooltipParts],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <ng-container uiTooltip>
            <button type="button" uiTooltipTrigger>Export</button>
            <div *uiTooltipContent>Download as {{ format() }}</div>
        </ng-container>
        <ng-container uiTooltip type="label">
            <button type="button" uiTooltipTrigger><span aria-hidden="true">×</span></button>
            <div *uiTooltipContent>Close preview</div>
        </ng-container>
    `,
})
class TooltipHost {
    readonly format = signal('CSV');
}

describe('TumAetUiTooltipParts', () => {
    it('describes the named button before focus and keeps the description current', async () => {
        const fixture = TestBed.createComponent(TooltipHost);
        await fixture.whenStable();
        const host: HTMLElement = fixture.nativeElement;
        const trigger = host.querySelector('button')!;
        const hint = document.getElementById(trigger.getAttribute('aria-describedby')!);
        expect(hint?.getAttribute('role')).toBe('tooltip');
        expect(hint?.textContent).toBe('Download as CSV');
        expect(trigger.hasAttribute('aria-labelledby')).toBe(false);
        fixture.componentInstance.format.set('Excel');
        await fixture.whenStable();
        expect(hint?.textContent).toBe('Download as Excel');
    });

    it('names the icon-only control from its own tooltip', async () => {
        const fixture = TestBed.createComponent(TooltipHost);
        await fixture.whenStable();
        const host: HTMLElement = fixture.nativeElement;
        const icon = host.querySelectorAll('button')[1];
        const label = document.getElementById(icon.getAttribute('aria-labelledby')!);
        expect(label?.textContent).toBe('Close preview');
        expect(icon.hasAttribute('aria-describedby')).toBe(false);
    });
});
