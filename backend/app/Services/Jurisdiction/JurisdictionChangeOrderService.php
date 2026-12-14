<?php

namespace App\Services\Jurisdiction;

use App\Models\Jurisdiction;
use App\Models\JurisdictionBoundaryVersion;
use App\Models\JurisdictionChangeOrder;
use App\Models\JurisdictionHierarchyVersion;
use App\Models\JurisdictionLineage;
use App\Models\JurisdictionType;
use App\Services\Jurisdiction\JurisdictionOutboxService;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class JurisdictionChangeOrderService
{
    public function __construct(
        protected ?JurisdictionOutboxService $outboxService = null
    ) {
        $this->outboxService = $outboxService ?? app(JurisdictionOutboxService::class);
    }
    /**
     * Create a new draft or proposed change order.
     */
    public function createChangeOrder(array $data): JurisdictionChangeOrder
    {
        return JurisdictionChangeOrder::create([
            'change_type'             => $data['change_type'],
            'title'                   => $data['title'],
            'legal_reference_number'  => $data['legal_reference_number'] ?? null,
            'legal_document_url'      => $data['legal_document_url'] ?? null,
            'proposed_effective_date' => $data['proposed_effective_date'] ?? now()->toDateString(),
            'effective_date'          => $data['effective_date'] ?? null,
            'reason'                  => $data['reason'] ?? null,
            'metadata'                => $data['metadata'] ?? null,
            'created_by'              => $data['created_by'] ?? auth()->id(),
            'status'                  => $data['status'] ?? 'draft',
        ]);
    }

    /**
     * Ensure a jurisdiction has an initial active hierarchy version record.
     */
    public function ensureInitialHierarchyVersion(Jurisdiction $jurisdiction, ?Carbon $effectiveFrom = null): JurisdictionHierarchyVersion
    {
        $existing = JurisdictionHierarchyVersion::where('child_jurisdiction_id', $jurisdiction->id)
            ->where('is_active', true)
            ->first();

        if ($existing) {
            return $existing;
        }

        $typeId = $jurisdiction->jurisdiction_type_id;
        if (!$typeId && $jurisdiction->type) {
            $typeModel = JurisdictionType::where('code', $jurisdiction->type)->first();
            $typeId = $typeModel?->id;
        }

        return JurisdictionHierarchyVersion::create([
            'child_jurisdiction_id'   => $jurisdiction->id,
            'parent_jurisdiction_id'  => $jurisdiction->parent_id,
            'jurisdiction_type_id'    => $typeId,
            'change_order_id'         => null,
            'name_snapshot'           => $jurisdiction->name,
            'code_snapshot'           => $jurisdiction->code,
            'full_path_snapshot'      => $jurisdiction->full_path ?? $jurisdiction->buildFullPath(),
            'full_path_code_snapshot' => $jurisdiction->full_path_code ?? $jurisdiction->buildFullPathCode(),
            'effective_from'          => $effectiveFrom ?? ($jurisdiction->created_at ?? now()),
            'effective_to'            => null,
            'is_active'               => true,
            'revision'                => $jurisdiction->revision ?? 1,
            'created_by'              => auth()->id(),
        ]);
    }

    /**
     * Execute a Rename change order with temporal snapshotting and cascaded path updates.
     */
    public function executeRename(
        JurisdictionChangeOrder $order,
        Jurisdiction $jurisdiction,
        string $newName,
        ?string $newCode = null,
        ?Carbon $effectiveFrom = null
    ): bool {
        return DB::transaction(function () use ($order, $jurisdiction, $newName, $newCode, $effectiveFrom) {
            $locked = Jurisdiction::withoutGlobalScopes()->where('id', $jurisdiction->id)->lockForUpdate()->first();
            if (!$locked) {
                return false;
            }

            $effectiveTime = $effectiveFrom ?? now();

            // Ensure previous version exists and close it
            $this->ensureInitialHierarchyVersion($locked, $locked->created_at ?? now()->subMinute());

            JurisdictionHierarchyVersion::where('child_jurisdiction_id', $locked->id)
                ->where('is_active', true)
                ->update([
                    'effective_to' => $effectiveTime,
                    'is_active'    => false,
                ]);

            // Update current snapshot attributes
            $locked->name = $newName;
            if ($newCode !== null) {
                $locked->code = $newCode;
            }
            $locked->full_path = $locked->buildFullPath();
            $locked->full_path_code = $locked->buildFullPathCode();
            $locked->revision = (int) ($locked->revision ?? 1) + 1;
            $locked->save();

            // Create new temporal version
            JurisdictionHierarchyVersion::create([
                'child_jurisdiction_id'   => $locked->id,
                'parent_jurisdiction_id'  => $locked->parent_id,
                'jurisdiction_type_id'    => $locked->jurisdiction_type_id,
                'change_order_id'         => $order->id,
                'name_snapshot'           => $locked->name,
                'code_snapshot'           => $locked->code,
                'full_path_snapshot'      => $locked->full_path,
                'full_path_code_snapshot' => $locked->full_path_code,
                'effective_from'          => $effectiveTime,
                'effective_to'            => null,
                'is_active'               => true,
                'revision'                => $locked->revision,
                'created_by'              => auth()->id() ?? $order->created_by,
            ]);

            // Cascade to descendants
            $this->cascadePathUpdates($locked);

            // Publish change order
            $order->publish(auth()->id() ?? $order->created_by);

            // Emit transactional outbox event
            $this->outboxService->recordEvent('jurisdiction.renamed', $locked, $order, $effectiveTime);

            return true;
        });
    }

    /**
     * Execute a Reclassify change order (changing jurisdiction type/level).
     */
    public function executeReclassify(
        JurisdictionChangeOrder $order,
        Jurisdiction $jurisdiction,
        JurisdictionType|int $newType,
        ?Carbon $effectiveFrom = null
    ): bool {
        return DB::transaction(function () use ($order, $jurisdiction, $newType, $effectiveFrom) {
            $locked = Jurisdiction::withoutGlobalScopes()->where('id', $jurisdiction->id)->lockForUpdate()->first();
            if (!$locked) {
                return false;
            }

            $typeModel = is_numeric($newType) ? JurisdictionType::findOrFail($newType) : $newType;
            $effectiveTime = $effectiveFrom ?? now();

            $this->ensureInitialHierarchyVersion($locked, $locked->created_at ?? now()->subMinute());

            JurisdictionHierarchyVersion::where('child_jurisdiction_id', $locked->id)
                ->where('is_active', true)
                ->update([
                    'effective_to' => $effectiveTime,
                    'is_active'    => false,
                ]);

            $locked->jurisdiction_type_id = $typeModel->id;
            $locked->type = $typeModel->code;
            $locked->level = $typeModel->level;
            $locked->revision = (int) ($locked->revision ?? 1) + 1;
            $locked->save();

            JurisdictionHierarchyVersion::create([
                'child_jurisdiction_id'   => $locked->id,
                'parent_jurisdiction_id'  => $locked->parent_id,
                'jurisdiction_type_id'    => $typeModel->id,
                'change_order_id'         => $order->id,
                'name_snapshot'           => $locked->name,
                'code_snapshot'           => $locked->code,
                'full_path_snapshot'      => $locked->full_path,
                'full_path_code_snapshot' => $locked->full_path_code,
                'effective_from'          => $effectiveTime,
                'effective_to'            => null,
                'is_active'               => true,
                'revision'                => $locked->revision,
                'created_by'              => auth()->id() ?? $order->created_by,
            ]);

            $order->publish(auth()->id() ?? $order->created_by);

            // Emit transactional outbox event
            $this->outboxService->recordEvent('jurisdiction.reclassified', $locked, $order, $effectiveTime);

            return true;
        });
    }

    /**
     * Execute a Reparent change order (moving a subtree under a new parent).
     */
    public function executeReparent(
        JurisdictionChangeOrder $order,
        Jurisdiction $jurisdiction,
        ?Jurisdiction $newParent,
        ?Carbon $effectiveFrom = null
    ): bool {
        return DB::transaction(function () use ($order, $jurisdiction, $newParent, $effectiveFrom) {
            $locked = Jurisdiction::withoutGlobalScopes()->where('id', $jurisdiction->id)->lockForUpdate()->first();
            if (!$locked) {
                return false;
            }

            // Circular reference check: new parent cannot be the node itself or one of its descendants
            if ($newParent) {
                if ($newParent->id === $locked->id || $newParent->isDescendantOf($locked)) {
                    throw new InvalidArgumentException("Cannot reparent node [{$locked->name}] under its own descendant [{$newParent->name}].");
                }
            }

            $effectiveTime = $effectiveFrom ?? now();

            $this->ensureInitialHierarchyVersion($locked, $locked->created_at ?? now()->subMinute());

            JurisdictionHierarchyVersion::where('child_jurisdiction_id', $locked->id)
                ->where('is_active', true)
                ->update([
                    'effective_to' => $effectiveTime,
                    'is_active'    => false,
                ]);

            $locked->parent_id = $newParent?->id;
            $locked->full_path = $locked->buildFullPath();
            $locked->full_path_code = $locked->buildFullPathCode();
            $locked->revision = (int) ($locked->revision ?? 1) + 1;
            $locked->save();

            JurisdictionHierarchyVersion::create([
                'child_jurisdiction_id'   => $locked->id,
                'parent_jurisdiction_id'  => $newParent?->id,
                'jurisdiction_type_id'    => $locked->jurisdiction_type_id,
                'change_order_id'         => $order->id,
                'name_snapshot'           => $locked->name,
                'code_snapshot'           => $locked->code,
                'full_path_snapshot'      => $locked->full_path,
                'full_path_code_snapshot' => $locked->full_path_code,
                'effective_from'          => $effectiveTime,
                'effective_to'            => null,
                'is_active'               => true,
                'revision'                => $locked->revision,
                'created_by'              => auth()->id() ?? $order->created_by,
            ]);

            // Cascade path recalculation to all descendants
            $this->cascadePathUpdates($locked);

            // Invalidate subtree cache
            Jurisdiction::bumpSubtreeCache();

            $order->publish(auth()->id() ?? $order->created_by);

            // Emit transactional outbox event
            $this->outboxService->recordEvent('jurisdiction.reparented', $locked, $order, $effectiveTime);

            return true;
        });
    }

    /**
     * Execute a Merge change order (combining one or more predecessor jurisdictions into a successor).
     */
    public function executeMerge(
        JurisdictionChangeOrder $order,
        array $predecessors,
        Jurisdiction $successor,
        ?float $areaPercentage = 100.0,
        ?string $notes = null,
        ?Carbon $effectiveFrom = null
    ): bool {
        return DB::transaction(function () use ($order, $predecessors, $successor, $areaPercentage, $notes, $effectiveFrom) {
            $effectiveTime = $effectiveFrom ?? now();

            foreach ($predecessors as $pred) {
                $predModel = $pred instanceof Jurisdiction ? $pred : Jurisdiction::findOrFail($pred);

                // Create lineage record
                JurisdictionLineage::create([
                    'predecessor_jurisdiction_id' => $predModel->id,
                    'successor_jurisdiction_id'   => $successor->id,
                    'relation_type'               => 'merge',
                    'change_order_id'             => $order->id,
                    'transferred_area_percentage' => $areaPercentage,
                    'effective_date'              => $effectiveTime->toDateString(),
                    'notes'                       => $notes,
                    'created_by'                  => auth()->id() ?? $order->created_by,
                ]);

                // Close active hierarchy version
                JurisdictionHierarchyVersion::where('child_jurisdiction_id', $predModel->id)
                    ->where('is_active', true)
                    ->update([
                        'effective_to' => $effectiveTime,
                        'is_active'    => false,
                    ]);

                // Update predecessor lifecycle status
                $predModel->update([
                    'lifecycle_status' => 'superseded',
                    'retired_at'       => $effectiveTime,
                    'is_active'        => false,
                    'revision'         => (int) ($predModel->revision ?? 1) + 1,
                ]);
            }

            // Ensure successor has an active hierarchy version
            $this->ensureInitialHierarchyVersion($successor, $effectiveTime);
            $successor->increment('revision');

            $order->publish(auth()->id() ?? $order->created_by);

            // Emit transactional outbox events
            foreach ($predecessors as $pred) {
                $predModel = $pred instanceof Jurisdiction ? $pred : Jurisdiction::findOrFail($pred);
                $this->outboxService->recordEvent('jurisdiction.retired', $predModel, $order, $effectiveTime, ['successor_public_id' => $successor->public_id]);
            }
            $this->outboxService->recordEvent('jurisdiction.merged', $successor, $order, $effectiveTime);

            return true;
        });
    }

    /**
     * Execute a Split change order (partitioning a single predecessor into multiple successors).
     */
    public function executeSplit(
        JurisdictionChangeOrder $order,
        Jurisdiction $predecessor,
        array $successors,
        array $areaPercentages = [],
        ?string $notes = null,
        ?Carbon $effectiveFrom = null
    ): bool {
        return DB::transaction(function () use ($order, $predecessor, $successors, $areaPercentages, $notes, $effectiveFrom) {
            $effectiveTime = $effectiveFrom ?? now();

            // Close active hierarchy version of predecessor
            JurisdictionHierarchyVersion::where('child_jurisdiction_id', $predecessor->id)
                ->where('is_active', true)
                ->update([
                    'effective_to' => $effectiveTime,
                    'is_active'    => false,
                ]);

            $predecessor->update([
                'lifecycle_status' => 'superseded',
                'retired_at'       => $effectiveTime,
                'is_active'        => false,
                'revision'         => (int) ($predecessor->revision ?? 1) + 1,
            ]);

            foreach ($successors as $idx => $succ) {
                $succModel = $succ instanceof Jurisdiction ? $succ : Jurisdiction::findOrFail($succ);
                $pct = $areaPercentages[$idx] ?? null;

                JurisdictionLineage::create([
                    'predecessor_jurisdiction_id' => $predecessor->id,
                    'successor_jurisdiction_id'   => $succModel->id,
                    'relation_type'               => 'split',
                    'change_order_id'             => $order->id,
                    'transferred_area_percentage' => $pct,
                    'effective_date'              => $effectiveTime->toDateString(),
                    'notes'                       => $notes,
                    'created_by'                  => auth()->id() ?? $order->created_by,
                ]);

                $this->ensureInitialHierarchyVersion($succModel, $effectiveTime);
                $succModel->increment('revision');
            }

            $order->publish(auth()->id() ?? $order->created_by);

            // Emit transactional outbox events
            $this->outboxService->recordEvent('jurisdiction.retired', $predecessor, $order, $effectiveTime);
            foreach ($successors as $succ) {
                $succModel = $succ instanceof Jurisdiction ? $succ : Jurisdiction::findOrFail($succ);
                $this->outboxService->recordEvent('jurisdiction.split', $succModel, $order, $effectiveTime, ['predecessor_public_id' => $predecessor->public_id]);
            }

            return true;
        });
    }

    /**
     * Execute a Boundary Revision change order.
     */
    public function executeBoundaryRevision(
        JurisdictionChangeOrder $order,
        Jurisdiction $jurisdiction,
        array|string $geojson,
        ?string $reason = null,
        ?Carbon $effectiveFrom = null
    ): bool {
        return DB::transaction(function () use ($order, $jurisdiction, $geojson, $reason, $effectiveFrom) {
            $effectiveTime = $effectiveFrom ?? now();
            $parsedGeojson = is_string($geojson) ? json_decode($geojson, true) : $geojson;

            $this->ensureInitialHierarchyVersion($jurisdiction, $effectiveTime);

            // Persist boundary version
            $bv = JurisdictionBoundaryVersion::create([
                'jurisdiction_id'   => $jurisdiction->id,
                'version_number'    => (int) ($jurisdiction->boundaryVersions()->max('version_number') ?? 0) + 1,
                'boundary_geojson'  => $parsedGeojson,
                'validation_status' => 'valid',
                'is_active'         => true,
                'effective_date'    => $effectiveTime->toDateString(),
                'change_reason'     => $reason ?? $order->reason ?? 'Demarcation Revision via Change Order',
                'uploaded_by'       => auth()->id() ?? $order->created_by,
            ]);

            $jurisdiction->update([
                'boundary_geojson' => $parsedGeojson,
                'revision'         => (int) ($jurisdiction->revision ?? 1) + 1,
            ]);

            $order->publish(auth()->id() ?? $order->created_by);

            // Emit transactional outbox event
            $this->outboxService->recordBoundaryPublished($jurisdiction, $bv, $order, $effectiveTime);

            return true;
        });
    }

    /**
     * Execute a Partial Territorial Transfer (Transferring partitioned land from Source to Destination).
     */
    public function executePartialTransfer(
        JurisdictionChangeOrder $order,
        Jurisdiction $source,
        Jurisdiction $destination,
        array|string|null $transferGeojson = null,
        ?float $transferredPercentage = null,
        ?string $notes = null,
        ?Carbon $effectiveFrom = null
    ): bool {
        return DB::transaction(function () use ($order, $source, $destination, $transferGeojson, $transferredPercentage, $notes, $effectiveFrom) {
            $effectiveTime = $effectiveFrom ?? now();

            JurisdictionLineage::create([
                'predecessor_jurisdiction_id' => $source->id,
                'successor_jurisdiction_id'   => $destination->id,
                'relation_type'               => 'transfer',
                'change_order_id'             => $order->id,
                'transferred_area_percentage' => $transferredPercentage,
                'effective_date'              => $effectiveTime->toDateString(),
                'notes'                       => $notes ?? $order->reason,
                'created_by'                  => auth()->id() ?? $order->created_by,
            ]);

            $source->increment('revision');
            $destination->increment('revision');

            $order->publish(auth()->id() ?? $order->created_by);

            // Emit transactional outbox events
            $this->outboxService->recordEvent('jurisdiction.partial_transferred', $source, $order, $effectiveTime, [
                'role'                  => 'source',
                'destination_public_id' => $destination->public_id,
            ]);
            $this->outboxService->recordEvent('jurisdiction.partial_transferred', $destination, $order, $effectiveTime, [
                'role'             => 'destination',
                'source_public_id' => $source->public_id,
            ]);

            return true;
        });
    }

    /**
     * Execute a Dissolution change order.
     */
    public function executeDissolution(
        JurisdictionChangeOrder $order,
        Jurisdiction $jurisdiction,
        ?string $reason = null,
        ?Carbon $effectiveFrom = null
    ): bool {
        return DB::transaction(function () use ($order, $jurisdiction, $reason, $effectiveFrom) {
            $effectiveTime = $effectiveFrom ?? now();

            JurisdictionHierarchyVersion::where('child_jurisdiction_id', $jurisdiction->id)
                ->where('is_active', true)
                ->update([
                    'effective_to' => $effectiveTime,
                    'is_active'    => false,
                ]);

            $jurisdiction->update([
                'lifecycle_status' => 'retired',
                'retired_at'       => $effectiveTime,
                'is_active'        => false,
                'revision'         => (int) ($jurisdiction->revision ?? 1) + 1,
            ]);

            $order->publish(auth()->id() ?? $order->created_by);

            // Emit transactional outbox event
            $this->outboxService->recordEvent('jurisdiction.retired', $jurisdiction, $order, $effectiveTime);

            return true;
        });
    }

    /**
     * Compute pre-execution impact analysis for an administrative change order.
     */
    public function previewImpact(array $data): array
    {
        $changeType = $data['change_type'] ?? 'rename';
        $jurisdictionId = $data['jurisdiction_id'] ?? null;
        $jurisdiction = $jurisdictionId ? Jurisdiction::withoutGlobalScopes()->find($jurisdictionId) : null;

        $descendantCount = 0;
        $propertiesCount = 0;
        $roadsCount = 0;
        $oldPath = $jurisdiction?->full_path ?? '';
        $proposedNewPath = $oldPath;
        $lineageTransitions = [];
        $validationWarnings = [];
        $allAffectedIds = [];

        if ($jurisdiction) {
            $descendantIds = $this->collectDescendantIds($jurisdiction->id);
            $allAffectedIds = array_merge([$jurisdiction->id], $descendantIds);
            $descendantCount = count($descendantIds);

            // Count affected properties directly via jurisdiction_public_id
            $affectedPublicIds = DB::table('jurisdictions')
                ->whereIn('id', $allAffectedIds)
                ->pluck('public_id')
                ->filter()
                ->all();

            $propertiesCount = DB::table('properties')
                ->whereIn('jurisdiction_public_id', $affectedPublicIds)
                ->count();

            $roadsCount = DB::table('roads')
                ->where(function ($q) use ($allAffectedIds) {
                    $q->whereIn('jurisdiction_id', $allAffectedIds)
                      ->orWhereExists(function ($sub) use ($allAffectedIds) {
                          $sub->select(DB::raw(1))
                              ->from('road_jurisdiction')
                              ->whereColumn('road_jurisdiction.road_id', 'roads.id')
                              ->whereIn('road_jurisdiction.jurisdiction_id', $allAffectedIds);
                      });
                })
                ->count();

            switch ($changeType) {
                case 'rename':
                    $newName = $data['new_name'] ?? $jurisdiction->name;
                    $parentPath = $jurisdiction->parent ? $jurisdiction->parent->full_path : null;
                    $proposedNewPath = $parentPath ? "{$parentPath} → {$newName}" : $newName;
                    break;

                case 'reparent':
                    $newParentId = $data['new_parent_id'] ?? null;
                    $newParent = $newParentId ? Jurisdiction::withoutGlobalScopes()->find($newParentId) : null;
                    if ($newParent) {
                        $proposedNewPath = "{$newParent->full_path} → {$jurisdiction->name}";
                        if (in_array($newParent->id, $descendantIds, true) || $newParent->id === $jurisdiction->id) {
                            $validationWarnings[] = 'Cannot reparent a jurisdiction into itself or its own descendant subtree.';
                        }
                    } else {
                        $proposedNewPath = $jurisdiction->name;
                    }
                    break;

                case 'reclassify':
                    $newTypeId = $data['new_jurisdiction_type_id'] ?? null;
                    $newType = $newTypeId ? JurisdictionType::find($newTypeId) : null;
                    if ($newType) {
                        $proposedNewPath = "{$jurisdiction->full_path} [{$newType->name}]";
                    }
                    break;

                case 'merge':
                    $predIds = $data['predecessor_ids'] ?? [];
                    $successorId = $data['successor_id'] ?? null;
                    $successor = $successorId ? Jurisdiction::withoutGlobalScopes()->find($successorId) : null;
                    foreach ($predIds as $pId) {
                        $pModel = Jurisdiction::withoutGlobalScopes()->find($pId);
                        if ($pModel && $successor) {
                            $lineageTransitions[] = [
                                'from' => $pModel->name,
                                'to'   => $successor->name,
                                'type' => 'merged_into',
                            ];
                        }
                    }
                    break;

                case 'split':
                    $succNames = $data['successor_names'] ?? ($data['successor_ids'] ?? []);
                    foreach ($succNames as $sName) {
                        $lineageTransitions[] = [
                            'from' => $jurisdiction->name,
                            'to'   => is_string($sName) ? $sName : "Successor #{$sName}",
                            'type' => 'split_into',
                        ];
                    }
                    break;

                case 'partial_transfer':
                    $destId = $data['destination_jurisdiction_id'] ?? null;
                    $dest = $destId ? Jurisdiction::withoutGlobalScopes()->find($destId) : null;
                    if ($dest) {
                        $lineageTransitions[] = [
                            'from' => $jurisdiction->name,
                            'to'   => $dest->name,
                            'type' => 'partial_territory_transfer',
                        ];
                    }
                    break;
            }
        }
        // Structured classification of affected records
        $resolvedByGeometryCount = 0;
        $unchangedCount = 0;
        $requiresReviewCount = 0;
        $ambiguousCount = 0;
        $outOfScopeCount = 0;

        if ($changeType === 'rename' || $changeType === 'reclassify' || $changeType === 'reparent') {
            $unchangedCount = $propertiesCount;
        } elseif (in_array($changeType, ['split', 'merge', 'partial_transfer', 'boundary_revision'], true)) {
            // Records with valid coordinates can be resolved by geometry
            $propertiesWithGeo = DB::table('properties')
                ->whereIn('jurisdiction_id', $allAffectedIds)
                ->whereNotNull('latitude')
                ->whereNotNull('longitude')
                ->count();
            
            $resolvedByGeometryCount = $propertiesWithGeo;
            $requiresReviewCount = max(0, $propertiesCount - $propertiesWithGeo);
        } else {
            $requiresReviewCount = $propertiesCount;
        }

        return [
            'change_type'                  => $changeType,
            'jurisdiction_id'              => $jurisdictionId,
            'jurisdiction_name'            => $jurisdiction?->name,
            'old_path'                     => $oldPath,
            'proposed_new_path'            => $proposedNewPath,
            'descendant_count'             => $descendantCount,
            'affected_jurisdictions_count' => count($allAffectedIds),
            'affected_properties_count'    => $propertiesCount,
            'affected_roads_count'         => $roadsCount,
            'impact_classification'        => [
                'resolved_by_geometry' => $resolvedByGeometryCount,
                'unchanged'            => $unchangedCount,
                'requires_review'      => $requiresReviewCount,
                'ambiguous'            => $ambiguousCount,
                'out_of_scope'         => $outOfScopeCount,
            ],
            'lineage_transitions'          => $lineageTransitions,
            'validation_warnings'          => $validationWarnings,
        ];
    }

    /**
     * Recursively collect all descendant IDs of a jurisdiction node.
     */
    public function collectDescendantIds(int $parentId): array
    {
        $descendants = [];
        $children = Jurisdiction::withoutGlobalScopes()->where('parent_id', $parentId)->pluck('id')->all();

        foreach ($children as $childId) {
            $descendants[] = $childId;
            $descendants = array_merge($descendants, $this->collectDescendantIds($childId));
        }

        return $descendants;
    }

    /**
     * Recalculate full_path and full_path_code for all descendants of a jurisdiction.
     */
    public function cascadePathUpdates(Jurisdiction $root): void
    {
        $children = Jurisdiction::withoutGlobalScopes()->where('parent_id', $root->id)->get();

        foreach ($children as $child) {
            $child->full_path = $child->buildFullPath();
            $child->full_path_code = $child->buildFullPathCode();
            $child->revision = (int) ($child->revision ?? 1) + 1;
            $child->save();

            // Update active hierarchy version snapshot for child if active
            JurisdictionHierarchyVersion::where('child_jurisdiction_id', $child->id)
                ->where('is_active', true)
                ->update([
                    'full_path_snapshot'      => $child->full_path,
                    'full_path_code_snapshot' => $child->full_path_code,
                    'revision'                => $child->revision,
                ]);

            $this->cascadePathUpdates($child);
        }
    }
}
