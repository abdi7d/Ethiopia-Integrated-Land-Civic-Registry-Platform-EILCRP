<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config([
            'system_scope.root_id' => null,
            'system_scope.root_ids' => null,
            'system_scope.root_public_ids' => null,
            'system_scope.is_applying' => false,
        ]);
    }

    protected function tearDown(): void
    {
        config([
            'system_scope.root_id' => null,
            'system_scope.root_ids' => null,
            'system_scope.root_public_ids' => null,
            'system_scope.is_applying' => false,
        ]);

        parent::tearDown();
    }
}
