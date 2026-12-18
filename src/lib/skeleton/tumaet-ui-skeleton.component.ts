import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type TumAetUiSkeletonShape = 'rectangle' | 'circle';

/**
 * Reserve space for loading content when you know its shape. A skeleton has no intrinsic size, so set the host's
 * width and height with layout classes or styles. Combine several to outline a row, card or list.
 *
 * ```html
 * <div role="status" aria-busy="true" aria-label="Loading results">
 *     <tumaet-ui-skeleton shape="circle" class="size-10" />
 *     <tumaet-ui-skeleton class="h-4 w-1/2" />
 *     <tumaet-ui-skeleton class="h-3 w-3/4" />
 * </div>
 * ```
 *
 * Skeletons are decorative and hidden from assistive technology. Indicate loading on the container with `aria-busy`
 * or visually hidden status text. The pulse stops when the user prefers reduced motion.
 */
@Component({
    selector: 'tumaet-ui-skeleton',
    template: '',
    styleUrl: './tumaet-ui-skeleton.component.css',
    host: {
        class: 'tumaet-ui-skeleton',
        'aria-hidden': 'true',
        '[class.tumaet-ui-skeleton-circle]': "shape() === 'circle'",
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiSkeletonComponent {
    /** `rectangle` has slightly rounded corners and suits text lines and blocks; `circle` suits avatars and icons. */
    readonly shape = input<TumAetUiSkeletonShape>('rectangle');
}
