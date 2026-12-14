<?php

use App\Enums\ApplicationStepStatus;

// ─── Terminal states return empty arrays ──────────────────────────────────────

it('completed is terminal and returns no allowed transitions', function () {
    expect(ApplicationStepStatus::Completed->allowedTransitions())->toBeEmpty();
    expect(ApplicationStepStatus::Completed->isTerminal())->toBeTrue();
});

it('rejected is terminal and returns no allowed transitions', function () {
    expect(ApplicationStepStatus::Rejected->allowedTransitions())->toBeEmpty();
    expect(ApplicationStepStatus::Rejected->isTerminal())->toBeTrue();
});

it('skipped is terminal and returns no allowed transitions', function () {
    expect(ApplicationStepStatus::Skipped->allowedTransitions())->toBeEmpty();
    expect(ApplicationStepStatus::Skipped->isTerminal())->toBeTrue();
});

// ─── Non-terminal states return correct transitions ───────────────────────────

it('pending can transition to in_progress, awaiting_citizen, completed, skipped', function () {
    $transitions = ApplicationStepStatus::Pending->allowedTransitions();
    $values = array_map(fn ($s) => $s->value, $transitions);

    expect($values)->toContain('in_progress');
    expect($values)->toContain('awaiting_citizen');
    expect($values)->toContain('completed');
    expect($values)->toContain('skipped');
    expect($values)->not->toContain('rejected');
});

it('in_progress can transition to awaiting_citizen, completed, rejected, skipped', function () {
    $transitions = ApplicationStepStatus::InProgress->allowedTransitions();
    $values = array_map(fn ($s) => $s->value, $transitions);

    expect($values)->toContain('awaiting_citizen');
    expect($values)->toContain('completed');
    expect($values)->toContain('rejected');
    expect($values)->toContain('skipped');
    expect($values)->not->toContain('pending');
});

it('awaiting_citizen can transition to in_progress and completed only', function () {
    $transitions = ApplicationStepStatus::AwaitingCitizen->allowedTransitions();
    $values = array_map(fn ($s) => $s->value, $transitions);

    expect($values)->toContain('in_progress');
    expect($values)->toContain('completed');
    expect($values)->not->toContain('rejected');
    expect($values)->not->toContain('skipped');
    expect($values)->not->toContain('pending');
    expect($values)->toHaveCount(2);
});

// ─── canTransitionTo() helper ─────────────────────────────────────────────────

it('canTransitionTo returns true for allowed transitions', function () {
    expect(ApplicationStepStatus::Pending->canTransitionTo(ApplicationStepStatus::InProgress))->toBeTrue();
    expect(ApplicationStepStatus::InProgress->canTransitionTo(ApplicationStepStatus::Completed))->toBeTrue();
    expect(ApplicationStepStatus::AwaitingCitizen->canTransitionTo(ApplicationStepStatus::InProgress))->toBeTrue();
});

it('canTransitionTo returns false for disallowed transitions', function () {
    expect(ApplicationStepStatus::Completed->canTransitionTo(ApplicationStepStatus::Pending))->toBeFalse();
    expect(ApplicationStepStatus::Rejected->canTransitionTo(ApplicationStepStatus::InProgress))->toBeFalse();
    expect(ApplicationStepStatus::Skipped->canTransitionTo(ApplicationStepStatus::Completed))->toBeFalse();
    expect(ApplicationStepStatus::Pending->canTransitionTo(ApplicationStepStatus::Rejected))->toBeFalse();
});
