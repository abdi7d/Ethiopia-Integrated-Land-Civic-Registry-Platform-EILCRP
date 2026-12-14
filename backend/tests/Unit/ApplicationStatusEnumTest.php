<?php

use App\Enums\ApplicationStatus;
use App\Exceptions\InvalidStatusTransitionException;

test('ApplicationStatus isTerminal returns true for terminal states', function () {
    expect(ApplicationStatus::Approved->isTerminal())->toBeTrue();
    expect(ApplicationStatus::Rejected->isTerminal())->toBeTrue();
    expect(ApplicationStatus::Cancelled->isTerminal())->toBeTrue();
    expect(ApplicationStatus::Closed->isTerminal())->toBeTrue();
});

test('ApplicationStatus isTerminal returns false for non-terminal states', function () {
    expect(ApplicationStatus::Draft->isTerminal())->toBeFalse();
    expect(ApplicationStatus::Submitted->isTerminal())->toBeFalse();
    expect(ApplicationStatus::InProgress->isTerminal())->toBeFalse();
    expect(ApplicationStatus::AwaitingCitizen->isTerminal())->toBeFalse();
    expect(ApplicationStatus::UnderReview->isTerminal())->toBeFalse();
});

test('ApplicationStatus isCitizenActionable returns true only for awaiting_citizen', function () {
    expect(ApplicationStatus::AwaitingCitizen->isCitizenActionable())->toBeTrue();
    expect(ApplicationStatus::Submitted->isCitizenActionable())->toBeFalse();
    expect(ApplicationStatus::InProgress->isCitizenActionable())->toBeFalse();
    expect(ApplicationStatus::Approved->isCitizenActionable())->toBeFalse();
});

test('ApplicationStatus allowedTransitions returns correct transitions for submitted', function () {
    $transitions = ApplicationStatus::Submitted->allowedTransitions();
    expect($transitions)->toContain(ApplicationStatus::InProgress);
    expect($transitions)->toContain(ApplicationStatus::Cancelled);
    expect($transitions)->not->toContain(ApplicationStatus::Approved);
    expect($transitions)->not->toContain(ApplicationStatus::Closed);
});

test('ApplicationStatus allowedTransitions returns empty array for terminal states', function () {
    expect(ApplicationStatus::Cancelled->allowedTransitions())->toBeEmpty();
    expect(ApplicationStatus::Closed->allowedTransitions())->toBeEmpty();
});

test('ApplicationStatus canTransitionTo returns true for valid transitions', function () {
    expect(ApplicationStatus::Submitted->canTransitionTo(ApplicationStatus::InProgress))->toBeTrue();
    expect(ApplicationStatus::InProgress->canTransitionTo(ApplicationStatus::Approved))->toBeTrue();
    expect(ApplicationStatus::Approved->canTransitionTo(ApplicationStatus::Closed))->toBeTrue();
});

test('ApplicationStatus canTransitionTo returns false for invalid transitions', function () {
    expect(ApplicationStatus::Submitted->canTransitionTo(ApplicationStatus::Approved))->toBeFalse();
    expect(ApplicationStatus::Cancelled->canTransitionTo(ApplicationStatus::InProgress))->toBeFalse();
    expect(ApplicationStatus::Closed->canTransitionTo(ApplicationStatus::Submitted))->toBeFalse();
});

test('InvalidStatusTransitionException message contains from and to status values', function () {
    $exception = new InvalidStatusTransitionException(
        ApplicationStatus::Submitted,
        ApplicationStatus::Approved
    );

    expect($exception->getMessage())
        ->toContain('submitted')
        ->toContain('approved');
});
