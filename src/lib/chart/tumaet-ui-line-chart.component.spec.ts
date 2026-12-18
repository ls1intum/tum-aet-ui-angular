import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { vi } from 'vitest';
import { TumAetUiLineChartComponent } from './tumaet-ui-line-chart.component';
import { TumAetUiChartSelectEvent, TumAetUiChartSeries, TumAetUiLineChartConfig } from './tumaet-ui-chart.types';

describe('TumAetUiLineChartComponent', () => {
    let fixture: ComponentFixture<TumAetUiLineChartComponent>;

    const labels = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];

    async function render(series: TumAetUiChartSeries[], config: TumAetUiLineChartConfig = {}): Promise<void> {
        fixture.componentRef.setInput('labels', labels);
        fixture.componentRef.setInput('series', series);
        fixture.componentRef.setInput('config', config);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    }

    function paths(): SVGPathElement[] {
        return fixture.debugElement.queryAll(By.css('path.tumaet-ui-line-chart-line')).map((element) => element.nativeElement);
    }

    function texts(selector: string): string[] {
        return fixture.debugElement.queryAll(By.css(selector)).map((element) => (element.nativeElement as SVGTextElement).textContent!.trim());
    }

    function hitArea(): SVGRectElement {
        return fixture.debugElement.query(By.css('rect.tumaet-ui-line-chart-hit-area')).nativeElement;
    }

    beforeEach(async () => {
        await TestBed.configureTestingModule({ imports: [TumAetUiLineChartComponent] }).compileComponents();
        fixture = TestBed.createComponent(TumAetUiLineChartComponent);
        vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
            width: 600,
            height: 300,
            top: 0,
            left: 0,
            right: 600,
            bottom: 300,
            x: 0,
            y: 0,
            toJSON: () => ({}),
        } as DOMRect);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    function buttons(): SVGCircleElement[] {
        return Array.from(fixture.nativeElement.querySelectorAll('svg [role="button"]'));
    }

    function key(key: string, init?: KeyboardEventInit): KeyboardEvent {
        const event = new KeyboardEvent('keydown', { key, cancelable: true, bubbles: true, ...init });
        document.activeElement!.dispatchEvent(event);
        return event;
    }

    it('navigates sparse and disjoint series, skipping gaps, hidden series and reference lines', async () => {
        fixture.componentRef.setInput('interactive', true);
        await render(
            [
                { label: 'First', data: [1, undefined, 3, NaN] },
                { label: 'Benchmark', data: [4, 4, 4, 4], referenceLine: true },
                { label: 'Hidden', data: [1, 2, 3, 4] },
                { label: 'Empty', data: [] },
                { label: 'Last', data: [undefined, 5, Infinity, 7] },
            ],
            { legend: true },
        );
        const legend = fixture.nativeElement.querySelectorAll('button')[1] as HTMLButtonElement;
        legend.click();
        await fixture.whenStable();
        const [first, third, second, fourth] = buttons();
        expect(buttons().map((button) => button.tabIndex)).toEqual([0, -1, -1, -1]);
        expect(first.closest('svg')!.hasAttribute('aria-hidden')).toBe(false);
        expect(fixture.nativeElement.querySelector('table').textContent).toContain('Hidden: 3');
        first.focus();
        for (const modifier of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }, { isComposing: true }, { keyCode: 229 }]) {
            expect(key('ArrowRight', modifier).defaultPrevented).toBe(false);
        }
        expect(document.activeElement).toBe(first);
        expect(key('ArrowRight').defaultPrevented).toBe(true);
        expect(document.activeElement).toBe(third);
        key('ArrowRight');
        expect(document.activeElement).toBe(third);
        key('ArrowDown');
        expect(document.activeElement).toBe(fourth);
        key('Home');
        expect(document.activeElement).toBe(second);
        key('End');
        expect(document.activeElement).toBe(fourth);
        key('ArrowUp');
        expect(document.activeElement).toBe(third);
        expect(buttons().map((button) => button.tabIndex)).toEqual([-1, 0, -1, -1]);
        expect(key('Tab').defaultPrevented).toBe(false);
    });

    it('recovers within a series, then across series, then on the named empty canvas without taking focus back on refill', async () => {
        fixture.componentRef.setInput('ariaLabel', 'Scores');
        fixture.componentRef.setInput('interactive', true);
        await render([{ data: [1, 2, 3] }, { data: [4, 5, 6] }]);
        buttons()[1].focus();
        await render([{ data: [1, undefined, 3] }, { data: [4, 5, 6] }]);
        expect(document.activeElement).toBe(buttons()[1]);
        expect(document.activeElement!.getAttribute('aria-label')).toBe('#1, Week 3: 3');
        await render([{ data: [] }, { data: [4, 5, 6] }]);
        expect(document.activeElement).toBe(buttons()[2]);
        await render([{ data: [] }, { data: [4, 5] }]);
        expect(document.activeElement).toBe(buttons()[1]);
        const canvas = buttons()[1].closest('svg')!;
        await render([]);
        expect(buttons()).toHaveLength(0);
        expect(document.activeElement).toBe(canvas);
        expect(canvas.tabIndex).toBe(-1);
        await render([{ data: [10, 20] }]);
        expect(buttons().map((button) => button.tabIndex)).toEqual([0, -1]);
        expect(buttons()).not.toContain(document.activeElement);
    });

    it('keeps keyboard focus when Angular moves an existing point to the start', async () => {
        fixture.componentRef.setInput('interactive', true);
        await render([{ data: [1, 2, 3, 4] }]);
        const point = buttons()[1];
        point.focus();
        fixture.componentRef.setInput('labels', ['Week 2', 'Week 1', 'Week 3', 'Week 4']);
        fixture.componentRef.setInput('series', [{ data: [2, 1, 3, 4] }]);
        await fixture.whenStable();
        expect(buttons()[0]).toBe(point);
        expect(document.activeElement).toBe(point);
        key('ArrowRight');
        expect(document.activeElement).toBe(buttons()[1]);
    });

    it('keeps focus on a surviving category after a splice and emits the new position', async () => {
        fixture.componentRef.setInput('interactive', true);
        const emit = vi.fn();
        fixture.componentInstance.dataSelect.subscribe(emit);
        await render([
            { label: 'Old', data: [5] },
            { label: 'Kept', data: [1, 2, 3, 4] },
            { label: 'Other', data: [7, 8, 9] },
        ]);
        const point = buttons()[3];
        point.focus();
        fixture.componentRef.setInput('labels', labels.slice(1));
        fixture.componentRef.setInput('series', [
            { label: 'Kept', data: [2, 30, 4] },
            { label: 'Other', data: [8, 9] },
        ]);
        await fixture.whenStable();
        expect(document.activeElement).toBe(point);
        key('Enter');
        expect(emit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ seriesIndex: 0, seriesLabel: 'Kept', index: 1, label: 'Week 3', value: 30 }));
        key('ArrowRight');
        expect(document.activeElement).toBe(buttons()[2]);
    });

    it('skips points clipped by explicit axis limits but keeps them in the data table', async () => {
        fixture.componentRef.setInput('interactive', true);
        await render([{ data: [-20, 0, 100, 120] }], { yAxis: { min: 0, max: 100 } });
        expect(buttons().map((point) => point.getAttribute('aria-label'))).toEqual(['Week 2: 0', 'Week 3: 100']);
        expect(fixture.nativeElement.querySelector('table').textContent).toContain('120');
    });

    it('leaves focus with the legend when it hides the last focused series', async () => {
        fixture.componentRef.setInput('interactive', true);
        await render(
            [
                { label: 'A', data: [1, 2] },
                { label: 'B', data: [3, 4] },
            ],
            { legend: true },
        );
        const legend = fixture.nativeElement.querySelectorAll('button')[1] as HTMLButtonElement;
        buttons()[3].focus();
        legend.focus();
        legend.click();
        await fixture.whenStable();
        expect(document.activeElement).toBe(legend);
        expect(buttons().map((button) => button.tabIndex)).toEqual([0, -1]);
    });

    it('retains the focused point across data refreshes and activates its latest metadata only once per press', async () => {
        fixture.componentRef.setInput('interactive', true);
        const emit = vi.fn();
        fixture.componentInstance.dataSelect.subscribe(emit);
        await render([{ data: [0, 1] }]);
        const point = buttons()[1];
        point.focus();
        const meta = { id: 21 };
        await render([{ data: [4, 5], meta: [null, meta] }]);
        expect(document.activeElement).toBe(point);
        key('Enter', { isComposing: true });
        key('Enter', { repeat: true });
        expect(emit).not.toHaveBeenCalled();
        key('Enter');
        expect(emit).toHaveBeenCalledExactlyOnceWith({ seriesIndex: 0, index: 1, label: 'Week 2', seriesLabel: undefined, value: 5, meta });
        expect(key(' ').defaultPrevented).toBe(true);
        expect(emit).toHaveBeenCalledTimes(1);
        point.dispatchEvent(new KeyboardEvent('keyup', { key: ' ' }));
        expect(emit).toHaveBeenCalledTimes(2);
        point.dispatchEvent(new MouseEvent('click'));
        expect(emit).toHaveBeenCalledTimes(3);
        const at = clientPositionOf(point);
        hitArea().dispatchEvent(new MouseEvent('mousemove', at));
        hitArea().dispatchEvent(new MouseEvent('click', at));
        expect(emit).toHaveBeenCalledTimes(4);
        expect(emit).toHaveBeenLastCalledWith(expect.objectContaining({ index: 1, value: 5, meta }));
        await render([{ data: [4, 5] }], { points: false });
        expect(buttons()).toHaveLength(0);
        point.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
        expect(emit).toHaveBeenCalledTimes(4);
    });

    it('should lead an interactive point with its series so that two series stay distinguishable', async () => {
        fixture.componentRef.setInput('interactive', true);
        await render([
            { label: 'Your score', data: [40, 55, 60, 72] },
            { label: 'Average', data: [40, 52, 58, 61] },
        ]);
        const names = fixture.debugElement
            .queryAll(By.css('circle.tumaet-ui-line-chart-point'))
            .map((element) => (element.nativeElement as SVGCircleElement).getAttribute('aria-label'));
        expect(names).toContain('Your score, Week 1: 40');
        expect(names).toContain('Average, Week 1: 40');
    });

    it('should stay an image when an interactive chart draws no point buttons', async () => {
        fixture.componentRef.setInput('ariaLabel', 'Scores');
        fixture.componentRef.setInput('interactive', true);
        const canvas = (): SVGSVGElement => fixture.debugElement.query(By.css('svg.tumaet-ui-chart-canvas')).nativeElement;

        await render([{ label: 'Your score', data: [40, 55, 60, 72] }]);
        expect(canvas().getAttribute('role')).toBe('group');

        await render([{ label: 'Your score', data: [40, 55, 60, 72] }], { points: false });
        expect(canvas().getAttribute('role')).toBe('img');

        await render([{ label: 'Average', data: [50, 50, 50, 50], referenceLine: true }]);
        expect(canvas().getAttribute('role')).toBe('img');
    });

    it('should name an interactive point by category alone when there is only one series', async () => {
        fixture.componentRef.setInput('interactive', true);
        await render([{ label: 'Your score', data: [40, 55, 60, 72] }]);
        const names = fixture.debugElement
            .queryAll(By.css('circle.tumaet-ui-line-chart-point'))
            .map((element) => (element.nativeElement as SVGCircleElement).getAttribute('aria-label'));
        expect(names).toContain('Week 1: 40');
    });

    it('should render one path per series', async () => {
        await render([
            { label: 'Your score', data: [40, 55, 60, 72], color: 'var(--graph-blue)' },
            { label: 'Average', data: [50, 52, 58, 61], color: 'var(--graph-yellow)' },
        ]);
        expect(paths()).toHaveLength(2);
        expect(paths()[0].getAttribute('stroke')).toBe('var(--graph-blue)');
    });

    it('should render selectable axis labels as real text nodes', async () => {
        await render([{ data: [40, 55, 60, 72] }]);
        const rendered = texts('text.tumaet-ui-chart-tick');
        for (const label of labels) {
            expect(rendered).toContain(label);
        }
    });

    it('should draw straight segments by default and curves when monotone', async () => {
        await render([{ data: [40, 55, 60, 72] }]);
        expect(paths()[0].getAttribute('d')).toContain('L');
        expect(paths()[0].getAttribute('d')).not.toContain('C');

        await render([{ data: [40, 55, 60, 72] }], { monotone: true });
        expect(paths()[0].getAttribute('d')).toContain('C');
    });

    it('should break the line into separate paths at a gap', async () => {
        await render([{ data: [40, undefined, 60, 72] }]);
        expect(paths()).toHaveLength(2);
    });

    it('should draw across a gap when spanGaps is set', async () => {
        await render([{ data: [40, undefined, 60, 72] }], { spanGaps: true });
        expect(paths()).toHaveLength(1);
    });

    it('should render a point per defined value', async () => {
        await render([{ data: [40, undefined, 60, 72] }]);
        expect(fixture.debugElement.queryAll(By.css('circle.tumaet-ui-line-chart-point'))).toHaveLength(3);
    });

    it('should draw a reference line dashed and keep it out of the legend', async () => {
        await render(
            [
                { label: 'Your score', data: [40, 55, 60, 72], color: 'var(--graph-blue)' },
                { label: 'Average', data: [55, 55, 55, 55], color: 'var(--graph-grey)', referenceLine: true },
            ],
            { legend: { position: 'right' } },
        );
        const dashed = fixture.debugElement.queryAll(By.css('path.tumaet-ui-line-chart-line-dashed'));
        expect(dashed).toHaveLength(1);
        const legend = fixture.debugElement.queryAll(By.css('.tumaet-ui-chart-legend-item')).map((element) => (element.nativeElement as HTMLElement).textContent!.trim());
        expect(legend).toEqual(['Your score']);
    });

    it('should report every series at the hovered category', async () => {
        await render([
            { label: 'Your score', data: [40, 55, 60, 72] },
            { label: 'Average', data: [50, 52, 58, 61] },
        ]);
        // The third of four categories sits around 62% across the plot.
        hitArea().dispatchEvent(new MouseEvent('mousemove', { clientX: 380, clientY: 100 }));
        fixture.detectChanges();
        const tooltip = fixture.debugElement.query(By.css('tumaet-ui-chart-tooltip')).nativeElement as HTMLElement;
        expect(tooltip.textContent).toContain('Week 3');
        expect(tooltip.textContent).toContain('Your score: 60');
        expect(tooltip.textContent).toContain('Average: 58');
    });

    it('should leave a reference line out of the tooltip', async () => {
        await render([
            { label: 'Your score', data: [40, 55, 60, 72] },
            { label: 'Average', data: [55, 55, 55, 55], referenceLine: true },
        ]);
        hitArea().dispatchEvent(new MouseEvent('mousemove', { clientX: 380, clientY: 100 }));
        fixture.detectChanges();
        const tooltip = fixture.debugElement.query(By.css('tumaet-ui-chart-tooltip')).nativeElement as HTMLElement;
        expect(tooltip.textContent).not.toContain('Average');
    });

    it('should append afterBody lines to the tooltip', async () => {
        await render([{ label: 'Your score', data: [40, 55, 60, 72], meta: [{ type: 'quiz' }, {}, {}, {}] }], {
            tooltip: { afterBody: (items) => `Type: ${(items[0].meta as { type?: string }).type ?? '-'}` },
        });
        hitArea().dispatchEvent(new MouseEvent('mousemove', { clientX: 10, clientY: 100 }));
        fixture.detectChanges();
        const tooltip = fixture.debugElement.query(By.css('tumaet-ui-chart-tooltip')).nativeElement as HTMLElement;
        expect(tooltip.textContent).toContain('Type: quiz');
    });

    /** Translates a rendered point back into the client coordinates a real click would carry. */
    function clientPositionOf(point: SVGCircleElement): { clientX: number; clientY: number } {
        const group = fixture.debugElement.query(By.css('svg > g')).nativeElement as SVGGElement;
        const [left, top] = (group.getAttribute('transform') ?? '').match(/-?\d+(\.\d+)?/g)!.map(Number);
        return { clientX: left + Number(point.getAttribute('cx')), clientY: top + Number(point.getAttribute('cy')) };
    }

    it('should emit the point that was clicked', async () => {
        await render([
            { label: 'Your score', data: [40, 55, 60, 72], meta: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }] },
            { label: 'Average', data: [50, 52, 58, 61] },
        ]);
        let emitted: TumAetUiChartSelectEvent | undefined;
        fixture.componentInstance.dataSelect.subscribe((event) => (emitted = event));
        const first = fixture.debugElement.query(By.css('circle.tumaet-ui-line-chart-point')).nativeElement as SVGCircleElement;
        const at = clientPositionOf(first);
        hitArea().dispatchEvent(new MouseEvent('mousemove', at));
        fixture.detectChanges();
        hitArea().dispatchEvent(new MouseEvent('click', at));
        expect(emitted?.index).toBe(0);
        expect(emitted?.label).toBe('Week 1');
        expect(emitted?.value).toBe(40);
        expect(emitted?.meta).toEqual({ id: 1 });
    });

    /**
     * The hit area spans the plot so hovering anywhere reports a category, but a click often
     * navigates, so an empty patch of chart must not select the nearest point from far away.
     */
    it('should not emit for a click far away from any point', async () => {
        await render([{ label: 'Your score', data: [40, 55, 60, 72] }]);
        let emitted: TumAetUiChartSelectEvent | undefined;
        fixture.componentInstance.dataSelect.subscribe((event) => (emitted = event));
        const first = fixture.debugElement.query(By.css('circle.tumaet-ui-line-chart-point')).nativeElement as SVGCircleElement;
        const at = clientPositionOf(first);
        const far = { clientX: at.clientX, clientY: at.clientY + 150 };
        hitArea().dispatchEvent(new MouseEvent('mousemove', far));
        fixture.detectChanges();
        hitArea().dispatchEvent(new MouseEvent('click', far));
        expect(emitted).toBeUndefined();
    });

    it('should honour an explicit value axis range', async () => {
        await render([{ data: [40, 55, 60, 72] }], { yAxis: { min: 0, max: 100, tickFormatter: (value) => `${value}%` } });
        const ticks = texts('text.tumaet-ui-chart-tick');
        expect(ticks).toContain('0%');
        expect(ticks).toContain('100%');
    });

    it('should truncate category labels with the axis formatter', async () => {
        await render([{ data: [40, 55, 60, 72] }], { xAxis: { tickFormatter: (value) => `${value}`.slice(0, 4) } });
        expect(texts('text.tumaet-ui-chart-tick')).toContain('Week');
    });

    it('should expose the values in a table for assistive technology', async () => {
        await render([{ label: 'Your score', data: [40, 55, 60, 72] }]);
        const rows = fixture.debugElement.queryAll(By.css('tumaet-ui-chart-data-table tbody tr'));
        expect(rows).toHaveLength(4);
        expect((rows[3].nativeElement as HTMLElement).textContent).toContain('72');
    });
});
