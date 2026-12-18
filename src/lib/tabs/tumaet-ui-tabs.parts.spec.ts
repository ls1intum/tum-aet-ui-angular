import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TumAetUiTabsParts } from './index';

@Component({
    imports: [TumAetUiTabsParts],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <section uiTabs [(value)]="view" (beforeValueChange)="locked() && $event.cancel()">
            <div uiTabsList aria-label="Course">
                <button uiTabsTab value="overview">Overview</button>
                <button uiTabsTab value="grading" [disabled]="true">Grading</button>
                <button uiTabsTab value="exercises">Exercises</button>
            </div>
            <div uiTabsPanel value="overview" keepMounted>
                <label>Title <input /></label>
            </div>
            <div uiTabsPanel value="grading" keepMounted>No grades yet</div>
            <div *uiTabsPanel="'exercises'">Two exercises</div>
        </section>
    `,
})
class TabsHost {
    readonly view = signal<string | null>('overview');
    readonly locked = signal(false);
}

@Component({
    imports: [TumAetUiTabsParts],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div uiTabs (valueChange)="selected.set($event)">
            <div uiTabsList aria-label="Exercises">
                @for (key of keys(); track key) {
                    <button uiTabsTab [value]="key" [disabled]="key === 'draft'">{{ key }}</button>
                }
            </div>
            @for (key of keys(); track key) {
                <div uiTabsPanel [value]="key">{{ key }}</div>
            }
        </div>
    `,
})
class DynamicTabsHost {
    readonly keys = signal(['draft', 'week-1', 'week-2']);
    readonly selected = signal<string | null>(null);
}

describe('TumAetUiTabsParts', () => {
    let fixture: ComponentFixture<TabsHost>;
    let host: TabsHost;
    let element: HTMLElement;
    let overview: HTMLButtonElement;
    let grading: HTMLButtonElement;
    let exercises: HTMLButtonElement;

    beforeEach(async () => {
        fixture = TestBed.createComponent(TabsHost);
        host = fixture.componentInstance;
        element = fixture.nativeElement as HTMLElement;
        await fixture.whenStable();
        [overview, grading, exercises] = Array.from(element.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    });

    it('pairs mounted panels by key and exposes a single tab stop', () => {
        const list = element.querySelector('[role="tablist"]');
        expect(list?.getAttribute('aria-label')).toBe('Course');
        const panels = element.querySelectorAll<HTMLElement>('[role="tabpanel"]');
        expect(panels).toHaveLength(2);
        [overview, grading].forEach((tab, index) => {
            expect(tab.getAttribute('aria-controls')).toBe(panels[index].id);
            expect(panels[index].getAttribute('aria-labelledby')).toBe(tab.id);
        });
        expect(panels[0].hidden).toBe(false);
        expect(panels[1].hidden).toBe(true);
        expect(exercises.hasAttribute('aria-controls')).toBe(false);
        expect([overview.tabIndex, grading.tabIndex, exercises.tabIndex]).toEqual([0, -1, -1]);
    });

    it('selects by click and accepts a new selection from the host', async () => {
        exercises.click();
        await fixture.whenStable();
        expect(host.view()).toBe('exercises');
        expect(exercises.getAttribute('aria-selected')).toBe('true');
        expect(element.querySelector('[role="tabpanel"]:not([hidden])')?.textContent).toBe('Two exercises');
        host.view.set('overview');
        await fixture.whenStable();
        expect(overview.getAttribute('aria-selected')).toBe('true');
        expect(exercises.getAttribute('aria-selected')).toBe('false');
    });

    it('preserves a mounted draft and removes structural content when leaving its tab', async () => {
        const field = element.querySelector('input')!;
        field.value = 'Edited title';
        exercises.click();
        await fixture.whenStable();
        expect(field.closest('[hidden]')).not.toBeNull();
        const panel = element.querySelector('[role="tabpanel"]:not([hidden])');
        expect(panel?.id).toBe(exercises.getAttribute('aria-controls'));
        overview.click();
        await fixture.whenStable();
        expect(element.contains(panel)).toBe(false);
        expect(element.querySelector('input')).toBe(field);
        expect(field.closest('[hidden]')).toBeNull();
        expect(field.value).toBe('Edited title');
    });

    it('allows an explicit null selection without inventing a fallback', async () => {
        host.view.set(null);
        await fixture.whenStable();
        expect(element.querySelector('[aria-selected="true"]')).toBeNull();
        expect(element.querySelector('[role="tabpanel"]:not([hidden])')).toBeNull();
        expect(overview.tabIndex).toBe(0);
    });

    it('announces disabled tabs and rejects their activation', async () => {
        expect(grading.getAttribute('aria-disabled')).toBe('true');
        grading.click();
        await fixture.whenStable();
        expect(host.view()).toBe('overview');
        expect(grading.getAttribute('aria-selected')).toBe('false');
    });

    it('lets the host cancel a change before a draft is left', async () => {
        host.locked.set(true);
        await fixture.whenStable();
        exercises.click();
        await fixture.whenStable();
        expect(host.view()).toBe('overview');
        expect(overview.getAttribute('aria-selected')).toBe('true');
    });
});

describe('TumAetUiTabsParts with generated views', () => {
    it('selects the first enabled tab and recovers when the active tab is removed in uncontrolled mode', async () => {
        const fixture = TestBed.createComponent(DynamicTabsHost);
        const element = fixture.nativeElement as HTMLElement;
        const selected = () => element.querySelector('[aria-selected="true"]')?.textContent;
        await fixture.whenStable();
        expect(selected()).toBe('week-1');
        fixture.componentInstance.keys.set(['draft', 'week-1', 'week-2', 'week-3']);
        await fixture.whenStable();
        element.querySelectorAll('button')[3].click();
        await fixture.whenStable();
        expect(selected()).toBe('week-3');
        fixture.componentInstance.keys.set(['draft', 'week-2', 'week-1']);
        await fixture.whenStable();
        expect(selected()).toBe('week-2');
        expect(fixture.componentInstance.selected()).toBe('week-2');
    });
});
