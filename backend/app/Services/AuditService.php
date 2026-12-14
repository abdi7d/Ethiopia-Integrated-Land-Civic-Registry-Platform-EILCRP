<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\StatusHistory;
use App\Models\Event;
use App\Models\VerificationLog;
use Illuminate\Database\Eloquent\Collection;

class AuditService
{
    public function logAction(string $eventType, string $entityType, int $entityId, array $oldValues = [], array $newValues = [], string $reason = null): AuditLog
    {
        return AuditLog::create([
            'event_type' => $eventType,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'old_values' => $oldValues,
            'new_values' => $newValues,
            'performed_by' => auth()->id(),
            'ip_address' => request()->ip(),
            'user_agent' => request()->userAgent(),
            'request_id' => request()->header('X-Request-ID'),
            'session_id' => session()->getId(),
        ]);
    }

    public function getEntityAuditTrail(string $entityType, int $entityId, int $limit = 50): Collection
    {
        return AuditLog::where('entity_type', $entityType)
            ->where('entity_id', $entityId)
            ->orderBy('created_at', 'desc')
            ->limit($limit)
            ->get();
    }

    public function getStatusHistory(string $modelType, int $modelId): Collection
    {
        return StatusHistory::where('model_type', $modelType)
            ->where('model_id', $modelId)
            ->orderBy('created_at', 'desc')
            ->get();
    }

    public function getEventHistory(string $entityType, int $entityId): Collection
    {
        return Event::where('entity_type', $entityType)
            ->where('entity_id', $entityId)
            ->orderBy('created_at', 'desc')
            ->get();
    }

    public function getVerificationHistory(int $digitalIdentityId, int $limit = 50): Collection
    {
        return VerificationLog::where('digital_identity_id', $digitalIdentityId)
            ->orderBy('verified_at', 'desc')
            ->limit($limit)
            ->get();
    }

    public function getUserActions(int $userId, int $limit = 100): Collection
    {
        return AuditLog::where('performed_by', $userId)
            ->orderBy('created_at', 'desc')
            ->limit($limit)
            ->get();
    }

    public function getRecentActions(int $limit = 50): Collection
    {
        return AuditLog::orderBy('created_at', 'desc')
            ->limit($limit)
            ->get();
    }

    public function getActionsByDateRange(string $startDate, string $endDate, int $limit = 1000): Collection
    {
        return AuditLog::whereBetween('created_at', [$startDate, $endDate])
            ->orderBy('created_at', 'desc')
            ->limit($limit)
            ->get();
    }

    public function getUnauthorizedAccessAttempts(int $limit = 50): Collection
    {
        return AuditLog::where('event_type', 'UNAUTHORIZED_ACCESS')
            ->orderBy('created_at', 'desc')
            ->limit($limit)
            ->get();
    }

    public function getFailedVerifications(int $limit = 50): Collection
    {
        return VerificationLog::where('result', 'failed')
            ->orderBy('verified_at', 'desc')
            ->limit($limit)
            ->get();
    }

    public function getRevokedIdAccessAttempts(int $limit = 50): Collection
    {
        return VerificationLog::where('result', 'revoked_id_accessed')
            ->orderBy('verified_at', 'desc')
            ->limit($limit)
            ->get();
    }
}
