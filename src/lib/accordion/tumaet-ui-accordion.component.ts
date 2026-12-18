import { ChangeDetectionStrategy, Component, booleanAttribute, effect, input, untracked } from '@angular/core';
import { AccordionGroup } from '@angular/aria/accordion';

/**
 * Group related collapsible sections in a vertical stack. For a single section, choose `tumaet-ui-panel`.
 *
 * Each `tumaet-ui-accordion-panel` has a header that shows or hides its content. Opening a panel closes the
 * others unless `multiExpandable` is true.
 *
 * ```html
 * <tumaet-ui-accordion>
 *     <tumaet-ui-accordion-panel header="Which languages are supported?">Java, Python, C, and more.</tumaet-ui-accordion-panel>
 *     <tumaet-ui-accordion-panel header="Is it free to use?" [(expanded)]="pricingOpen">Yes.</tumaet-ui-accordion-panel>
 * </tumaet-ui-accordion>
 * ```
 *
 * Angular Aria handles arrow keys, Home and End between headers. Enable `wrap` to move from the last header to the first
 * with the arrow keys. Set `disabled` to disable every panel. All three inputs take boolean bindings.
 */
@Component({
    selector: 'tumaet-ui-accordion',
    template: '<ng-content />',
    hostDirectives: [{ directive: AccordionGroup, inputs: ['disabled', 'wrap'] }],
    host: {
        // Lets the Angular Aria test harnesses (`@angular/aria/accordion/testing`) find the group.
        ngAccordionGroup: '',
        class: 'tumaet-ui-accordion tumaet:flex tumaet:flex-col tumaet:gap-2',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiAccordionComponent {
    /** Whether several panels may be open at once. By default opening a panel closes the others. */
    readonly multiExpandable = input(false, { transform: booleanAttribute });

    private readonly panels = new Set<TumAetUiAccordionPanel>();

    constructor() {
        // Leaving the mode with several open panels must not keep them: the first open panel stays, the rest close.
        effect(() => {
            if (!this.multiExpandable()) {
                untracked(() => {
                    const firstOpen = [...this.panels].find((panel) => panel.expanded());
                    if (firstOpen) {
                        this.panelOpened(firstOpen);
                    }
                });
            }
        });
    }

    /** @internal Adds a panel of this accordion and returns the function that removes it again. */
    register(panel: TumAetUiAccordionPanel): () => void {
        this.panels.add(panel);
        return () => this.panels.delete(panel);
    }

    /**
     * @internal Closes every other panel once `opened` was expanded, unless several may be open.
     *
     * The aria group allows several open panels and reads that setting once while it is constructed, so it cannot be
     * given another default. The accordion therefore leaves aria in its permissive mode and closes the other panels
     * itself.
     */
    panelOpened(opened: TumAetUiAccordionPanel): void {
        if (this.multiExpandable()) {
            return;
        }
        for (const panel of this.panels) {
            if (panel !== opened) {
                panel.expanded.set(false);
            }
        }
    }
}

/** @internal What the accordion needs from one of its panels. */
export interface TumAetUiAccordionPanel {
    readonly expanded: { (): boolean; set(value: boolean): void };
}
