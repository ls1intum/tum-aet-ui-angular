import { DestroyRef, ElementRef, Signal, afterNextRender, computed, inject, linkedSignal, signal } from '@angular/core';
import { TumAetUiChartSeries } from './tumaet-ui-chart.types';
import { TumAetUiChartDataTableRow } from './tumaet-ui-chart-data-table.component';

/** Measures a chart only once its SVG exists, and owns the observer for the component's lifetime. */
export function observeChartSize(canvas: Signal<ElementRef<SVGSVGElement>>): Signal<{ width: number; height: number }> {
    const destroyRef = inject(DestroyRef);
    const size = signal({ width: 0, height: 0 });
    let observer: ResizeObserver | undefined;
    afterNextRender(() => {
        const element = canvas().nativeElement;
        const rect = element.getBoundingClientRect();
        size.set({ width: rect.width, height: rect.height });
        if (typeof ResizeObserver === 'undefined') {
            return;
        }
        observer = new ResizeObserver((entries) => {
            const box = entries[0]?.contentRect;
            if (box) {
                size.set({ width: box.width, height: box.height });
            }
        });
        observer.observe(element);
    });
    destroyRef.onDestroy(() => observer?.disconnect());
    return size.asReadonly();
}

/**
 * Keep a mark's element when an earlier category or series is removed. Count repeated and empty
 * labels before filtering hidden series and gaps, so toggling visibility cannot renumber them.
 */
function labelKeys(labels: readonly string[]): string[] {
    const seen = new Map<string, number>();
    return labels.map((label) => {
        const occurrence = seen.get(label) ?? 0;
        seen.set(label, occurrence + 1);
        return `${occurrence}-${label}`;
    });
}

/** Tie visibility to the same identity as the SVG elements. Forget choices when their labels disappear. */
export function createChartVisibility(labels: Signal<readonly string[]>) {
    const keys = computed(() => labelKeys(labels()));
    const key = (index: number) => keys()[index] ?? `missing-${index}`;
    const hidden = linkedSignal<string[], ReadonlySet<string>>({
        source: keys,
        computation: (next, previous) => new Set(next.filter((id) => previous?.value.has(id))),
    });
    return {
        key,
        isHidden: (index: number) => hidden().has(key(index)),
        toggle(id: string): void {
            hidden.update((current) => {
                const next = new Set(current);
                if (!next.delete(id)) next.add(id);
                return next;
            });
        },
    };
}

export function createSeriesState(labels: Signal<readonly string[]>, series: Signal<readonly TumAetUiChartSeries[]>) {
    const categories = computed(() => labelKeys(labels()));
    const visibility = createChartVisibility(computed(() => series().map((entry) => entry.label ?? '')));
    return {
        ...visibility,
        mark: (seriesIndex: number, index: number) => JSON.stringify([visibility.key(seriesIndex), categories()[index] ?? index]),
        visible: computed(() =>
            series()
                .map((entry, index) => ({ entry, index }))
                .filter(({ index }) => !visibility.isHidden(index)),
        ),
    };
}

/** The accessible table reports all supplied values, including series hidden through the visual legend. */
export function chartDataRows(labels: readonly string[], series: readonly TumAetUiChartSeries[]): TumAetUiChartDataTableRow[] {
    return labels.map((label, index) => ({ label, values: series.map((entry) => ({ seriesLabel: entry.label, value: entry.data[index] })) }));
}
