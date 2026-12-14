<?php

namespace App\Observers;

use App\Jobs\RebuildJurisdictionPathTree;
use App\Models\AuditLog;
use App\Models\Jurisdiction;

class JurisdictionObserver
{
    /**
     * Compute and store full_path, full_path_code, and level before creation.
     * Level is auto-calculated from parent — never set manually.
     */
    public function creating(Jurisdiction $jurisdiction): void
    {
        if ($jurisdiction->parent_id) {
            if (! $jurisdiction->relationLoaded('parent')) {
                $parent = Jurisdiction::withoutGlobalScopes()->find($jurisdiction->parent_id);
                $jurisdiction->setRelation('parent', $parent);
            }
            $jurisdiction->level = $jurisdiction->parent
                ? $jurisdiction->parent->level + 1
                : 0;
        } else {
            $jurisdiction->level = 0; // root node (Ethiopia)
        }

        $this->rebuildPaths($jurisdiction);
    }

    /**
     * When name, code, or parent_id changes, rebuild paths on this jurisdiction
     * and queue a background job to cascade codes to descendants.
     */
    public function updating(Jurisdiction $jurisdiction): void
    {
        if ($jurisdiction->isDirty(['name', 'code', 'parent_id'])) {
            if ($jurisdiction->isDirty('parent_id')) {
                if ($jurisdiction->parent_id) {
                    $parent = Jurisdiction::withoutGlobalScopes()->find($jurisdiction->parent_id);
                    $jurisdiction->level = $parent ? $parent->level + 1 : 0;
                } else {
                    $jurisdiction->level = 0;
                }
            }

            $this->rebuildPaths($jurisdiction);
        }
    }

    public function created(Jurisdiction $jurisdiction): void
    {
        AuditLog::record(
            'jurisdiction.created',
            $jurisdiction,
            null,
            $jurisdiction->withoutRelations()->toArray()
        );
        Jurisdiction::bumpSubtreeCache();
    }

    public function updated(Jurisdiction $jurisdiction): void
    {
        AuditLog::record(
            'jurisdiction.updated',
            $jurisdiction,
            $jurisdiction->getOriginal(),
            $jurisdiction->getChanges()
        );

        // Path changed — rebuild descendant codes asynchronously (sync in tests via QUEUE_CONNECTION=sync).
        if ($jurisdiction->wasChanged(['full_path', 'full_path_code'])) {
            RebuildJurisdictionPathTree::dispatch($jurisdiction->id);
        }

        if ($jurisdiction->wasChanged('parent_id')) {
            Jurisdiction::bumpSubtreeCache();
        }
    }

    public function deleted(Jurisdiction $jurisdiction): void
    {
        AuditLog::record(
            'jurisdiction.deleted',
            $jurisdiction,
            $jurisdiction->withoutRelations()->toArray(),
            null
        );
        Jurisdiction::bumpSubtreeCache();
    }

    private function rebuildPaths(Jurisdiction $jurisdiction): void
    {
        if ($jurisdiction->parent_id && ! $jurisdiction->relationLoaded('parent')) {
            $parent = Jurisdiction::withoutGlobalScopes()->find($jurisdiction->parent_id);
            $jurisdiction->setRelation('parent', $parent);
        }

        $jurisdiction->full_path      = $jurisdiction->buildFullPath();
        $jurisdiction->full_path_code = $jurisdiction->buildFullPathCode();
    }
}
