<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Exception;
use Throwable;

abstract class TransactionalService
{
    /**
     * Execute a database operation within a transaction
     */
    protected function executeTransaction(callable $callback, int $attempts = 3)
    {
        return DB::transaction($callback, $attempts);
    }

    /**
     * Execute a transaction with savepoints for nested operations
     */
    protected function executeSavepoint(string $name, callable $callback)
    {
        try {
            DB::beginTransaction();
            DB::statement("SAVEPOINT {$name}");
            
            $result = $callback();
            
            DB::statement("RELEASE SAVEPOINT {$name}");
            
            return $result;
        } catch (Throwable $e) {
            DB::statement("ROLLBACK TO SAVEPOINT {$name}");
            throw $e;
        }
    }

    /**
     * Lock a model for update operations
     */
    protected function lockForUpdate($query)
    {
        return $query->lockForUpdate();
    }

    /**
     * Lock a model shared (read lock)
     */
    protected function lockForShare($query)
    {
        return $query->sharedLock();
    }

    /**
     * Check if a transaction is active
     */
    protected function inTransaction(): bool
    {
        return DB::transactionLevel() > 0;
    }

    /**
     * Get current transaction level
     */
    protected function getTransactionLevel(): int
    {
        return DB::transactionLevel();
    }
}
