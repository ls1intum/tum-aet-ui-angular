import { ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { Avatar, AvatarFallback, AvatarImage } from '@ui-sdk/angular/avatar';
import { TUM_AET_UI_TRANSLATOR } from '../i18n/tumaet-ui-translations';

/**
 * Identify a person with a round portrait. [SDK Avatar](https://ui-sdk.dev/docs/angular/components/avatar)
 * shows initials from `name` while the portrait loads, when it fails or when no URL is given.
 *
 * Screen readers announce the avatar as an image with the person's name. Set `decorative` when the name appears beside
 * the portrait to avoid announcing it twice.
 */
@Component({
    selector: 'tumaet-ui-avatar',
    hostDirectives: [Avatar],
    imports: [AvatarImage, AvatarFallback],
    templateUrl: './tumaet-ui-avatar.component.html',
    styleUrl: './tumaet-ui-avatar.component.css',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        '[attr.role]': 'decorative() ? null : "img"',
        '[attr.aria-label]': 'decorative() ? null : accessibleName()',
        '[attr.aria-hidden]': 'decorative() ? "true" : null',
        '[attr.data-size]': 'size()',
    },
})
export class TumAetUiAvatarComponent {
    private readonly translator = inject(TUM_AET_UI_TRANSLATOR);

    /**
     * Name of the person: the accessible name of the avatar and the source of its initials, the first letters of the first and last
     * word, or the first two letters of a single word. A blank name shows "?" and reads as the translated "Unknown person".
     */
    readonly name = input.required<string>();
    /** Portrait to show. The initials stand in while it is missing or after it fails to load; a new URL is tried again. */
    readonly imageUrl = input<string>();
    readonly size = input<'small' | 'default' | 'large'>('default');
    /** Hides the avatar from assistive technology, for an avatar beside the visible name of the same person. */
    readonly decorative = input(false, { transform: booleanAttribute });
    protected readonly accessibleName = computed(() => {
        this.translator.translationChanges?.();
        return this.name().trim() || this.translator.translate('tumAetUi.avatar.unknown');
    });
    protected readonly initials = computed(() => {
        const graphemes = (text: string) => Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text), (part) => part.segment);
        const words = this.name()
            .trim()
            .split(/\s+/)
            .map((word) => graphemes(word).filter((part) => /\p{L}/u.test(part)))
            .filter((letters) => letters.length);
        if (!words.length) {
            return '?';
        }
        return (words.length > 1 ? [words[0][0], words[words.length - 1][0]] : words[0].slice(0, 2)).join('').toLocaleUpperCase();
    });
}
