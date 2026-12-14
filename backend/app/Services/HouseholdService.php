<?php

namespace App\Services;

use App\Models\Household;
use App\Models\HouseholdMember;
use App\Models\StatusHistory;
use App\Models\Event;
use Illuminate\Database\Eloquent\Collection;

class HouseholdService extends TransactionalService
{
    public function createHousehold(int $propertyId, int $headOfHouseholdId, array $data = []): Household
    {
        return $this->executeTransaction(function () use ($propertyId, $headOfHouseholdId, $data) {
            $code = $data['household_code'] ?? ('HH-' . strtoupper(bin2hex(random_bytes(4))));

            $household = Household::create([
                'property_id'      => $propertyId,
                'property_unit_id' => $data['property_unit_id'] ?? null,
                'household_code'   => $code,
                'status'           => 'active',
            ]);

            HouseholdMember::create([
                'household_id' => $household->id,
                'person_id'    => $headOfHouseholdId,
                'role'         => 'head',
                'is_head'      => true,
                'joined_at'    => now(),
                'is_active'    => true,
            ]);

            Event::log('CREATED', Household::class, $household->id, auth()->id());

            return $household;
        });
    }

    public function addMember(int $householdId, int $personId, string $relationshipType, bool $isHead = false): HouseholdMember
    {
        return $this->executeTransaction(function () use ($householdId, $personId, $relationshipType, $isHead) {
            if ($isHead) {
                HouseholdMember::where('household_id', $householdId)
                    ->where('is_head', true)
                    ->where('is_active', true)
                    ->update(['is_head' => false]);
            }

            $member = HouseholdMember::create([
                'household_id' => $householdId,
                'person_id'    => $personId,
                'role'         => $relationshipType,
                'is_head'      => $isHead,
                'joined_at'    => now(),
                'is_active'    => true,
            ]);

            Event::log('CREATED', HouseholdMember::class, $member->id, auth()->id());

            return $member;
        });
    }

    public function removeMember(HouseholdMember $member, string $reason = null): HouseholdMember
    {
        return $this->executeTransaction(function () use ($member, $reason) {
            $member = HouseholdMember::lockForUpdate()->find($member->id);
            $member->update([
                'is_active'   => false,
                'left_at'     => now(),
                'left_reason' => $reason,
            ]);

            StatusHistory::record(
                HouseholdMember::class,
                $member->id,
                'active',
                'removed',
                auth()->id(),
                $reason
            );

            Event::log('UPDATED', HouseholdMember::class, $member->id, auth()->id());

            return $member;
        });
    }

    public function updateHeadOfHousehold(Household $household, int $newHeadId): Household
    {
        return $this->executeTransaction(function () use ($household, $newHeadId) {
            $household = Household::lockForUpdate()->find($household->id);

            $oldHeadMember = HouseholdMember::where('household_id', $household->id)
                ->where('is_head', true)
                ->where('is_active', true)
                ->first();

            if ($oldHeadMember) {
                $oldHeadMember->update(['is_head' => false]);
            }

            $newHeadMember = HouseholdMember::where('household_id', $household->id)
                ->where('person_id', $newHeadId)
                ->where('is_active', true)
                ->first();

            if ($newHeadMember) {
                $newHeadMember->update(['is_head' => true, 'role' => 'head']);
            } else {
                HouseholdMember::create([
                    'household_id' => $household->id,
                    'person_id'    => $newHeadId,
                    'role'         => 'head',
                    'is_head'      => true,
                    'is_active'    => true,
                    'joined_at'    => now(),
                ]);
            }

            $oldHeadPersonId = $oldHeadMember?->person_id;
            StatusHistory::record(
                Household::class,
                $household->id,
                "head_id:{$oldHeadPersonId}",
                "head_id:{$newHeadId}",
                auth()->id()
            );

            Event::log('UPDATED', Household::class, $household->id, auth()->id());

            return $household;
        });
    }

    public function deactivateHousehold(Household $household, string $reason = null): Household
    {
        return $this->executeTransaction(function () use ($household, $reason) {
            $household = Household::lockForUpdate()->find($household->id);
            $household->update(['status' => 'inactive']);

            StatusHistory::record(
                Household::class,
                $household->id,
                'active',
                'inactive',
                auth()->id(),
                $reason
            );

            Event::log('UPDATED', Household::class, $household->id, auth()->id());

            return $household;
        });
    }

    public function archiveHousehold(Household $household, string $reason = null): Household
    {
        return $this->executeTransaction(function () use ($household, $reason) {
            $household = Household::lockForUpdate()->find($household->id);
            $household->update(['status' => 'archived']);

            StatusHistory::record(
                Household::class,
                $household->id,
                'inactive',
                'archived',
                auth()->id(),
                $reason
            );

            Event::log('UPDATED', Household::class, $household->id, auth()->id());

            return $household;
        });
    }
}