import { Directive, inject, input, output } from '@angular/core';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import { RovingFocusMoveContext, createFocusRecovery, createRovingFocus, definePrimitive, selects } from '@ui-sdk/core';
import { TumAetUiChartDatumContext } from './tumaet-ui-chart.types';

interface MarkProps {
    value: string;
    datum: TumAetUiChartDatumContext;
}

interface NavigationOptions {
    horizontalBars: boolean;
    onActivate: (datum: TumAetUiChartDatumContext) => void;
}

type Move = RovingFocusMoveContext<MarkProps>;

/** Charts render in series order, then category order. Only drawn, selectable marks join the collection. */
function moveMark(event: KeyboardEvent, { from, items, rtl }: Move, horizontalBars: boolean): string | undefined {
    if (event.ctrlKey || event.metaKey || event.shiftKey) {
        return undefined;
    }
    const { seriesIndex, index } = from.props.datum;
    const inSeries = (item: Move['from']) => item.props.datum.seriesIndex === seriesIndex;
    if (event.key === 'Home' || event.key === 'End') {
        return (event.key === 'Home' ? items.find(inSeries) : items.findLast(inSeries))?.key;
    }

    const horizontal = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
    if (!horizontal && event.key !== 'ArrowUp' && event.key !== 'ArrowDown') {
        return undefined;
    }
    const forward = horizontal ? event.key === (rtl ? 'ArrowLeft' : 'ArrowRight') : event.key === 'ArrowDown';
    if (horizontal !== horizontalBars) {
        const adjacent = items[items.indexOf(from) + (forward ? 1 : -1)];
        return adjacent && inSeries(adjacent) ? adjacent.key : from.key;
    }

    // A series may have no categories in common with its neighbour. Always let the reader reach it.
    const next = forward ? items.find((item) => item.props.datum.seriesIndex > seriesIndex) : items.findLast((item) => item.props.datum.seriesIndex < seriesIndex);
    return next ? nearestCategory(items, next.props.datum.seriesIndex, index).key : from.key;
}

function nearestCategory(items: Move['items'], seriesIndex: number, index: number): Move['from'] {
    const distance = (item: Move['from']) => Math.abs(item.props.datum.index - index);
    return items.filter((item) => item.props.datum.seriesIndex === seriesIndex).reduce((best, item) => (distance(item) <= distance(best) ? item : best));
}

const chartNavigation = definePrimitive({
    name: 'chart',
    options: { horizontalBars: 'boolean', onActivate: 'callback' },
    state: (_options: NavigationOptions) => ({ focused: null as string | null }),
    api: (ctx) => {
        const marks = createRovingFocus<{ focused: string | null }, MarkProps>(ctx, {
            slot: 'mark',
            key: 'focused',
            move: (event, move) => moveMark(event, move, ctx.options().horizontalBars),
        });
        const recovery = createFocusRecovery<MarkProps>({
            fallback: ({ props }) => {
                const { seriesIndex, index } = props.datum;
                const items = marks.items();
                const series = items.find((item) => item.props.datum.seriesIndex >= seriesIndex) ?? items.at(-1);
                if (!series) {
                    return ctx.element('root');
                }
                // SDK recovery prevents scrolling. A replacement across a large gap can be outside the viewport.
                const target = nearestCategory(items, series.props.datum.seriesIndex, index).el;
                target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
                return target;
            },
        });
        return { marks, recovery, activate: (datum: TumAetUiChartDatumContext) => ctx.options().onActivate(datum) };
    },
    slots: (slot) => ({
        root: slot({}),
        mark: slot<MarkProps>({
            props: { value: 'string', datum: 'value' },
            role: 'button',
            focus: 'roving',
            selects: selects({ focused: ({ key }) => [key, null] }),
            attrs: (state, part) => ({
                tabindex: part.api.marks.tabIndex(state, part),
                'aria-keyshortcuts': 'ArrowLeft ArrowRight ArrowUp ArrowDown Home End',
            }),
            press: ({ api, props }) => api.activate(props.datum),
            on: {
                keydown: (event, { api, el }) => {
                    if (el) {
                        api.marks.keydown(event, el);
                    }
                },
            },
            bind: (el, part) => {
                const leave = part.api.marks.bind(el, part);
                const release = part.api.recovery.bind(el, part);
                return () => {
                    // Forget removed marks so restoring a hidden series or re-enabling interaction
                    // cannot pull focus back to the old key.
                    if (part.store.get().focused === part.key) {
                        part.store.set({ focused: null });
                    }
                    leave();
                    release();
                };
            },
        }),
    }),
});

/** Keeps the legend and the accessible table independent of the plot's single tab stop. */
@Directive({ selector: 'svg[tumAetUiChartNavigation]' })
export class TumAetUiChartNavigationDirective {
    readonly horizontalBars = input(false);
    readonly activateMark = output<TumAetUiChartDatumContext>();
    readonly handle = usePrimitive(chartNavigation, () => ({
        horizontalBars: this.horizontalBars(),
        onActivate: (datum) => this.activateMark.emit(datum),
    }));

    constructor() {
        usePart(this.handle, 'root');
    }
}

@Directive({ selector: '[tumAetUiChartMark]' })
export class TumAetUiChartMarkDirective {
    readonly tumAetUiChartMark = input.required<{ key: string; context: TumAetUiChartDatumContext }>();

    constructor() {
        usePart(inject(TumAetUiChartNavigationDirective).handle, 'mark', () => ({
            value: this.tumAetUiChartMark().key,
            datum: this.tumAetUiChartMark().context,
        }));
    }
}
