import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TUM_AET_UI_TRANSLATOR } from '../i18n/tumaet-ui-translations';
import { TumAetUiPanelComponent } from './index';

@Component({
    imports: [TumAetUiPanelComponent],
    template: `
        <tumaet-ui-panel [header]="header()" [toggleable]="toggleable()" [toggleAriaLabel]="label()" [(collapsed)]="collapsed">
            <span tumAetUiPanelHeader>Due tomorrow</span>
            <input aria-label="Feedback" />
            <button type="button" tumAetUiPanelFooter>Save draft</button>
        </tumaet-ui-panel>
    `,
})
class PanelHost {
    readonly header = signal('Review');
    readonly label = signal<string | undefined>(undefined);
    readonly toggleable = signal(true);
    readonly collapsed = signal(false);
}

describe('TumAetUiPanelComponent', () => {
    function render() {
        const fixture = TestBed.createComponent(PanelHost);
        fixture.detectChanges();
        const root = fixture.nativeElement as HTMLElement;
        const toggle = root.querySelector<HTMLButtonElement>('button[aria-expanded]')!;
        const panel = root.querySelector<HTMLElement>('#' + toggle.getAttribute('aria-controls'))!;
        return { fixture, host: fixture.componentInstance, root, toggle, panel };
    }

    it('references the same visible title from the trigger and controlled region', () => {
        const { root, toggle, panel } = render();
        expect(toggle.getAttribute('aria-expanded')).toBe('true');
        expect(panel.getAttribute('role')).toBe('region');
        const title = root.querySelector('#' + panel.getAttribute('aria-labelledby'))!;
        expect(title.textContent).toContain('Review');
        expect(title.textContent).toContain('Due tomorrow');
        expect(toggle.getAttribute('aria-labelledby')).toBe(title.id);
        expect(toggle.hasAttribute('aria-label')).toBe(false);
    });

    it('uses the supplied name for a projected header and omits the unnamed region', async () => {
        const { fixture, host, toggle, panel } = render();
        host.header.set('');
        host.label.set('Review feedback');
        await fixture.whenStable();
        expect(toggle.getAttribute('aria-label')).toBe('Review feedback');
        expect(toggle.hasAttribute('aria-labelledby')).toBe(false);
        expect(panel.hasAttribute('role')).toBe(false);
    });

    it('updates both translated fallback names when the catalog changes independently of the disclosure state', async () => {
        const translationChanges = signal(0);
        let catalog: Record<string, string> = { 'tumAetUi.panel.collapse': 'Collapse', 'tumAetUi.panel.expand': 'Expand' };
        TestBed.configureTestingModule({
            providers: [{ provide: TUM_AET_UI_TRANSLATOR, useValue: { translationChanges, translate: (key: string) => catalog[key] } }],
        });
        const { fixture, host, toggle } = render();
        host.header.set(' ');
        await fixture.whenStable();
        expect(toggle.getAttribute('aria-label')).toBe('Collapse');
        catalog = { 'tumAetUi.panel.collapse': 'Einklappen', 'tumAetUi.panel.expand': 'Ausklappen' };
        translationChanges.set(1);
        await fixture.whenStable();
        expect(toggle.getAttribute('aria-label')).toBe('Einklappen');
        toggle.click();
        await fixture.whenStable();
        expect(toggle.getAttribute('aria-label')).toBe('Ausklappen');
        catalog = { 'tumAetUi.panel.expand': 'Expand' };
        translationChanges.set(2);
        await fixture.whenStable();
        expect(toggle.getAttribute('aria-label')).toBe('Expand');
    });

    it('reflects both directions of collapsed and retains the draft and footer while inert', async () => {
        const { fixture, host, toggle, panel } = render();
        const input = panel.querySelector('input')!;
        input.value = 'Add a counterexample';
        toggle.click();
        await fixture.whenStable();
        expect(host.collapsed()).toBe(true);
        expect(toggle.getAttribute('aria-expanded')).toBe('false');
        expect(panel.hasAttribute('inert')).toBe(true);
        expect(panel.querySelector('button')?.textContent).toBe('Save draft');
        host.collapsed.set(false);
        await fixture.whenStable();
        expect(panel.hasAttribute('inert')).toBe(false);
        expect(toggle.getAttribute('aria-expanded')).toBe('true');
        expect(panel.querySelector('input')).toBe(input);
        expect(input.value).toBe('Add a counterexample');
    });

    it('restores focus to the trigger when a controlled collapse hides a focused footer action', async () => {
        const { fixture, host, toggle, panel } = render();
        panel.querySelector('button')!.focus();
        host.collapsed.set(true);
        await fixture.whenStable();
        expect(document.activeElement).toBe(toggle);
        expect(panel.hidden).toBe(true);
        expect(toggle.getAttribute('aria-controls')).toBe(panel.id);
    });

    it('keeps content visible while toggling is unavailable without overwriting the model', async () => {
        const { fixture, root, host, panel } = render();
        host.collapsed.set(true);
        host.toggleable.set(false);
        await fixture.whenStable();
        expect(root.querySelector('button[aria-expanded]')).toBeNull();
        expect(panel.hidden).toBe(false);
        expect(panel.hasAttribute('inert')).toBe(false);
        expect(host.collapsed()).toBe(true);
        host.toggleable.set(true);
        await fixture.whenStable();
        expect(root.querySelector('button[aria-expanded]')?.getAttribute('aria-expanded')).toBe('false');
    });
});
