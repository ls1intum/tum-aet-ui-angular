import { ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input, model } from '@angular/core';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/angular/collapsible';
import { TUM_AET_UI_TRANSLATOR } from '../i18n/tumaet-ui-translations';

let nextPanelId = 0;

/**
 * Give a single bordered section a header and set `toggleable` to let users collapse it. For several collapsible
 * sections in a stack, choose `TumAetUiAccordionParts`.
 *
 * Supply `header` text or project markup with `tumAetUiPanelHeader`. With a projected header, name the toggle with
 * `toggleAriaLabel`. A `tumAetUiPanelFooter` follows the content outside its padding.
 *
 * The [SDK Collapsible](https://ui-sdk.dev/docs/angular/components/collapsible) keeps the content and footer
 * mounted while hidden. Bind `[(collapsed)]` to remember the inverse of its open state.
 */
@Component({
    selector: 'tumaet-ui-panel',
    templateUrl: './tumaet-ui-panel.component.html',
    styleUrls: ['./tumaet-ui-panel.component.css', './parts.css'],
    imports: [Collapsible, CollapsibleTrigger, CollapsiblePanel],
    host: {
        class: 'tumaet-ui-panel tumaet:border tumaet:border-border tumaet:rounded-md tumaet:bg-content-background tumaet:text-text',
        '[attr.data-collapsed]': 'isCollapsed()',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiPanelComponent {
    private readonly translator = inject(TUM_AET_UI_TRANSLATOR);

    /**
     * Header text. Omit it when projecting a `[tumAetUiPanelHeader]` element instead, and set `toggleAriaLabel`. Otherwise,
     * the button uses the translated "Collapse" or "Expand" label.
     */
    readonly header = input<string>('');

    /** Enables disclosure behavior for the projected content. */
    readonly toggleable = input(false, { transform: booleanAttribute });

    /** Overrides the toggle name. Otherwise the header or package translation is used. */
    readonly toggleAriaLabel = input<string>();

    /** Controlled disclosure state, applied only when `toggleable` is enabled. */
    readonly collapsed = model(false);

    protected readonly headerId = `tumaet-ui-panel-header-${nextPanelId++}`;
    protected readonly isCollapsed = computed(() => this.toggleable() && this.collapsed());
    protected readonly toggleLabelledBy = computed(() => (!this.toggleAriaLabel()?.trim() && this.header().trim() ? this.headerId : null));
    protected readonly toggleLabel = computed(() => {
        const customLabel = this.toggleAriaLabel()?.trim();
        if (customLabel) {
            return customLabel;
        }
        if (this.header().trim()) {
            return null;
        }
        this.translator.translationChanges?.();
        return this.translator.translate(this.collapsed() ? 'tumAetUi.panel.expand' : 'tumAetUi.panel.collapse');
    });
}
