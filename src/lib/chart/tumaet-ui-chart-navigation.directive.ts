import { Directive, inject, input, output } from '@angular/core';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import { chartNavigation } from './chart-navigation';
import { TumAetUiChartDatumContext } from './tumaet-ui-chart.types';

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
