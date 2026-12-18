import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { vi } from 'vitest';
import { TumAetUiAutoCompleteComponent } from './tumaet-ui-autocomplete.component';

interface Person {
    login: string;
    name: string;
    unavailable?: boolean;
}

const ada: Person = { login: 'al', name: 'Ada Lovelace' };
const grace: Person = { login: 'gh', name: 'Grace Hopper' };

@Component({
    imports: [TumAetUiAutoCompleteComponent, ReactiveFormsModule],
    template: `
        <form (keydown.escape)="escapes()">
            <label for="reviewer">Reviewer</label>
            <tumaet-ui-autocomplete
                inputId="reviewer"
                name="reviewer"
                optionLabel="name"
                optionDisabled="unavailable"
                [formControl]="control"
                [itemToValue]="key"
                [suggestions]="people()"
                [multiple]="multiple()"
                [completeOnFocus]="completeOnFocus()"
                [minLength]="minLength()"
                [footerMessage]="footer()"
                (searchRequested)="search($event.query)"
                (optionSelected)="selected($event.value)"
                (optionRemoved)="removed($event.value)"
            />
        </form>
    `,
})
class Host {
    control = new FormControl<Person | string | Person[] | undefined>(undefined);
    readonly people = signal<Person[]>([ada, grace]);
    readonly multiple = signal(false);
    readonly completeOnFocus = signal(true);
    readonly minLength = signal(1);
    readonly footer = signal<string | undefined>(undefined);
    readonly key = (person: Person) => person.login;
    readonly escapes = vi.fn();
    readonly search = vi.fn();
    readonly selected = vi.fn<(person: Person) => void>();
    readonly removed = vi.fn<(person: Person) => void>();
}

describe('Autocomplete', () => {
    let fixture: ComponentFixture<Host>;
    let host: Host;
    let field: HTMLInputElement;
    let form: HTMLFormElement;

    beforeEach(() => {
        fixture = TestBed.createComponent(Host);
        host = fixture.componentInstance;
    });

    afterEach(() => {
        fixture.destroy();
        vi.useRealTimers();
    });

    async function render(): Promise<void> {
        fixture.detectChanges();
        await fixture.whenStable();
        form = fixture.nativeElement.querySelector('form');
        field = form.querySelector<HTMLInputElement>('[role="combobox"]')!;
        expect(form.querySelector('label')!.control).toBe(field);
    }

    async function settle(): Promise<void> {
        fixture.detectChanges();
        await fixture.whenStable();
        await vi.waitFor(() => expect(field.getAttribute('aria-expanded')).toBe('false'));
        await vi.waitFor(() => expect(document.querySelector('[role="listbox"]')).toBeNull());
    }

    function type(value: string, isComposing = false): void {
        field.value = value;
        field.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing }));
        fixture.detectChanges();
    }

    function key(key: string, target: Element = field): void {
        target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
        fixture.detectChanges();
    }

    function options(): HTMLElement[] {
        return Array.from(document.querySelectorAll('[role="option"]'));
    }

    function chips(): string[] {
        return Array.from(document.querySelectorAll('[role="group"]'), (chip) => chip.getAttribute('aria-label')!);
    }

    it('rejects duplicate custom keys in the suggestions before registering rows', async () => {
        host.people.set([ada, { ...grace, login: ada.login }]);
        await render();
        field.focus();
        expect(() => fixture.detectChanges()).toThrow(/Autocomplete suggestions must have unique keys/);
        expect(host.selected).not.toHaveBeenCalled();
    });

    it('rejects duplicate custom keys in the form before a chip can remove another value', () => {
        host.multiple.set(true);
        host.control.setValue([ada, { ...grace, login: ada.login }]);
        expect(() => fixture.detectChanges()).toThrow(/Autocomplete chips must have unique keys/);
    });

    it.each([false, true])('cancels the pending search on Escape, then accepts the next edit (multiple=%s)', async (multiple) => {
        host.multiple.set(multiple);
        await render();
        field.focus();
        await fixture.whenStable();
        expect(field.getAttribute('aria-expanded')).toBe('true');
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        type('a');
        key('Escape');
        await vi.advanceTimersByTimeAsync(400);
        fixture.detectChanges();
        expect(host.search.mock.calls).toEqual([['']]);
        expect(host.escapes).not.toHaveBeenCalled();
        expect(field.getAttribute('aria-expanded')).toBe('false');
        expect(document.querySelector('[role="listbox"]')).toBeNull();
        expect(document.activeElement).toBe(field);
        expect(field.value).toBe('a');

        key('Escape');
        expect(host.escapes).toHaveBeenCalledOnce();
        type('ad');
        await vi.advanceTimersByTimeAsync(300);
        fixture.detectChanges();
        expect(host.search.mock.calls).toEqual([[''], ['ad']]);
        expect(field.getAttribute('aria-expanded')).toBe('true');
    });

    it('cancels the first debounce when Escape arrives before the list opens and lets the parent handle it', async () => {
        host.completeOnFocus.set(false);
        await render();
        field.focus();
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        type('a');
        key('Escape');
        vi.advanceTimersByTime(400);
        fixture.detectChanges();
        expect(host.escapes).toHaveBeenCalledOnce();
        expect(host.search).not.toHaveBeenCalled();
        expect(field.value).toBe('a');
        expect(field.getAttribute('aria-expanded')).toBe('false');
    });

    it.each(['select', 'disable', 'reset', 'blur', 'destroy'])('discards a scheduled search on %s', async (action) => {
        await render();
        field.focus();
        await fixture.whenStable();
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        type('a');
        switch (action) {
            case 'select':
                options()[0].click();
                break;
            case 'disable':
                host.control.disable();
                break;
            case 'reset':
                host.control.reset();
                break;
            case 'blur':
                field.blur();
                break;
            case 'destroy':
                fixture.destroy();
                break;
        }
        if (action !== 'destroy') {
            fixture.detectChanges();
        }
        await vi.advanceTimersByTimeAsync(400);
        expect(host.search.mock.calls).toEqual([['']]);
    });

    it('does not reopen with an empty query when a form subscriber resets the edit synchronously', async () => {
        host.completeOnFocus.set(false);
        await render();
        field.focus();
        host.control.valueChanges.subscribe(() => host.control.reset(null, { emitEvent: false }));
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        type('a');
        vi.advanceTimersByTime(400);
        fixture.detectChanges();
        expect(host.search).not.toHaveBeenCalled();
        expect(field.value).toBe('');
        expect(field.getAttribute('aria-expanded')).toBe('false');
    });

    it('coalesces edits, respects the minimum length and accepts server matches outside the label', async () => {
        host.completeOnFocus.set(false);
        host.minLength.set(2);
        await render();
        field.focus();
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        type('g');
        vi.advanceTimersByTime(400);
        expect(host.search).not.toHaveBeenCalled();
        expect(field.getAttribute('aria-expanded')).toBe('false');
        type('gr');
        vi.advanceTimersByTime(200);
        type('gh');
        vi.advanceTimersByTime(299);
        expect(host.search).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        host.people.set([grace]);
        fixture.detectChanges();
        expect(host.search.mock.calls).toEqual([['gh']]);
        expect(options().map((option) => option.textContent?.trim())).toEqual([grace.name]);
        type('');
        expect(host.control.value).toBeUndefined();
        expect(field.getAttribute('aria-expanded')).toBe('false');
    });

    it('waits for a composition to finish before searching or writing to the form', async () => {
        host.completeOnFocus.set(false);
        await render();
        field.focus();
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        type('学', true);
        vi.advanceTimersByTime(400);
        expect(host.search).not.toHaveBeenCalled();
        expect(host.control.pristine).toBe(true);
        field.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
        vi.advanceTimersByTime(300);
        expect(host.control.value).toBe('学');
        expect(host.search.mock.calls).toEqual([['学']]);
    });

    it.each([{ isComposing: true }, { keyCode: 229 }])('leaves Escape to the input method during composition (%j)', async (composition) => {
        await render();
        field.focus();
        await fixture.whenStable();
        field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, ...composition }));
        await render();
        expect(field.getAttribute('aria-expanded')).toBe('true');
        expect(document.activeElement).toBe(field);
    });

    it('keeps free text on blur and reports touched without selecting an item', async () => {
        await render();
        field.focus();
        type('Guest reviewer');
        expect(host.control.value).toBe('Guest reviewer');
        expect(host.control.touched).toBe(false);
        field.blur();
        await settle();
        expect(host.control.touched).toBe(true);
        expect(field.value).toBe('Guest reviewer');
        expect(new FormData(form).get('reviewer')).toBe('Guest reviewer');
        expect(host.selected).not.toHaveBeenCalled();
    });

    it('skips unavailable options and writes the chosen object once, even while a search is pending', async () => {
        host.people.set([{ ...ada, unavailable: true }, grace]);
        await render();
        field.focus();
        await fixture.whenStable();
        type('a');
        const changes = vi.fn();
        host.control.valueChanges.subscribe(changes);
        expect(options()[0].getAttribute('aria-disabled')).toBe('true');
        options()[0].click();
        expect(changes).not.toHaveBeenCalled();
        key('ArrowDown');
        expect(field.getAttribute('aria-activedescendant')).toBe(options()[1].id);
        key('Enter');
        await settle();
        expect(host.selected).toHaveBeenCalledExactlyOnceWith(grace);
        expect(changes).toHaveBeenCalledExactlyOnceWith(grace);
        expect(host.control.value).toBe(grace);
        expect(field.value).toBe(grace.name);
        expect(new FormData(form).get('reviewer')).toBe(grace.name);
        expect(document.activeElement).toBe(field);
        expect(field.hasAttribute('aria-activedescendant')).toBe(false);
        host.people.set([]);
        await render();
        expect(field.value).toBe(grace.name);
    });

    it('reconciles an active option across empty and replacement results and leaves messages outside the list', async () => {
        await render();
        field.focus();
        await fixture.whenStable();
        key('ArrowDown');
        key('ArrowDown');
        expect(field.getAttribute('aria-activedescendant')).toBe(options()[1].id);
        host.people.set([]);
        await render();
        expect(field.hasAttribute('aria-activedescendant')).toBe(false);
        expect(document.querySelector('[role="status"]')?.textContent?.trim()).toBe('No results found');
        host.people.set([ada]);
        host.footer.set('Showing the first match');
        await render();
        expect(document.querySelector('[role="listbox"] [role="status"]')).toBeNull();
        expect(document.body.textContent).toContain('Showing the first match');
        key('ArrowDown');
        expect(field.getAttribute('aria-activedescendant')).toBe(options()[0].id);
        expect(field.getAttribute('aria-controls')).toBe(options()[0].closest('[role="listbox"]')!.id);
        key('Enter');
        expect(host.control.value).toBe(ada);
    });

    it('preserves keyboard focus on a chip when a form refresh replaces its object', async () => {
        host.multiple.set(true);
        host.completeOnFocus.set(false);
        host.control.setValue([ada, grace]);
        await render();
        field.focus();
        key('ArrowLeft');
        const chip = form.querySelector<HTMLElement>('[role="group"][aria-label="Grace Hopper"]')!;
        expect(document.activeElement).toBe(chip);
        const renamed = { ...grace, name: 'Rear Admiral Hopper' };
        host.control.setValue([{ ...ada }, renamed]);
        await render();
        expect(document.activeElement).toBe(chip);
        expect(chip.getAttribute('aria-label')).toBe(renamed.name);
        expect(host.control.untouched).toBe(true);
        key('Delete', chip);
        await render();
        expect(host.removed.mock.calls[0][0]).toBe(renamed);
        expect(host.control.value).toEqual([ada]);
    });

    it('keeps focus on a reordered chip and recovers to its neighbour after an external removal', async () => {
        host.multiple.set(true);
        host.control.setValue([ada, grace]);
        await render();
        field.focus();
        key('ArrowLeft');
        const [first, last] = form.querySelectorAll<HTMLElement>('[role="group"]');
        expect(document.activeElement).toBe(last);

        host.control.setValue([{ ...grace }, { ...ada }]);
        await settle();
        expect(chips()).toEqual([grace.name, ada.name]);
        expect(document.activeElement).toBe(last);

        host.control.setValue([ada]);
        await settle();
        expect(document.activeElement).toBe(first);
        expect(host.removed).not.toHaveBeenCalled();
        expect(host.control.untouched).toBe(true);
        expect(host.search).toHaveBeenCalledOnce();
    });

    it('returns to the input on a form reset without requesting suggestions until the next focus', async () => {
        host.multiple.set(true);
        host.control.setValue([ada]);
        await render();
        field.focus();
        key('ArrowLeft');
        expect(document.activeElement).toBe(form.querySelector('[role="group"]'));
        host.control.reset();
        await settle();
        expect(document.activeElement).toBe(field);
        expect(host.search).toHaveBeenCalledOnce();
        expect(host.control.untouched).toBe(true);
        field.blur();
        field.focus();
        expect(host.search).toHaveBeenCalledTimes(2);
    });

    it('leaves focus outside when another control takes it during an external removal', async () => {
        host.multiple.set(true);
        host.control.setValue([ada, grace]);
        await render();
        field.focus();
        key('ArrowLeft');
        const outside = document.createElement('button');
        form.append(outside);
        host.control.setValue([ada]);
        fixture.detectChanges();
        outside.focus();
        await settle();
        expect(document.activeElement).toBe(outside);
    });

    it('respects a chip blur before the form update renders', async () => {
        host.multiple.set(true);
        host.control.setValue([ada]);
        await render();
        field.focus();
        key('ArrowLeft');
        host.control.reset();
        form.querySelector<HTMLElement>('[role="group"]')!.blur();
        await settle();
        expect(host.control.touched).toBe(true);
        expect(document.activeElement).not.toBe(field);
    });

    it('commits chip removal on leaving the control with updateOn blur', async () => {
        host.multiple.set(true);
        host.completeOnFocus.set(false);
        host.control = new FormControl<Person | string | Person[] | undefined>([ada, grace], { updateOn: 'blur' });
        await render();
        const changes = vi.fn();
        host.control.valueChanges.subscribe(changes);
        field.focus();
        key('ArrowLeft');
        const last = form.querySelector<HTMLElement>('[role="group"][aria-label="Grace Hopper"]')!;
        expect(document.activeElement).toBe(last);
        key('Delete', last);
        const remaining = form.querySelector<HTMLElement>('[role="group"][aria-label="Ada Lovelace"]')!;
        expect(document.activeElement).toBe(remaining);
        expect(chips()).toEqual([ada.name]);
        expect(changes).not.toHaveBeenCalled();
        expect(host.control.touched).toBe(false);
        remaining.blur();
        await fixture.whenStable();
        expect(document.activeElement).not.toBe(remaining);
        expect(changes).toHaveBeenCalledExactlyOnceWith([ada]);
        expect(host.control.touched).toBe(true);
    });

    it('submits chip keys after switching from a single field and only text when switched back', async () => {
        host.control.setValue(ada);
        await render();
        expect(new FormData(form).getAll('reviewer')).toEqual([ada.name]);
        host.multiple.set(true);
        await render();
        host.control.setValue([ada, grace]);
        await render();
        expect(chips()).toEqual([ada.name, grace.name]);
        expect(new FormData(form).getAll('reviewer')).toEqual([ada.login, grace.login]);
        host.multiple.set(false);
        await render();
        host.control.setValue(grace);
        await render();
        expect(new FormData(form).getAll('reviewer')).toEqual([grace.name]);
    });

    it('submits one key per chip and removes by button or Backspace without committing the search text', async () => {
        host.multiple.set(true);
        host.control.setValue([ada]);
        await render();
        expect(chips()).toEqual([ada.name]);
        field.focus();
        await fixture.whenStable();
        type('gh');
        expect(host.control.value).toEqual([ada]);
        options()[1].click();
        await settle();
        expect(host.selected).toHaveBeenCalledExactlyOnceWith(grace);
        expect(host.control.value).toEqual([ada, grace]);
        expect(new FormData(form).getAll('reviewer')).toEqual(['al', 'gh']);
        expect(field.value).toBe('');
        form.querySelector<HTMLButtonElement>('button[aria-label="Remove Ada Lovelace"]')!.click();
        await render();
        expect(host.removed).toHaveBeenCalledExactlyOnceWith(ada);
        expect(host.control.value).toEqual([grace]);
        expect(chips()).toEqual([grace.name]);
        key('Backspace');
        expect(host.removed.mock.calls).toEqual([[ada], [grace]]);
        expect(host.control.value).toEqual([]);
        expect(chips()).toEqual([]);
    });

    it('skips a picked key and an unavailable result after a server refresh, preserving the original chip', async () => {
        host.multiple.set(true);
        host.control.setValue([ada]);
        await render();
        field.focus();
        await fixture.whenStable();
        const changes = vi.fn();
        host.control.valueChanges.subscribe(changes);
        const refreshed = { ...grace };
        host.people.set([{ ...ada }, { login: 'blocked', name: 'Unavailable', unavailable: true }, refreshed]);
        await render();
        const [picked, blocked, next] = options();
        expect(picked.getAttribute('aria-selected')).toBe('true');
        expect(picked.getAttribute('aria-disabled')).toBe('true');
        expect(blocked.getAttribute('aria-disabled')).toBe('true');
        picked.click();
        blocked.click();
        expect(changes).not.toHaveBeenCalled();
        key('ArrowDown');
        expect(field.getAttribute('aria-activedescendant')).toBe(next.id);
        key('Enter');
        await settle();
        expect(changes).toHaveBeenCalledExactlyOnceWith([ada, refreshed]);
        expect(changes.mock.calls[0][0][0]).toBe(ada);
        expect(changes.mock.calls[0][0][1]).toBe(refreshed);
        expect(host.selected).toHaveBeenCalledExactlyOnceWith(refreshed);
        expect(host.removed).not.toHaveBeenCalled();
        expect(document.activeElement).toBe(field);
    });

    it('prevents duplicate selections across server refreshes without merging equal labels', async () => {
        host.multiple.set(true);
        host.control.setValue([ada]);
        const other = { login: 'another', name: ada.name };
        host.people.set([{ ...ada }, other]);
        await render();
        field.focus();
        await fixture.whenStable();
        options()[0].click();
        expect(host.control.value).toEqual([ada]);
        expect(host.removed).not.toHaveBeenCalled();
        options()[1].click();
        await settle();
        expect(host.control.value).toEqual([ada, other]);
        expect(host.selected).toHaveBeenCalledExactlyOnceWith(other);
    });

    it.each([false, true])('reflects external writes, disabled state and reset without an extra change (multiple=%s)', async (multiple) => {
        host.multiple.set(multiple);
        host.control.setValue(multiple ? [ada] : ada);
        await render();
        expect(multiple ? chips() : field.value).toEqual(multiple ? [ada.name] : ada.name);
        field.focus();
        type('a');
        host.control.disable();
        await settle();
        expect(field.disabled).toBe(true);
        expect(new FormData(form).has('reviewer')).toBe(false);
        expect(form.querySelectorAll('button:disabled')).toHaveLength(multiple ? 1 : 0);
        host.control.enable();
        const changes = vi.fn();
        host.control.valueChanges.subscribe(changes);
        host.control.reset();
        await render();
        expect(changes).toHaveBeenCalledExactlyOnceWith(null);
        expect(field.disabled).toBe(false);
        expect(field.value).toBe('');
        expect(chips()).toEqual([]);
        expect(host.control.pristine).toBe(true);
    });

    it('supports standalone ngModel writes and a programmatic clear', async () => {
        @Component({
            imports: [FormsModule, TumAetUiAutoCompleteComponent],
            template: `<tumaet-ui-autocomplete #search ariaLabel="Topic" [(ngModel)]="topic" /><button (click)="search.clear()">Clear</button>`,
        })
        class ModelHost {
            topic: string | undefined = 'Compilers';
        }
        const modelFixture = TestBed.createComponent(ModelHost);
        await modelFixture.whenStable();
        const input = modelFixture.nativeElement.querySelector('[role="combobox"]') as HTMLInputElement;
        expect(input.value).toBe('Compilers');
        modelFixture.nativeElement.querySelector('button').click();
        await modelFixture.whenStable();
        expect(input.value).toBe('');
        expect(modelFixture.componentInstance.topic).toBeUndefined();
    });
});

@Component({
    imports: [TumAetUiAutoCompleteComponent, ReactiveFormsModule],
    template: `
        <form>
            <tumaet-ui-autocomplete
                name="assessor"
                ariaLabel="Assessor"
                optionLabel="label"
                completeOnFocus
                [formControl]="control"
                [suggestions]="options()"
                [multiple]="multiple"
                (optionSelected)="selected($event.value)"
                (optionRemoved)="removed($event.value)"
            />
        </form>
    `,
})
class DefaultIdentityHost {
    readonly control = new FormControl<unknown>(null);
    readonly options = signal<unknown[]>([]);
    multiple = false;
    readonly selected = vi.fn();
    readonly removed = vi.fn();
}

describe('Autocomplete without an explicit key', () => {
    let fixture: ComponentFixture<DefaultIdentityHost>;
    let host: DefaultIdentityHost;
    let field: HTMLInputElement;
    let form: HTMLFormElement;

    beforeEach(() => {
        fixture = TestBed.createComponent(DefaultIdentityHost);
        host = fixture.componentInstance;
    });

    async function open(options: unknown[]): Promise<void> {
        host.options.set(options);
        fixture.detectChanges();
        form = fixture.nativeElement.querySelector('form');
        field = form.querySelector<HTMLInputElement>('[role="combobox"]')!;
        field.focus();
        await fixture.whenStable();
    }

    function rows(): HTMLElement[] {
        return Array.from(document.querySelectorAll('[role="option"]'));
    }

    function press(key: string): void {
        field.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
        fixture.detectChanges();
    }

    it('rejects duplicate default keys even when labels differ', async () => {
        await expect(
            open([
                { id: 1, label: 'Alice' },
                { id: 1, label: 'Bob' },
            ]),
        ).rejects.toThrow(/must have unique keys/);
        expect(host.selected).not.toHaveBeenCalled();
    });

    it.each(['click', 'keyboard'])('commits the first nested object with duplicate labels by %s', async (action) => {
        const people = ['alice', 'bob'].map((login) => ({ assessor: { login }, label: 'Reviewer' }));
        await open(people);
        field.value = 'rev';
        field.dispatchEvent(new InputEvent('input', { bubbles: true }));
        fixture.detectChanges();
        const [alice, bob] = rows();
        expect(alice.id).not.toBe(bob.id);
        press('ArrowDown');
        expect(field.getAttribute('aria-activedescendant')).toBe(alice.id);
        press('ArrowDown');
        expect(field.getAttribute('aria-activedescendant')).toBe(bob.id);
        if (action === 'click') {
            alice.click();
        } else {
            press('ArrowUp');
            press('Enter');
        }
        await fixture.whenStable();
        expect(host.control.value).toBe(people[0]);
        expect(host.selected).toHaveBeenCalledOnce();
        expect(host.selected.mock.calls[0][0]).toBe(people[0]);
        expect(new FormData(form).get('assessor')).toBe('Reviewer');
    });

    it('drops the highlight when an unkeyed object is replaced with an equal-looking row', async () => {
        const first = { label: 'Reviewer', assessor: { login: 'alice' } };
        await open([first]);
        press('ArrowDown');
        const active = rows()[0];
        expect(field.getAttribute('aria-activedescendant')).toBe(active.id);
        const replacement = { ...first, assessor: { login: 'bob' } };
        host.options.set([replacement]);
        fixture.detectChanges();
        press('Enter');
        expect(host.selected).not.toHaveBeenCalled();
        await fixture.whenStable();
        expect(field.hasAttribute('aria-activedescendant')).toBe(false);
        expect(rows()[0]).not.toBe(active);
        press('Enter');
        expect(host.selected).not.toHaveBeenCalled();
    });

    it('keeps the active sign of zero after programmatic changes', async () => {
        host.control.setValue(0);
        await open([0, -0]);
        expect(rows().map((row) => row.getAttribute('aria-selected'))).toEqual(['true', 'false']);
        host.control.setValue(-0);
        await fixture.whenStable();
        field.blur();
        field.focus();
        await fixture.whenStable();
        expect(rows().map((row) => row.getAttribute('aria-selected'))).toEqual(['false', 'true']);
    });

    it('keeps typed primitives distinct for selection and removal while submitting their original text', async () => {
        host.multiple = true;
        host.control.setValue([1, false]);
        await open([1, '1', false, 'false']);
        expect(rows().map((row) => row.getAttribute('aria-selected'))).toEqual(['true', 'false', 'true', 'false']);
        press('ArrowDown');
        expect(field.getAttribute('aria-activedescendant')).toBe(rows()[1].id);
        press('Enter');
        await fixture.whenStable();
        expect(host.control.value).toEqual([1, false, '1']);
        expect(new FormData(form).getAll('assessor')).toEqual(['1', 'false', '1']);
        form.querySelector<HTMLButtonElement>('button')!.click();
        await fixture.whenStable();
        expect(host.removed).toHaveBeenCalledExactlyOnceWith(1);
        expect(host.control.value).toEqual([false, '1']);
    });

    it('retains the active key across a reorder, commits the fresh object and preserves the original chip', async () => {
        host.multiple = true;
        const picked = { id: 1, label: 'Same' };
        const other = { id: '1', label: 'Same' };
        host.control.setValue([picked]);
        await open([{ ...picked }, other]);
        press('ArrowDown');
        const active = rows()[1];
        expect(field.getAttribute('aria-activedescendant')).toBe(active.id);
        const refreshed = { ...other };
        host.options.set([refreshed, { ...picked }]);
        await fixture.whenStable();
        expect(rows()[0]).toBe(active);
        expect(rows()[1].getAttribute('aria-disabled')).toBe('true');
        expect(field.getAttribute('aria-activedescendant')).toBe(active.id);
        press('Enter');
        await fixture.whenStable();
        expect(host.selected.mock.calls[0][0]).toBe(refreshed);
        expect((host.control.value as unknown[])[0]).toBe(picked);
        expect(new FormData(form).getAll('assessor')).toEqual(['1', '1']);
    });
});
