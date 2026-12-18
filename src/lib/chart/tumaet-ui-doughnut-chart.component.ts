import { preserveFocusOnMove } from '../internal/preserve-focus-on-move';
import { TumAetUiChartMarkDirective, TumAetUiChartNavigationDirective } from './tumaet-ui-chart-navigation.directive';
import { TumAetUiChartCanvasDirective } from './tumaet-ui-chart-canvas.directive';
import { createChartVisibility, observeChartSize } from './tumaet-ui-chart-state';
import { ChangeDetectionStrategy, Component, ElementRef, booleanAttribute, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { TumAetUiChartDatumContext, TumAetUiChartSelectEvent, TumAetUiChartSeries, TumAetUiDoughnutChartConfig } from './tumaet-ui-chart.types';
import { arcPath, sliceAngles } from './tumaet-ui-chart.arcs';
import { ChartLegendItem, datumAccessibleName, legendPositionOf, placeTooltip } from './tumaet-ui-chart.frame';
import { TumAetUiChartLegendComponent } from './tumaet-ui-chart-legend.component';
import { TumAetUiChartTooltipComponent } from './tumaet-ui-chart-tooltip.component';
import { TumAetUiChartDataTableComponent } from './tumaet-ui-chart-data-table.component';

const DEFAULT_ARC_WIDTH = 0.25;
const DEFAULT_PADDING = 20;

interface SliceView {
    key: string;
    path: string;
    color: string;
    context: TumAetUiChartDatumContext;
}

/**
 * Show how one series divides a whole. Only the first series supplies slices, one per positive value. Set
 * `config.arcWidth` to 1 for a pie chart.
 *
 * Give the chart or its parent a height. The inline SVG fills the parent, and the ring fits the shorter side.
 *
 * Label every value. The optional legend names the slices, and a visually hidden table provides one row per label
 * for assistive technology. Enable `interactive` for keyboard selection. Left and Right move between visible slices.
 */
@Component({
    selector: 'tumaet-ui-doughnut-chart',
    templateUrl: './tumaet-ui-doughnut-chart.component.html',
    styleUrls: ['./tumaet-ui-chart.layout.css', './tumaet-ui-doughnut-chart.component.css'],
    imports: [
        TumAetUiChartCanvasDirective,
        TumAetUiChartMarkDirective,
        TumAetUiChartNavigationDirective,
        TumAetUiChartLegendComponent,
        TumAetUiChartTooltipComponent,
        TumAetUiChartDataTableComponent,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { class: 'tumaet-ui-doughnut-chart' },
})
export class TumAetUiDoughnutChartComponent {
    private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly canvas = viewChild.required<ElementRef<SVGSVGElement>>('canvas');

    /** Slice labels, index-aligned with the `data` of the first series. */
    readonly labels = input.required<readonly string[]>();
    /** Only the first series is drawn: its `data` sizes the slices and its `colors` colors them. Missing and negative values draw no slice. */
    readonly series = input.required<readonly TumAetUiChartSeries[]>();
    /** Ring width, padding, legend and tooltip, all optional. By default the ring is a quarter of the radius wide and the legend is hidden. */
    readonly config = input<TumAetUiDoughnutChartConfig>({});
    /** Accessible name of the chart and caption of its hidden data table. Without it or `ariaLabelledBy`, the SVG is hidden from assistive technology. */
    readonly ariaLabel = input<string>();

    /** Names the chart from a visible heading instead of a literal label. */
    readonly ariaLabelledBy = input<string>();

    /** Adds one Tab stop for the ring. Home and End reach the first and last visible slices. */
    readonly interactive = input(false, { transform: booleanAttribute });

    /**
     * Emits the clicked slice: `index` points into `labels`, `seriesIndex` is always 0, and the payload adds the labels, the value and
     * the `meta` entry. In interactive mode Enter and Space also select the focused slice.
     */
    readonly dataSelect = output<TumAetUiChartSelectEvent>();

    private readonly size = observeChartSize(this.canvas);
    protected readonly hovered = signal<{ index: number; x: number; y: number; hostWidth: number; hostHeight: number } | undefined>(undefined);
    private readonly visibility = createChartVisibility(this.labels);
    protected readonly onLegendToggle = this.visibility.toggle;

    private readonly primarySeries = computed<TumAetUiChartSeries | undefined>(() => this.series()[0]);

    protected readonly slices = computed<SliceView[]>(() => {
        const { width, height } = this.size();
        const series = this.primarySeries();
        if (!series || width <= 0 || height <= 0) {
            return [];
        }
        const padding = this.config().padding ?? DEFAULT_PADDING;
        const outerRadius = Math.max(Math.min(width, height) / 2 - padding, 0);
        const arcWidth = this.config().arcWidth ?? DEFAULT_ARC_WIDTH;
        const innerRadius = outerRadius * (1 - Math.min(Math.max(arcWidth, 0), 1));
        const centerX = width / 2;
        const centerY = height / 2;

        // A hidden slice contributes nothing, so the remaining slices grow to fill the ring. A negative
        // value cannot be expressed as a share of a circle either, so it too is drawn as no arc at all;
        // the tooltip and the data table still report what the caller passed rather than hiding it.
        const values = series.data.map((value, index) => (this.visibility.isHidden(index) ? 0 : (value ?? 0)));
        return sliceAngles(values).map((slice, index) => ({
            key: this.visibility.key(index),
            path: arcPath(centerX, centerY, innerRadius, outerRadius, slice.startAngle, slice.endAngle),
            color: series.colors?.[index % series.colors.length] ?? series.color ?? 'var(--tumaet-ui-primary-color)',
            context: {
                seriesIndex: 0,
                index,
                label: this.labels()[index] ?? '',
                seriesLabel: series.label,
                value: values[index],
                meta: series.meta?.[index],
            },
        }));
    });

    protected readonly hasSliceButtons = computed(() => this.interactive() && this.slices().some((slice) => slice.path));

    constructor() {
        preserveFocusOnMove(() => this.hostElement, this.slices, 'delegate');
    }

    protected accessibleName(context: TumAetUiChartDatumContext): string {
        return datumAccessibleName(context, false);
    }

    protected readonly legendPosition = computed(() => legendPositionOf(this.config().legend));

    /** A doughnut's legend names the slices rather than the series, so it follows the categories. */
    protected readonly legendItems = computed<ChartLegendItem[]>(() =>
        this.slices().map((slice) => ({ key: slice.key, label: slice.context.label, color: slice.color, hidden: this.visibility.isHidden(slice.context.index) })),
    );

    protected readonly tooltip = computed(() => {
        const hovered = this.hovered();
        const config = this.config().tooltip;
        if (!hovered || config === false) {
            return undefined;
        }
        const slice = this.slices()[hovered.index];
        if (!slice) {
            return undefined;
        }
        const context = slice.context;
        const title = config?.title ? config.title([context]) : context.label;
        const raw = config?.label ? config.label(context) : `${context.value}`;
        const after = config?.afterBody?.([context]);
        const lines = [...(Array.isArray(raw) ? raw : [raw]), ...(after ? (Array.isArray(after) ? after : [after]) : [])].filter((line) => line !== '');
        return { title, lines, ...placeTooltip(hovered) };
    });

    protected readonly accessibleRows = computed(() =>
        this.labels().map((label, index) => ({
            label,
            values: [{ seriesLabel: this.primarySeries()?.label, value: this.primarySeries()?.data[index] }],
        })),
    );

    protected onSliceEnter(slice: SliceView, event: MouseEvent): void {
        const host = this.hostElement.nativeElement.getBoundingClientRect();
        this.hovered.set({ index: slice.context.index, x: event.clientX - host.left, y: event.clientY - host.top, hostWidth: host.width, hostHeight: host.height });
    }

    protected onSliceLeave(): void {
        this.hovered.set(undefined);
    }

    protected onSliceSelect(context: TumAetUiChartDatumContext): void {
        this.dataSelect.emit({ ...context });
    }
}
