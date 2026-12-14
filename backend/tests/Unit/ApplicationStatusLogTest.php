<?php

use App\Models\ApplicationStatusLog;

/**
 * Pure unit test — no database required.
 * Tests the immutability guard on ApplicationStatusLog::save().
 */
test('ApplicationStatusLog save() throws LogicException when exists is true', function () {
    $log = new ApplicationStatusLog();

    // Simulate a persisted record by setting exists = true
    $log->exists = true;

    expect(fn () => $log->save())
        ->toThrow(\LogicException::class, 'append-only');
});

test('ApplicationStatusLog exists is false by default for new instances', function () {
    $log = new ApplicationStatusLog();
    expect($log->exists)->toBeFalse();
});

test('ApplicationStatusLog has no updated_at timestamp', function () {
    $log = new ApplicationStatusLog();
    expect($log->timestamps)->toBeFalse();
});
