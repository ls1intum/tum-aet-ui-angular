import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { TumAetUiDialogComponent } from './tumaet-ui-dialog.component';

@Component({
    imports: [TumAetUiDialogComponent],
    template: `
        <tumaet-ui-dialog
            [(visible)]="open"
            [header]="header()"
            [showHeader]="showHeader()"
            [ariaLabel]="label()"
            ariaDescribedBy="course-description"
            [closable]="closable()"
            [closeOnEscape]="closeOnEscape()"
            [dismissableMask]="dismissableMask()"
            [contentPadding]="padding()"
            (shown)="shown()"
            (hidden)="hidden()"
        >
            @if (customTitle()) {
                <ng-template #header><h2>New course</h2></ng-template>
            }
            <p id="course-description">Choose a course name.</p>
            <input aria-label="Course name" />
            <ng-template #footer><button type="button" (click)="open.set(false)">Save</button></ng-template>
        </tumaet-ui-dialog>
    `,
})
class HostComponent {
    readonly dialog = viewChild.required(TumAetUiDialogComponent);
    readonly open = signal(false);
    readonly header = signal<string | undefined>('Edit course');
    readonly label = signal<string | undefined>(undefined);
    readonly customTitle = signal(false);
    readonly showHeader = signal(true);
    readonly closable = signal(true);
    readonly closeOnEscape = signal(true);
    readonly dismissableMask = signal(false);
    readonly padding = signal<'default' | 'none'>('default');
    readonly shown = vi.fn();
    readonly hidden = vi.fn();
}

@Component({
    imports: [TumAetUiDialogComponent],
    template: `
        <tumaet-ui-dialog [visible]="true" header="Edit course">
            <tumaet-ui-dialog [(visible)]="childOpen">
                <ng-template #header>Choose a tutor</ng-template>
                <ng-template #footer><button type="button">Assign</button></ng-template>
            </tumaet-ui-dialog>
        </tumaet-ui-dialog>
    `,
})
class NestedDialogHost {
    readonly childOpen = signal(false);
}

function dialog(): HTMLElement | null {
    return document.querySelector('[role="dialog"]:not([hidden])');
}

function title(): string | undefined {
    return document.getElementById(dialog()!.getAttribute('aria-labelledby')!)?.textContent?.trim();
}

describe('TumAetUiDialogComponent', () => {
    function setup() {
        const fixture = TestBed.createComponent(HostComponent);
        const host = fixture.componentInstance;
        const render = async () => {
            fixture.detectChanges();
            await fixture.whenStable();
        };
        return { fixture, host, render };
    }

    it('opens a named modal, projects the body and footer, and reports external closure once', async () => {
        const { host, render } = setup();
        host.shown.mockImplementation(() => expect(dialog()?.querySelector('input')).toBeTruthy());
        await render();
        expect(dialog()).toBeNull();
        host.open.set(true);
        await render();
        expect(host.shown).toHaveBeenCalledOnce();
        expect(dialog()?.getAttribute('aria-modal')).toBe('true');
        expect(title()).toBe('Edit course');
        expect(dialog()?.getAttribute('aria-describedby')).toBe('course-description');
        expect(dialog()?.textContent).toContain('Choose a course name.');
        dialog()!.querySelector<HTMLButtonElement>('button:not([aria-label])')!.click();
        await render();
        expect(host.open()).toBe(false);
        expect(dialog()).toBeNull();
        expect(host.hidden).toHaveBeenCalledOnce();
    });

    it('keeps the original field and entered content across layout changes, then writes dismissal back to the opener', async () => {
        const { host, render } = setup();
        host.open.set(true);
        await render();
        const field = dialog()!.querySelector('input')!;
        field.value = 'Software Engineering';
        host.padding.set('none');
        await render();
        expect(dialog()?.querySelector('input')?.value).toBe('Software Engineering');
        expect(dialog()?.querySelector('input')).toBe(field);
        dialog()!.querySelector<HTMLButtonElement>('button[aria-label="Close"]')!.click();
        await render();
        expect(host.open()).toBe(false);
        expect(host.hidden).toHaveBeenCalledOnce();
    });

    it('honors changes to Escape policy independently of the close button', async () => {
        const { host, render } = setup();
        host.open.set(true);
        host.closable.set(false);
        host.closeOnEscape.set(false);
        await render();
        expect(dialog()?.querySelector('button[aria-label="Close"]')).toBeNull();
        const escape = () => dialog()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
        escape();
        await render();
        expect(host.open()).toBe(true);
        host.closeOnEscape.set(true);
        await render();
        escape();
        await render();
        expect(host.open()).toBe(false);
        expect(host.hidden).toHaveBeenCalledOnce();
    });

    it('allows outside presses independently of Escape only when requested', async () => {
        const { host, render } = setup();
        host.open.set(true);
        host.closeOnEscape.set(false);
        await render();
        const pressOutside = () => {
            const backdrop = document.querySelector('[role="presentation"]')!;
            for (const type of ['pointerdown', 'pointerup']) {
                backdrop.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerType: 'mouse' }));
            }
        };
        pressOutside();
        await render();
        expect(host.open()).toBe(true);
        host.dismissableMask.set(true);
        await render();
        pressOutside();
        await render();
        expect(host.open()).toBe(false);
    });

    it('names an initially open dialog from its projected header and supports close() and reopening', async () => {
        const { host, render, fixture } = setup();
        host.customTitle.set(true);
        host.header.set(undefined);
        host.open.set(true);
        await render();
        expect(title()).toBe('New course');
        host.dialog().close();
        await render();
        expect(host.open()).toBe(false);
        host.open.set(true);
        await render();
        expect(title()).toBe('New course');
        expect(host.shown).toHaveBeenCalledTimes(2);
        fixture.destroy();
        expect(dialog()).toBeNull();
        expect(host.hidden).toHaveBeenCalledOnce();
    });

    it('keeps projected titles and actions with their own dialog', async () => {
        const fixture = TestBed.createComponent(NestedDialogHost);
        await fixture.whenStable();
        expect(title()).toBe('Edit course');
        expect(dialog()?.textContent).not.toContain('Assign');
        fixture.componentInstance.childOpen.set(true);
        await fixture.whenStable();
        const child = document.querySelector('[role="dialog"][data-nested]')!;
        expect(document.getElementById(child.getAttribute('aria-labelledby')!)?.textContent).toBe('Choose a tutor');
        expect(child.textContent).toContain('Assign');
    });

    it('uses the supplied accessible name when the header is hidden', async () => {
        const { host, render } = setup();
        host.showHeader.set(false);
        host.label.set('Course settings');
        host.open.set(true);
        await render();
        expect(title()).toBe('Course settings');
        expect(dialog()?.textContent).not.toContain('Edit course');
    });

    it('rejects a dialog without an accessible name', () => {
        const { host, fixture } = setup();
        host.open.set(true);
        host.header.set(' ');
        expect(() => fixture.detectChanges()).toThrow(/requires a visible header, a header template, or ariaLabel/);
    });
});
