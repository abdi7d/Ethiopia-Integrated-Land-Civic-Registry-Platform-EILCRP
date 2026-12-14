<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class AuditLogController extends Controller
{
    use ApiResponse;

    /**
     * GET /api/admin/audit-logs
     *
     * Returns paginated audit log entries, optionally filtered by model.
     *
     * Query params:
     *   ?model_type=Property           — filter by model class (short name or full namespace)
     *   ?model_type=PropertyType       — filter property type schema changes
     *   ?model_id=1                    — filter by model ID (requires model_type)
     *   ?action=property.status_changed — filter by action string (LIKE)
     *   ?action=property_type.schema_changed — filter schema change events
     *   ?user_id=5                     — filter by user who performed the action
     *   ?per_page=20                   — items per page (max 100)
     */
    public function index(): JsonResponse
    {
        $query = AuditLog::query()
            ->with('user:id,name,email')
            ->orderByDesc('created_at');

        // Filter by model type — accept both short name (House) and full namespace
        if ($modelType = request('model_type')) {
            // Normalise: if no backslash, assume App\Models\ prefix
            if (! str_contains($modelType, '\\')) {
                $modelType = 'App\\Models\\' . $modelType;
            }
            // For Property, also include legacy House records from before the rename
            if ($modelType === 'App\\Models\\Property') {
                $query->whereIn('model_type', ['App\\Models\\Property', 'App\\Models\\House']);
            } else {
                $query->where('model_type', $modelType);
            }
        }

        if ($modelId = request('model_id')) {
            $query->where('model_id', (int) $modelId);
        }

        if ($action = request('action')) {
            $query->where('action', 'like', '%' . $action . '%');
        }

        if ($userId = request('user_id')) {
            $query->where('user_id', (int) $userId);
        }

        $perPage   = min((int) request('per_page', 20), 100);
        $paginator = $query->paginate($perPage);

        $items = $paginator->getCollection()->map(fn (AuditLog $log) => [
            'id'         => $log->id,
            'action'     => $log->action,
            'action_label' => $this->humaniseAction($log->action),
            'model_type' => class_basename($log->model_type),
            'model_id'   => $log->model_id,
            'old_values' => $log->old_values,
            'new_values' => $log->new_values,
            'ip_address' => $log->ip_address,
            'user'       => $log->user
                ? ['id' => $log->user->id, 'name' => $log->user->name]
                : null,
            'created_at' => $log->created_at->toDateTimeString(),
            'created_at_human' => $log->created_at->diffForHumans(),
        ]);

        return $this->sendPaginated($paginator, $items, 'Audit logs retrieved successfully');
    }

    /**
     * Convert dot-notation action to a human-readable label.
     * e.g. "property.status_changed" → "Status Changed"
     * e.g. "property_type.schema_changed" → "Schema Changed"
     */
    private function humaniseAction(string $action): string
    {
        $parts = explode('.', $action);
        $verb  = end($parts);

        return ucwords(str_replace('_', ' ', $verb));
    }
}
