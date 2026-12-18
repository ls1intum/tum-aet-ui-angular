import { Component, TemplateRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { TumAetUiConfirmDialogComponent } from './tumaet-ui-confirm-dialog.component';
import { TumAetUiConfirmationService } from './tumaet-ui-confirmation.service';

@Component({
    template: `
        <tumaet-ui-confirm-dialog />
        <tumaet-ui-confirm-dialog key="group" />
        <ng-template #icon><span>!</span></ng-template>
        <ng-template #details><code>12 students</code></ng-template>
    `,
    imports: [TumAetUiConfirmDialogComponent],
    providers: [TumAetUiConfirmationService],
})
class HostComponent {
    readonly details = viewChild.required('details', { read: TemplateRef });
    readonly icon = viewChild.required('icon', { read: TemplateRef });
}

const question = {
    header: 'Delete tutorial group?',
    message: 'This action cannot be undone.\nStudents will lose access.',
    acceptLabel: 'Delete',
    rejectLabel: 'Cancel',
};

function dialogs(): HTMLElement[] {
    return Array.from(document.querySelectorAll('[role="alertdialog"]:not([hidden])'));
}

function button(label: string): HTMLButtonElement {
    return Array.from(dialogs()[0].querySelectorAll('button')).find((b) => (b.getAttribute('aria-label') ?? b.textContent.trim()) === label)!;
}

describe('TumAetUiConfirmDialogComponent', () => {
    function setup() {
        const fixture = TestBed.createComponent(HostComponent);
        const service = fixture.debugElement.injector.get(TumAetUiConfirmationService);
        const render = async () => {
            fixture.detectChanges();
            await fixture.whenStable();
        };
        fixture.detectChanges();
        return { service, render, details: fixture.componentInstance.details(), icon: fixture.componentInstance.icon() };
    }

    it('uses the question and message as the accessible name and description, keeping structured details separate', async () => {
        const { service, render, details, icon } = setup();
        expect(dialogs()).toHaveLength(0);
        service.confirm({ ...question, details, icon, accept: vi.fn() });
        await render();
        const [dialog] = dialogs();
        expect(document.getElementById(dialog.getAttribute('aria-labelledby')!)?.textContent).toBe(question.header);
        expect(document.getElementById(dialog.getAttribute('aria-describedby')!)?.textContent).toBe(question.message);
        expect(dialog.querySelector('code')?.textContent).toBe('12 students');
        expect(dialog.querySelector('[aria-hidden="true"] > span')?.textContent).toBe('!');
    });

    it.each(['Delete', 'Cancel', 'Close', 'Escape'])('settles the request exactly once on %s', async (action) => {
        const { service, render } = setup();
        const accept = vi.fn();
        const reject = vi.fn();
        service.confirm({ ...question, accept, reject });
        await render();
        if (action === 'Escape') {
            dialogs()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        } else {
            button(action).click();
        }
        await render();
        expect(accept).toHaveBeenCalledTimes(action === 'Delete' ? 1 : 0);
        expect(reject).toHaveBeenCalledTimes(action === 'Delete' ? 0 : 1);
        expect(dialogs()).toHaveLength(0);
    });

    it('keeps keyed requests independent when replacing or withdrawing a question', async () => {
        const { service, render } = setup();
        const reject = vi.fn();
        service.confirm({ ...question, accept: vi.fn(), reject });
        service.confirm({ ...question, header: 'Remove group?', key: 'group', accept: vi.fn() });
        await render();
        expect(dialogs()).toHaveLength(2);
        service.confirm({ ...question, header: 'Delete course?', accept: vi.fn() });
        service.close('group');
        await render();
        expect(dialogs()).toHaveLength(1);
        expect(dialogs()[0].textContent).toContain('Delete course?');
        expect(reject).not.toHaveBeenCalled();
    });

    it('does not apply an old button press to a question that has not rendered yet', async () => {
        const { service, render } = setup();
        const accept = vi.fn();
        service.confirm({ ...question, accept });
        await render();
        const previous = button('Delete');
        service.confirm({ ...question, header: 'Delete course?', accept });
        previous.click();
        await render();
        expect(accept).not.toHaveBeenCalled();
        expect(dialogs()[0].textContent).toContain('Delete course?');
    });

    it('preserves a follow-up request made by the callback', async () => {
        const { service, render } = setup();
        const accept = vi.fn();
        service.confirm({ ...question, accept: () => service.confirm({ ...question, header: 'Delete course?', accept }) });
        await render();
        button('Delete').click();
        await render();
        expect(dialogs()[0].textContent).toContain('Delete course?');
        button('Delete').click();
        await render();
        expect(accept).toHaveBeenCalledOnce();
        expect(dialogs()).toHaveLength(0);
    });
});
