import { ElementRef, Injector, afterNextRender, effect, inject } from '@angular/core';

/**
 * Angular can briefly detach a tracked node while reordering a collection. The SDK handles removed chart marks,
 * but a moved mark never unregisters. Restore only lost focus and leave scrolling to the user.
 */
export function preserveFocusOnMove(container: () => ElementRef<HTMLElement> | undefined, readContent: () => void, onRemoval: 'container' | 'delegate'): void {
    const injector = inject(Injector);
    effect(() => {
        readContent();
        const root = container()?.nativeElement;
        const active = root?.ownerDocument.activeElement;
        if (!root || !active || active === root || !root.contains(active) || !(active instanceof HTMLElement || active instanceof SVGElement)) {
            return;
        }

        afterNextRender(
            () => {
                const doc = root.ownerDocument;
                if (root.isConnected && doc.activeElement === doc.body) {
                    if (root.contains(active)) {
                        active.focus({ preventScroll: true });
                    } else if (onRemoval === 'container') {
                        root.focus({ preventScroll: true });
                    }
                }
            },
            { injector },
        );
    });
}
