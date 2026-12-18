import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { TumAetUiEmptyStateComponent } from './tumaet-ui-empty-state.component';
import { TumAetUiEmptyStateActionsDirective, TumAetUiEmptyStateDocumentationDirective } from './tumaet-ui-empty-state-slot.directive';

describe('TumAetUiEmptyStateComponent', () => {
    let fixture: ComponentFixture<TumAetUiEmptyStateComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TumAetUiEmptyStateComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(TumAetUiEmptyStateComponent);
        fixture.componentRef.setInput('title', 'No exercises yet');
        fixture.componentRef.setInput('description', 'Exercises will be listed here.');
        fixture.detectChanges();
    });

    it('renders the title and description', () => {
        expect(fixture.nativeElement.querySelector('h2')?.textContent.trim()).toBe('No exercises yet');
        expect(fixture.nativeElement.querySelector('p')?.textContent.trim()).toBe('Exercises will be listed here.');
    });

    it('leaves the icon slot empty when no icon is supplied', () => {
        expect(fixture.nativeElement.querySelector('.tumaet-ui-empty-state-icon:empty')).not.toBeNull();
    });

    it('omits the description when it is empty', () => {
        fixture.componentRef.setInput('description', undefined);
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('p')).toBeNull();
    });

    it('supports a description without a title', () => {
        fixture.componentRef.setInput('title', undefined);
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('h2')).toBeNull();
        expect(fixture.nativeElement.querySelector('p')?.textContent.trim()).toBe('Exercises will be listed here.');
    });

    it('uses the outlined variant by default and supports the other icon variants', () => {
        expect(fixture.nativeElement.getAttribute('data-variant')).toBe('outlined');

        fixture.componentRef.setInput('variant', 'solid');
        fixture.detectChanges();
        expect(fixture.nativeElement.getAttribute('data-variant')).toBe('solid');

        fixture.componentRef.setInput('variant', 'plain');
        fixture.detectChanges();
        expect(fixture.nativeElement.getAttribute('data-variant')).toBe('plain');
    });

    it('allows actions and documentation to be omitted', () => {
        expect(fixture.nativeElement.querySelector('button')).toBeNull();
        expect(fixture.nativeElement.querySelector('a')).toBeNull();
        expect(fixture.nativeElement.querySelector('.tumaet-ui-empty-state-actions')).toBeNull();
        expect(fixture.nativeElement.querySelector('.tumaet-ui-empty-state-documentation')).toBeNull();
    });
});

@Component({
    template: `
        <tumaet-ui-empty-state title="No content" description="Nothing has been added yet.">
            <svg tumAetUiIcon viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /></svg>
            <ng-template tumAetUiEmptyStateActions><button type="button">Add content</button></ng-template>
            <ng-template tumAetUiEmptyStateActions><button type="button">Import content</button></ng-template>
            <ng-template tumAetUiEmptyStateDocumentation><a href="/documentation">Documentation</a></ng-template>
        </tumaet-ui-empty-state>
    `,
    imports: [TumAetUiEmptyStateActionsDirective, TumAetUiEmptyStateComponent, TumAetUiEmptyStateDocumentationDirective],
})
class EmptyStateHostComponent {}

describe('TumAetUiEmptyStateComponent (content projection)', () => {
    let fixture: ComponentFixture<EmptyStateHostComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [EmptyStateHostComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(EmptyStateHostComponent);
        fixture.detectChanges();
    });

    it('renders the supplied icon as decorative content', () => {
        const iconContainer = fixture.debugElement.query(By.css('[aria-hidden="true"]'));
        expect(iconContainer).not.toBeNull();
        expect(iconContainer.query(By.css('svg'))).not.toBeNull();
    });

    it('projects actions and documentation links', () => {
        expect([...fixture.nativeElement.querySelectorAll('button')].map((button) => button.textContent.trim())).toEqual(['Add content', 'Import content']);
        expect(fixture.nativeElement.querySelector('a')?.textContent.trim()).toBe('Documentation');
    });
});

@Component({
    template: `
        @if (showView) {
            <tumaet-ui-empty-state title="No content">
                <ng-template tumAetUiEmptyStateActions>
                    @if (showActions) {
                        <button type="button">Add content</button>
                        <button type="button">Import content</button>
                    }
                </ng-template>
                <ng-template tumAetUiEmptyStateDocumentation>
                    @if (showDocumentation) {
                        <a href="/documentation">Documentation</a>
                    }
                </ng-template>
            </tumaet-ui-empty-state>
        }
    `,
    imports: [TumAetUiEmptyStateActionsDirective, TumAetUiEmptyStateComponent, TumAetUiEmptyStateDocumentationDirective],
    preserveWhitespaces: true,
})
class ConditionalEmptyStateHostComponent {
    readonly showView = true;
    readonly showActions = true;
    readonly showDocumentation = true;
}

describe('TumAetUiEmptyStateComponent (conditional content projection)', () => {
    let fixture: ComponentFixture<ConditionalEmptyStateHostComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [ConditionalEmptyStateHostComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(ConditionalEmptyStateHostComponent);
        fixture.detectChanges();
    });

    it('projects content declared inside conditional blocks', () => {
        expect(fixture.nativeElement.querySelector('button')?.textContent.trim()).toBe('Add content');
        expect(fixture.nativeElement.querySelector('a')?.textContent.trim()).toBe('Documentation');
    });
});
