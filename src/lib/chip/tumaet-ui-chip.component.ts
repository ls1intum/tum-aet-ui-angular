import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, output } from '@angular/core';
import { isComposing, matchesShortcut } from '@ui-sdk/core';
import { TumAetUiIconComponent, closeIcon } from '../internal/icon';
import { TumAetUiTranslatePipe } from '../i18n/tumaet-ui-translate.pipe';

export type TumAetUiChipSize = 'small';

/**
 * Show a tag, active filter or selected value in a compact label with an optional remove button. For a status such as
 * “Overdue”, choose `tumaet-ui-tag`.
 *
 * Supply `label` or project the text. Long text ends in an ellipsis when space runs out. For a removable chip, handle
 * `removed` by removing the item from your data.
 */
@Component({
    selector: 'tumaet-ui-chip',
    templateUrl: './tumaet-ui-chip.component.html',
    styleUrl: './tumaet-ui-chip.component.css',
    imports: [TumAetUiIconComponent, TumAetUiTranslatePipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiChipComponent {
    /** Text of the chip. Without it, the projected content is shown instead. */
    readonly label = input<string>();

    readonly removable = input(false, { transform: booleanAttribute });

    readonly size = input<TumAetUiChipSize>();

    /** Accessible name of the remove button. Defaults to the package's translated "Remove", so name the item when several chips are shown. */
    readonly removeAriaLabel = input<string>();

    /**
     * Emits the native event when the remove button is clicked or receives an unmodified Backspace or Delete
     * outside text composition. The consumer removes the chip from its data.
     */
    readonly removed = output<Event>();

    protected readonly closeIcon = closeIcon;
    protected readonly removeKeys = 'Backspace Delete';

    protected readonly chipClasses = computed(() => {
        const small = this.size() === 'small';
        const type = small ? 'tumaet:gap-1 tumaet:text-sm' : 'tumaet:gap-2 tumaet:text-base';
        const padding = small
            ? this.removable()
                ? 'tumaet:py-1 tumaet:ps-2 tumaet:pe-1'
                : 'tumaet:px-2 tumaet:py-1'
            : this.removable()
              ? 'tumaet:py-2 tumaet:ps-3 tumaet:pe-2'
              : 'tumaet:px-3 tumaet:py-2';
        // min-w-0 and max-w-full let the chip shrink to its host, which a flex or width-limited parent constrains, so a
        // long label truncates instead of overflowing.
        const base = 'tumaet:inline-flex tumaet:min-w-0 tumaet:max-w-full tumaet:items-center tumaet:rounded-2xl tumaet:bg-hover-background tumaet:text-text';
        return `${base} ${type} ${padding}`;
    });

    protected remove(event: Event): void {
        this.removed.emit(event);
    }
    protected onRemoveKeydown(event: KeyboardEvent): void {
        if (!event.defaultPrevented && !isComposing(event) && matchesShortcut(event, this.removeKeys)) {
            event.preventDefault();
            this.remove(event);
        }
    }
}
