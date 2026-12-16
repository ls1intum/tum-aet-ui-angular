import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TumAetUiButtonDirective } from '../button';
import { TumAetUiButtonGroupComponent } from './index';

@Component({
    imports: [TumAetUiButtonGroupComponent, TumAetUiButtonDirective],
    template: `
        <tumaet-ui-button-group aria-label="Date navigation">
            <button type="button" tumAetUiButton>Previous</button>
            <button type="button" tumAetUiButton>Next</button>
        </tumaet-ui-button-group>
    `,
})
class HostComponent {}

describe('TumAetUiButtonGroupComponent', () => {
    it('projects buttons in order as direct children of the named group', () => {
        const fixture = TestBed.createComponent(HostComponent);
        fixture.detectChanges();

        const host: HTMLElement = fixture.nativeElement;
        const buttons = host.querySelectorAll('[role="group"][aria-label="Date navigation"] > button');
        expect(Array.from(buttons, (button) => button.textContent)).toEqual(['Previous', 'Next']);
    });
});
