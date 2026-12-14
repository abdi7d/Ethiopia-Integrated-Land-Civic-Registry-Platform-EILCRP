<?php

namespace App\Services;

use App\Models\ResidencyRecord;
use App\Models\StatusHistory;
use App\Models\Event;
use Illuminate\Database\Eloquent\Collection;

class ResidencyService extends TransactionalService
{
    public function createResidency(array $data): ResidencyRecord
    {
        return $this->executeTransaction(function () use ($data) {
            $residency = ResidencyRecord::create($data);
            Event::log('CREATED', ResidencyRecord::class, $residency->id, auth()->id());
            return $residency;
        });
    }

    public function updateResidencyStatus(ResidencyRecord $residency, string $newStatus, string $reason = null): ResidencyRecord
    {
        return $this->executeTransaction(function () use ($residency, $newStatus, $reason) {
            $residency = ResidencyRecord::lockForUpdate()->find($residency->id);
            $oldStatus = $residency->status;
            $residency->update(['status' => $newStatus]);

            StatusHistory::record(
                ResidencyRecord::class,
                $residency->id,
                $oldStatus,
                $newStatus,
                auth()->id(),
                $reason
            );

            Event::log('UPDATED', ResidencyRecord::class, $residency->id, auth()->id());

            return $residency;
        });
    }

    public function endResidency(ResidencyRecord $residency, string $reason = null): ResidencyRecord
    {
        return $this->executeTransaction(function () use ($residency, $reason) {
            $residency = ResidencyRecord::lockForUpdate()->find($residency->id);
            $residency->update([
                'ended_at' => now(),
                'status' => 'archived',
            ]);

            StatusHistory::record(
                ResidencyRecord::class,
                $residency->id,
                'active',
                'archived',
                auth()->id(),
                $reason
            );

            Event::log('MOVED', ResidencyRecord::class, $residency->id, auth()->id());

            return $residency;
        });
    }

    public function getCurrentResidencies(int $personId): Collection
    {
        return ResidencyRecord::where('person_id', $personId)
            ->whereNull('ended_at')
            ->get();
    }

    public function getResidencyHistory(int $personId): Collection
    {
        return ResidencyRecord::where('person_id', $personId)
            ->orderBy('started_at', 'desc')
            ->get();
    }

    public function getPrimaryResidency(int $personId): ?ResidencyRecord
    {
        return ResidencyRecord::where('person_id', $personId)
            ->where('residency_type', 'primary')
            ->whereNull('ended_at')
            ->first();
    }

    public function getSecondaryResidencies(int $personId): Collection
    {
        return ResidencyRecord::where('person_id', $personId)
            ->whereIn('residency_type', ['secondary', 'temporary', 'student', 'work'])
            ->whereNull('ended_at')
            ->get();
    }

    public function validateResidencyType(int $personId, string $residencyType): bool
    {
        if ($residencyType === 'primary') {
            $existing = ResidencyRecord::where('person_id', $personId)
                ->where('residency_type', 'primary')
                ->whereNull('ended_at')
                ->exists();

            return !$existing;
        }

        return true;
    }
}
