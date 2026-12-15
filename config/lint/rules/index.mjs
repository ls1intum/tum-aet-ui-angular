import enforceCleanupOnDestroy from './enforce-cleanup-on-destroy.mjs';
import enforceSignalApis from './enforce-signal-apis.mjs';
import noAsAnyCast from './no-as-any-cast.mjs';
import noAsUnknownCast from './no-as-unknown-cast.mjs';
import noBindInTemplateBinding from './no-bind-in-template-binding.mjs';
import noBootstrapClasses from './no-bootstrap-classes.mjs';
import noComponentRefSetInput from './no-component-ref-set-input.mjs';
import noNavigationInEffect from './no-navigation-in-effect.mjs';
import noPrimengComponentClasses from './no-primeng-component-classes.mjs';
import noRawTailwindColorPalette from './no-raw-tailwind-color-palette.mjs';
import preferSignalReactivityOverNgOnChanges from './prefer-signal-reactivity-over-ngonchanges.mjs';
import preferSignalTemplateState from './prefer-signal-template-state.mjs';
import requireChartAccessibleName from './require-chart-accessible-name.mjs';

// Rules written for this repository, run by Oxlint (TypeScript) and ESLint (templates). They came from Artemis with the kit.
export default {
    rules: {
        'enforce-cleanup-on-destroy': enforceCleanupOnDestroy,
        'enforce-signal-apis': enforceSignalApis,
        'no-as-any-cast': noAsAnyCast,
        'no-as-unknown-cast': noAsUnknownCast,
        'no-bind-in-template-binding': noBindInTemplateBinding,
        'no-bootstrap-classes': noBootstrapClasses,
        'no-component-ref-set-input': noComponentRefSetInput,
        'no-navigation-in-effect': noNavigationInEffect,
        'no-primeng-component-classes': noPrimengComponentClasses,
        'no-raw-tailwind-color-palette': noRawTailwindColorPalette,
        'prefer-signal-reactivity-over-ngonchanges': preferSignalReactivityOverNgOnChanges,
        'prefer-signal-template-state': preferSignalTemplateState,
        'require-chart-accessible-name': requireChartAccessibleName,
    },
};
