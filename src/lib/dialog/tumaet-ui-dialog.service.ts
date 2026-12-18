import { setInputs } from '../internal/set-inputs';
import { ApplicationRef, ComponentRef, EnvironmentInjector, Injector, OnDestroy, Service, Type, createComponent, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { TumAetUiDynamicDialogHostComponent } from './tumaet-ui-dynamic-dialog-host.component';
import { TumAetUiDialogConfig, TumAetUiDialogInputs, TumAetUiDialogOptions, TumAetUiDialogRef } from './tumaet-ui-dialog.types';

/** Opens component content with the same accessible modal shell as `tumaet-ui-dialog`. */
@Service()
export class TumAetUiDialogService implements OnDestroy {
    private readonly applicationRef = inject(ApplicationRef);
    private readonly environmentInjector = inject(EnvironmentInjector);
    private readonly injector = inject(Injector);
    private readonly document = inject(DOCUMENT);
    private readonly openDialogs = new Set<{ dismiss(): void }>();

    open<T, R = unknown, D = Record<string, unknown>>(component: Type<T>, options: TumAetUiDialogOptions<D, T> = {}): TumAetUiDialogRef<R, T> {
        const hasVisibleTitle = options.showHeader !== false && (options.header?.trim() || options.templates?.header);
        if (!hasVisibleTitle && !options.ariaLabel?.trim()) {
            throw new Error('A programmatic dialog requires an accessible name through header, a header template, or ariaLabel');
        }
        let content: ComponentRef<T> | undefined;
        let host: ComponentRef<TumAetUiDynamicDialogHostComponent> | undefined;
        let mounting = true;
        const dispose = () => {
            host?.destroy();
            host?.location.nativeElement.remove();
            content?.destroy();
            dialogInjector.destroy();
        };
        const ref = new TumAetUiDialogRef<R, T>(
            () => {
                this.openDialogs.delete(ref);
                if (!mounting) dispose();
            },
            (values) => {
                if (content) this.applyInputs(content, values);
            },
        );
        const dialogInjector = Injector.create({
            parent: this.injector,
            providers: [
                { provide: TumAetUiDialogRef, useValue: ref },
                { provide: TumAetUiDialogConfig, useValue: new TumAetUiDialogConfig(options) },
            ],
        });
        this.openDialogs.add(ref);
        try {
            content = createComponent(component, { environmentInjector: this.environmentInjector, elementInjector: dialogInjector });
            ref.componentInstance = content.instance;
            if (!this.openDialogs.has(ref)) return ref;
            if (options.inputValues) {
                this.applyInputs(content, options.inputValues);
            }
            host = createComponent(TumAetUiDynamicDialogHostComponent, {
                environmentInjector: this.environmentInjector,
                elementInjector: dialogInjector,
                projectableNodes: [[content.location.nativeElement]],
            });
            this.document.body.appendChild(host.location.nativeElement);
            this.applicationRef.attachView(content.hostView);
            this.applicationRef.attachView(host.hostView);
            content.changeDetectorRef.detectChanges();
            if (this.openDialogs.has(ref)) host.changeDetectorRef.detectChanges();
            return ref;
        } catch (error) {
            ref.dismiss(error);
            throw error;
        } finally {
            // Content can close from its constructor or a first-render hook. Let Angular finish creating the views before destroying them.
            mounting = false;
            if (!this.openDialogs.has(ref)) dispose();
        }
    }

    private applyInputs<T>(ref: ComponentRef<T>, values: TumAetUiDialogInputs<T>): void {
        // The public options map restricts every key to a writable signal input. Preserve that
        // relationship when passing a generic component to the helper's stricter union check.
        setInputs<T, TumAetUiDialogInputs<T>>(ref, values as Parameters<typeof setInputs<T, TumAetUiDialogInputs<T>>>[1]);
    }

    hasOpenDialogs(): boolean {
        return this.openDialogs.size > 0;
    }

    closeAll(): void {
        for (const ref of [...this.openDialogs]) {
            ref.dismiss();
        }
    }

    ngOnDestroy(): void {
        this.closeAll();
    }
}
