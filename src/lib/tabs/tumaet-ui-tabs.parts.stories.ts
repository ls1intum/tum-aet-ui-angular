import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fireEvent, waitFor, within } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { TumAetUiInputDirective } from '../input';
import { TumAetUiTabsParts } from './index';

/**
 * Switch course views while keeping an unfinished edit. Import `TumAetUiTabsParts` for the
 * [SDK Tabs directives](https://ui-sdk.dev/docs/angular/components/tabs) and put the group inside a `data-tumaet` ancestor.
 * Name the list and pair each button with its panel using a unique string key. Map numeric IDs to distinct keys in the application.
 *
 * Place `uiTabsIndicator` inside the list for a moving underline. Without it, the selected tab has a static border.
 * Bind `[(value)]` to a `string | null` signal to control selection, or set `defaultValue` for an initial view.
 * Plain panels retain their DOM while hidden. Add `keepMounted` to keep the SDK’s ARIA links in place from the start.
 * Use `*uiTabsPanel="'exercises'"` to create a view only while selected.
 */
@Component({
    selector: 'tumaet-ui-course-tabs-demo',
    imports: [TumAetUiTabsParts, TumAetUiInputDirective],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-tumaet': '' },
    template: `
        <section uiTabs [(value)]="view" [activation]="activation()" [orientation]="orientation()">
            <div uiTabsList aria-label="Course">
                <button uiTabsTab value="overview">Overview</button>
                <button uiTabsTab value="exercises">Exercises</button>
                <button uiTabsTab value="grading" [disabled]="true">Grading</button>
                <button uiTabsTab value="settings">Settings</button>
                <span uiTabsIndicator></span>
            </div>
            <div uiTabsPanel value="overview" keepMounted>
                <label style="display: grid; gap: 0.5rem; max-inline-size: 22rem;">
                    Course title
                    <input tumAetUiInput value="Algorithms" style="min-inline-size: 0;" />
                </label>
            </div>
            <div *uiTabsPanel="'exercises'">Two exercises are due this week.</div>
            <div uiTabsPanel value="grading" keepMounted>Grading opens after the deadline.</div>
            <div uiTabsPanel value="settings" keepMounted>Enrolment is open to all students.</div>
        </section>
    `,
})
class CourseTabs {
    /** Use manual activation for views that take time to load. */
    readonly activation = input<'automatic' | 'manual'>('automatic');
    /** Vertical lists use the Up and Down arrows. */
    readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
    protected readonly view = signal<string | null>('overview');
}

const meta = preview.meta({
    tags: ['sdk-parts'],
    title: 'Navigation/Tabs',
    component: CourseTabs,
    decorators: [moduleMetadata({ imports: [...TumAetUiTabsParts, TumAetUiInputDirective] })],
    args: { activation: 'automatic', orientation: 'horizontal' },
    argTypes: {
        activation: { control: 'inline-radio', options: ['automatic', 'manual'] },
        orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    },
    parameters: { docs: { source: { code: '' } }, layout: 'padded' },
});

/** Edit the title, switch views and return to Overview. Arrow keys select enabled tabs. Grading can receive focus while disabled. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component, signal } from '@angular/core';
import { TumAetUiInputDirective } from '@tumaet/ui-angular/input';
import { TumAetUiTabsParts } from '@tumaet/ui-angular/tabs';

@Component({
    selector: 'app-example',
    imports: [TumAetUiTabsParts, TumAetUiInputDirective],
    host: { 'data-tumaet': '' },
    template: \`
        <section uiTabs [(value)]="view">
            <div uiTabsList aria-label="Course">
                <button uiTabsTab value="overview">Overview</button>
                <button uiTabsTab value="exercises">Exercises</button>
                <button uiTabsTab value="grading" [disabled]="true">Grading</button>
                <button uiTabsTab value="settings">Settings</button>
                <span uiTabsIndicator></span>
            </div>
            <div uiTabsPanel value="overview" keepMounted>
                <label style="display: grid; gap: 0.5rem; max-inline-size: 22rem;">
                    Course title
                    <input tumAetUiInput value="Algorithms" style="min-inline-size: 0;" />
                </label>
            </div>
            <div *uiTabsPanel="'exercises'">Two exercises are due this week.</div>
            <div uiTabsPanel value="grading" keepMounted>Grading opens after the deadline.</div>
            <div uiTabsPanel value="settings" keepMounted>Enrolment is open to all students.</div>
        </section>
    \`,
})
export class ExampleComponent {
    readonly view = signal<string | null>('overview');
}`,
            },
        },
    },
});

Default.test('wraps focus and prevents activation of disabled tabs', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const overview = canvas.getByRole('tab', { name: 'Overview' });
    const settings = canvas.getByRole('tab', { name: 'Settings' });
    const grading = canvas.getByRole('tab', { name: 'Grading' });
    await userEvent.tab();
    await expect(overview).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect(settings).toHaveFocus();
    await waitFor(() => expect(canvas.getByRole('tabpanel', { name: 'Settings' })).toBeVisible());
    await userEvent.keyboard('{ArrowRight}');
    await expect(overview).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    await expect(grading).toHaveFocus();
    await expect(grading).toHaveAttribute('aria-disabled', 'true');
    await userEvent.keyboard('{Enter}');
    await expect(grading).toHaveAttribute('aria-selected', 'false');
    await expect(settings).toHaveAttribute('aria-selected', 'true');
});

/** For expensive views, set `activation="manual"`. Arrow keys move focus and Enter or Space opens the focused view. */
export const ManualActivation = meta.story({
    args: { activation: 'manual', orientation: 'vertical' },
});

ManualActivation.test('moves focus independently of selection until Enter', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    const exercises = canvas.getByRole('tab', { name: 'Exercises' });
    await expect(exercises).toHaveFocus();
    const overview = canvas.getByRole('tabpanel', { name: 'Overview' });
    await expect(overview).toBeVisible();
    const previousStart = overview.getBoundingClientRect().left;
    await userEvent.keyboard('{Enter}');
    const panel = await canvas.findByRole('tabpanel', { name: 'Exercises' });
    await expect(overview.hidden || overview.inert).toBe(true);
    await expect(panel.getBoundingClientRect().left).toBeCloseTo(previousStart, 0);
    await waitFor(() => expect(overview).toHaveAttribute('hidden'));
    await expect(panel).toBeVisible();
    await userEvent.tab();
    await expect(panel).toHaveFocus();
});

const OVERFLOW_TABS = ['Overview', 'Exercises', 'Lectures', 'Communication', 'Competencies', 'Tutorials', 'Statistics', 'Settings'];

const OVERFLOW_TEMPLATE = `
    <div data-tumaet [style.width]="width" [dir]="direction">
        <div uiTabs>
            <div uiTabsList aria-label="Course">
                @for (tab of tabs; track tab) {
                    <button uiTabsTab [value]="tab">{{ tab }}</button>
                }
                <span uiTabsIndicator data-testid="indicator"></span>
            </div>
            @for (tab of tabs; track tab) {
                <div uiTabsPanel [value]="tab">{{ tab }} content</div>
            }
        </div>
    </div>
`;

async function checkOverflow(list: HTMLElement): Promise<void> {
    const canvas = within(list);
    const right = { key: 'ArrowRight' };
    const left = { key: 'ArrowLeft' };
    const [forward, backward] = getComputedStyle(list).direction === 'rtl' ? [left, right] : [right, left];
    // A tab the keyboard reaches shows as much of itself as the list can hold: all of it, or the whole list when it is wider
    // than the list. The SDK scrolls the tab list itself.
    const expectFullyRevealed = async (tab: HTMLElement) => {
        const tabRect = tab.getBoundingClientRect();
        const listRect = list.getBoundingClientRect();
        if (tabRect.width <= listRect.width) {
            await expect(tabRect.left).toBeGreaterThanOrEqual(listRect.left - 1);
            await expect(tabRect.right).toBeLessThanOrEqual(listRect.right + 1);
        } else {
            await expect(tabRect.left).toBeLessThanOrEqual(listRect.left + 1);
            await expect(tabRect.right).toBeGreaterThanOrEqual(listRect.right - 1);
        }
    };

    const expectIndicatorAt = async (target: HTMLElement) => {
        const marker = canvas.getByTestId('indicator').getBoundingClientRect();
        const button = target.getBoundingClientRect();
        await expect(marker.height).toBeGreaterThan(0);
        await expect(marker.height).toBeLessThan(button.height);
        await expect(marker.left).toBeCloseTo(button.left, 0);
        await expect(marker.right).toBeCloseTo(button.right, 0);
        await expect(marker.bottom).toBeCloseTo(button.bottom, 0);
    };

    let tab = canvas.getByRole('tab', { name: OVERFLOW_TABS[0] });
    await expect(tab).toHaveFocus();
    for (const name of OVERFLOW_TABS.slice(1)) {
        await fireEvent.keyDown(tab, forward);
        tab = canvas.getByRole('tab', { name });
        await waitFor(() => expect(tab).toHaveFocus());
        await waitFor(() => expectFullyRevealed(tab));
    }
    await waitFor(() => expectIndicatorAt(tab));
    for (const name of OVERFLOW_TABS.slice(0, -1).reverse()) {
        await fireEvent.keyDown(tab, backward);
        tab = canvas.getByRole('tab', { name });
        await waitFor(() => expect(tab).toHaveFocus());
        await waitFor(() => expectFullyRevealed(tab));
    }
    await waitFor(() => expectIndicatorAt(tab));
}

// Keep tags and play on the exports so Storybook can index both keyboard checks without executing a helper.
export const OverflowKeyboardReveal = meta.story({
    tags: ['!dev', '!autodocs', '!manifest'],
    parameters: { controls: { disable: true } },
    render: () => ({ props: { tabs: OVERFLOW_TABS, width: '16rem', direction: 'ltr' }, template: OVERFLOW_TEMPLATE }),
    play: async ({ canvas, userEvent }) => {
        await userEvent.tab();
        await checkOverflow(canvas.getByRole('tablist', { name: 'Course' }));
    },
});

/** In a narrow right-to-left strip the Left arrow advances to the next tab. */
export const OverflowKeyboardRevealNarrow = meta.story({
    tags: ['!dev', '!autodocs', '!manifest'],
    parameters: { controls: { disable: true } },
    render: () => ({ props: { tabs: OVERFLOW_TABS, width: '172px', direction: 'rtl' }, template: OVERFLOW_TEMPLATE }),
    play: async ({ canvas, userEvent }) => {
        await userEvent.tab();
        await checkOverflow(canvas.getByRole('tablist', { name: 'Course' }));
    },
});

/** Give the workspace a fixed height and let only the conversation scroll. The mounted chat panel keeps an unsent draft when switching to Notes. */
export const BoundedContent = meta.story({
    parameters: { controls: { disable: true } },
    render: () => ({
        props: { messages: Array.from({ length: 50 }, (_, index) => `Message ${index + 1}`) },
        template: `
            <div data-tumaet data-testid="bounded-tabs" style="height: 20rem; width: min(36rem, 100%);">
                <div uiTabs defaultValue="chat" style="height: 100%">
                    <div uiTabsList aria-label="Workspace">
                        <button uiTabsTab value="chat">
                            <span uiTabsTabIcon>
                                <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M3 4h18v13H9l-6 4z" stroke-linejoin="round" />
                                </svg>
                            </span>
                            Chat
                        </button>
                        <button uiTabsTab value="notes">
                            <span uiTabsTabIcon>
                                <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5" stroke-linejoin="round" />
                                </svg>
                            </span>
                            Notes
                        </button>
                        <span uiTabsIndicator></span>
                    </div>
                    <div uiTabsPanel value="chat" keepMounted>
                        <section aria-label="Chat conversation" style="height: 100%; display: flex; flex-direction: column;">
                            <div role="log" aria-label="Messages" tabindex="0" style="flex: 1; min-height: 0; overflow: auto;">
                                @for (message of messages; track message) { <p>{{ message }}</p> }
                            </div>
                            <label>Message<textarea tumAetUiInput></textarea></label>
                        </section>
                    </div>
                    <div uiTabsPanel value="notes" keepMounted>Workspace notes</div>
                </div>
            </div>
        `,
    }),
});

BoundedContent.test('retains the unsent draft when switching views', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const bounds = canvas.getByTestId('bounded-tabs');
    const chat = canvas.getByRole('region', { name: 'Chat conversation' });
    const messages = canvas.getByRole('log', { name: 'Messages' });
    const composer = canvas.getByRole('textbox', { name: 'Message' });

    await waitFor(async () => {
        await expect(chat.getBoundingClientRect().bottom).toBeLessThanOrEqual(bounds.getBoundingClientRect().bottom + 0.5);
        await expect(chat.getBoundingClientRect().height).toBeGreaterThan(0);
        await expect(chat.getBoundingClientRect().height).toBeLessThan(bounds.getBoundingClientRect().height);
        await expect(composer.getBoundingClientRect().bottom).toBeLessThanOrEqual(bounds.getBoundingClientRect().bottom + 0.5);
        await expect(messages.scrollHeight).toBeGreaterThan(messages.clientHeight);
        await expect(messages.clientHeight).toBeGreaterThan(0);
    });
    await userEvent.type(composer, 'Unsaved draft');
    const composerTop = composer.getBoundingClientRect().top;
    messages.scrollTop = messages.scrollHeight;
    await fireEvent.scroll(messages);
    await expect(composer.getBoundingClientRect().top).toBeCloseTo(composerTop, 1);

    await userEvent.click(canvas.getByRole('tab', { name: 'Notes' }));
    await waitFor(() => expect(chat).not.toBeVisible());
    await userEvent.click(canvas.getByRole('tab', { name: 'Chat' }));
    await waitFor(() => expect(chat).toBeVisible());
    await expect(canvas.getByRole('textbox', { name: 'Message' })).toBe(composer);
    await expect(composer).toHaveValue('Unsaved draft');
});
