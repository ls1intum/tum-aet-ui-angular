import {
    DestroyRef,
    Directive,
    InjectionToken,
    Injector,
    InputSignal,
    TemplateRef,
    ViewContainerRef,
    booleanAttribute,
    effect,
    inject,
    input,
    output,
    signal,
    untracked,
} from '@angular/core';
import { Menu, MenuTrigger } from '@angular/aria/menu';
import { Directionality } from '@angular/cdk/bidi';
import {
    ConnectedPosition,
    OverlayRef,
    STANDARD_DROPDOWN_BELOW_POSITIONS,
    createFlexibleConnectedPositionStrategy,
    createOverlayRef,
    createRepositionScrollStrategy,
} from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';

/** The trigger that opened a menu, provided to the content it renders so the menu can register with it. */
export const TUM_AET_UI_MENU_TRIGGER = new InjectionToken<TumAetUiMenuTriggerDirective>('TUM_AET_UI_MENU_TRIGGER');

/**
 * Open a {@link TumAetUiMenuComponent} from a trigger, usually a button. Bind the menu's `ng-template` as in
 * `<button [tumAetUiMenuTrigger]="actions">`. The directive renders the template in a CDK overlay only while expanded.
 *
 * Listen to `menuOpened` on the trigger and `triggered` on the chosen entry. A `(click)` handler on the trigger misses
 * keyboard activation because Angular Aria handles Enter and Space on keydown and cancels the resulting `click`.
 *
 * Click the trigger or press Enter, Space or ArrowDown to open the menu. ArrowUp opens it at the last entry.
 * Angular Aria manages `aria-expanded`, `aria-controls` and focus restoration. Escape or moving focus outside
 * closes the menu.
 *
 * By default, `disabled` natively disables the button, preventing focus and clicks. `tumAetUiButton` shows its
 * disabled state. Set `softDisabled` to keep a disabled trigger focusable.
 */
@Directive({
    selector: '[tumAetUiMenuTrigger]',
    host: {
        // Aria announces the popup as `true`; `menu` is the same popup type, spelled out.
        '[attr.aria-haspopup]': '"menu"',
    },
})
export class TumAetUiMenuTriggerDirective extends MenuTrigger<unknown> {
    private readonly injector = inject(Injector);
    private readonly viewContainerRef = inject(ViewContainerRef);
    private readonly directionality = inject(Directionality, { optional: true });

    // The class extends the aria trigger, which reads its inputs lazily through `this`, for example `this.menu()` inside
    // its computed signals and effects. The `menu` and `softDisabled` overrides below only take effect because aria keeps
    // doing that; if an aria update captures them at construction instead, the menu no longer opens.

    /**
     * Keeps a disabled trigger focusable, announced as unavailable, instead of disabling it natively. Off by default,
     * unlike in the Angular Aria trigger, so `disabled` behaves like the `disabled` attribute of a button.
     */
    override readonly softDisabled = input(false, { transform: booleanAttribute });

    /** The `ng-template` holding the `tumaet-ui-menu` to open. */
    readonly menuTemplate = input.required<TemplateRef<unknown>>({ alias: 'tumAetUiMenuTrigger' });
    /** Overlay positions to try, in order; defaults to below the trigger, aligned to its start edge. */
    readonly tumAetUiMenuPosition = input<ConnectedPosition[] | undefined>(undefined);
    /** Emits when the menu has opened, whether by pointer or keyboard. */
    readonly menuOpened = output<void>();
    /** Emits when the menu has closed, whatever closed it, including a chosen entry. */
    readonly menuClosed = output<void>();

    /**
     * The menu rendered from the template while the trigger is expanded.
     *
     * Aria wires a trigger to its menu through the `menu` input, but here the menu only exists once the template has
     * been rendered into the overlay, and a directive cannot bind an input of the class it extends. The rendered menu
     * registers itself instead (see `attachMenu`), and aria reads it from this signal, which it only ever calls.
     */
    private readonly renderedMenu = signal<Menu<unknown> | undefined>(undefined);
    // The menu aria operates on. Narrowing the input so the template type check rejects `[menu]` would break the override
    // of aria's type.
    /**
     * Inherited from the Angular Aria trigger but not supported: the trigger always renders the menu of the template it
     * points at. The template type check accepts `[menu]`, but the binding throws at runtime.
     */
    override readonly menu = this.renderedMenu.asReadonly() as InputSignal<Menu<unknown> | undefined>;

    private overlayRef?: OverlayRef;

    constructor() {
        super();
        // Aria handles Escape on the trigger even while the menu is closed, and cancels it and stops its propagation, so
        // an enclosing dialog or drawer would never see it. Escape only concerns the trigger while its menu is open.
        const handleKeydown = this._pattern.onKeydown.bind(this._pattern);
        this._pattern.onKeydown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape' || this.expanded()) {
                handleKeydown(event);
            }
        };
        effect(() => {
            const expanded = this.expanded();
            untracked(() => (expanded ? this.attachOverlay() : this.detachOverlay()));
        });
        inject(DestroyRef).onDestroy(() => this.overlayRef?.dispose());
    }

    /**
     * Registers the menu rendered from the template, and returns the function that withdraws it again.
     *
     * @internal Called by `tumaet-ui-menu`; not part of the public API.
     */
    attachMenu(menu: Menu<unknown>): () => void {
        this.renderedMenu.set(menu);
        return () => {
            if (this.renderedMenu() === menu) {
                this.renderedMenu.set(undefined);
            }
        };
    }

    /**
     * Closes the menu and moves focus back to the trigger.
     *
     * @internal Called by `tumaet-ui-menu` when Tab leaves it, so focus continues from the trigger instead of from the
     * overlay at the end of the document.
     */
    closeAndFocus(): void {
        this.close();
        this.element.focus();
    }

    private attachOverlay(): void {
        if (this.overlayRef?.hasAttached()) {
            return;
        }
        const positionStrategy = createFlexibleConnectedPositionStrategy(this.injector, this.element)
            .withLockedPosition()
            .withFlexibleDimensions(false)
            .withPositions(this.tumAetUiMenuPosition() ?? STANDARD_DROPDOWN_BELOW_POSITIONS);
        if (this.overlayRef) {
            this.overlayRef.updatePositionStrategy(positionStrategy);
        } else {
            this.overlayRef = createOverlayRef(this.injector, {
                positionStrategy,
                scrollStrategy: createRepositionScrollStrategy(this.injector),
                direction: this.directionality ?? undefined,
            });
        }
        const menuInjector = Injector.create({ parent: this.injector, providers: [{ provide: TUM_AET_UI_MENU_TRIGGER, useValue: this }] });
        this.overlayRef.attach(new TemplatePortal(this.menuTemplate(), this.viewContainerRef, undefined, menuInjector));
        this.menuOpened.emit();
    }

    private detachOverlay(): void {
        if (this.overlayRef?.hasAttached()) {
            this.overlayRef.detach();
            this.menuClosed.emit();
        }
    }
}
