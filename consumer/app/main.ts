import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { bootstrapApplication } from '@angular/platform-browser';
// Most components come from their entry points, the way a consuming application imports them. The tabs come from the package root,
// which exports the same symbols: both paths of the published package have to work.
import { TumAetUiAutoCompleteComponent } from '@tumaet/ui-angular/autocomplete';
import { TumAetUiButtonComponent, TumAetUiButtonDirective } from '@tumaet/ui-angular/button';
import { TumAetUiCheckboxComponent } from '@tumaet/ui-angular/checkbox';
import { TumAetUiDialogComponent } from '@tumaet/ui-angular/dialog';
import { TumAetUiMenuParts } from '@tumaet/ui-angular/menu';
import { TumAetUiTooltipParts } from '@tumaet/ui-angular/tooltip';
import { TumAetUiMultiSelectComponent } from '@tumaet/ui-angular/multi-select';
import { TumAetUiSelectComponent } from '@tumaet/ui-angular/select';
// eslint-disable-next-line no-restricted-imports -- the consumer test checks the package root, which an application may use, as well
import { TumAetUiTabsParts } from '@tumaet/ui-angular';

@Component({
    selector: 'consumer-app',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        TumAetUiMenuParts,
        TumAetUiTabsParts,
        TumAetUiTooltipParts,
        ReactiveFormsModule,
        TumAetUiAutoCompleteComponent,
        TumAetUiButtonComponent,
        TumAetUiButtonDirective,
        TumAetUiCheckboxComponent,
        TumAetUiDialogComponent,
        TumAetUiMultiSelectComponent,
        TumAetUiSelectComponent,
    ],
    template: `
        <h1>Package consumer</h1>
        <label><tumaet-ui-checkbox [formControl]="accepted" /> Accept terms</label>
        <tumaet-ui-button [disabled]="!accepted.value" (clicked)="visible.set(true)">Open dialog</tumaet-ui-button>
        <tumaet-ui-select [options]="['Student', 'Instructor']" [filter]="true" ariaLabel="Role" placeholder="Choose a role" />
        <label><input type="checkbox" [formControl]="closeOnEscape" /> Close dialog on Escape</label>
        <tumaet-ui-dialog header="Published package" [(visible)]="visible" [closeOnEscape]="closeOnEscape.value">
            <p>Rendered from the npm tarball.</p>
            <label>Title <input /></label>
            <ng-container uiTooltip>
                <button type="button" uiTooltipTrigger>Title help</button>
                <div *uiTooltipContent="{ sideOffset: 10 }">Use the name shown in the course catalog.</div>
            </ng-container>
            <tumaet-ui-select ariaLabel="Format" [options]="['PDF', 'Video']" [formControl]="format" />
            <tumaet-ui-select ariaLabel="Lecture" [options]="['Week 1', 'Week 2']" [formControl]="lecture" filter filterAriaLabel="Filter lectures" />
            <tumaet-ui-multi-select ariaLabel="Groups" [options]="['A', 'B']" [formControl]="groups" />
            @defer (when visible()) {
                <label for="reviewer">Reviewer</label>
                <tumaet-ui-autocomplete inputId="reviewer" optionLabel="label" [suggestions]="reviewers" [formControl]="reviewer" [debounceMs]="0" [minLength]="0" />
                <output aria-label="Assigned login">{{ assignedLogin() }}</output>
            }
        </tumaet-ui-dialog>
        <ng-container uiMenu (action)="chosen.set($event.value)">
            <button type="button" tumAetUiButton uiMenuTrigger>Course actions</button>
            <div *uiMenuContent>
                <div uiMenuItem value="students">Add students</div>
                <div uiMenuItem value="tutors">Add tutors</div>
            </div>
        </ng-container>
        <output>Chosen: {{ chosen() }}</output>
        <section uiTabs defaultValue="overview" activation="automatic">
            <div uiTabsList aria-label="Sections">
                <button uiTabsTab value="overview">Overview</button>
                <button uiTabsTab value="settings">Settings</button>
            </div>
            <div uiTabsPanel value="overview">Overview panel</div>
            <div uiTabsPanel value="settings">Settings panel</div>
        </section>
    `,
    styles: `
        :host {
            display: grid;
            justify-items: start;
            gap: 1rem;
            padding: 1.5rem;
        }
        h1,
        label {
            font-family: var(--tumaet-ui-font-family);
        }
        h1 {
            margin: 0;
            font-size: 1.5rem;
        }
        label {
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }
    `,
})
class ConsumerApp {
    readonly accepted = new FormControl(false, { nonNullable: true });
    readonly visible = signal(false);
    readonly closeOnEscape = new FormControl(true, { nonNullable: true });
    readonly format = new FormControl('PDF');
    readonly lecture = new FormControl('Week 1');
    readonly groups = new FormControl(['A']);
    readonly chosen = signal('nothing');
    // Search results can wrap a person without a top-level id.
    readonly reviewers = [
        { person: { login: 'alice' }, label: 'Alice Turner' },
        { person: { login: 'bob' }, label: 'Bob Turner' },
    ];
    readonly reviewer = new FormControl<(typeof this.reviewers)[number] | string | null | undefined>(null);

    assignedLogin(): string {
        const value = this.reviewer.value;
        return value && typeof value === 'object' ? value.person.login : '';
    }
}

void bootstrapApplication(ConsumerApp);
