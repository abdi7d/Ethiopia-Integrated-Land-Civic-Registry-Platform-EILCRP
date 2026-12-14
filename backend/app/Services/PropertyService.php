<?php

namespace App\Services;

use App\Models\Property;
use App\Models\PropertyOwnership;
use App\Models\StatusHistory;
use App\Models\Event;
use Illuminate\Database\Eloquent\Collection;

class PropertyService extends TransactionalService
{
    public function createProperty(array $data): Property
    {
        return $this->executeTransaction(function () use ($data) {
            $property = Property::create($data);
            Event::log('CREATED', Property::class, $property->id, auth()->id());
            return $property;
        });
    }

    public function updateProperty(Property $property, array $data): Property
    {
        return $this->executeTransaction(function () use ($property, $data) {
            $property = Property::lockForUpdate()->find($property->id);
            $oldStatus = $property->status;
            $property->update($data);

            if (isset($data['status']) && $data['status'] !== $oldStatus) {
                StatusHistory::record(
                    Property::class,
                    $property->id,
                    $oldStatus,
                    $data['status'],
                    auth()->id()
                );

                Event::log('UPDATED', Property::class, $property->id, auth()->id());
            }

            return $property;
        });
    }

    public function transferOwnership(Property $property, int $newOwnerId, string $reason = null): PropertyOwnership
    {
        return $this->executeTransaction(function () use ($property, $newOwnerId, $reason) {
            $property = Property::lockForUpdate()->find($property->id);

            // End current ownership
            $currentOwnership = PropertyOwnership::where('property_id', $property->id)
                ->whereNull('end_date')
                ->lockForUpdate()
                ->first();

            if ($currentOwnership) {
                $currentOwnership->update([
                    'end_date' => now(),
                    'status' => 'transferred',
                ]);

                StatusHistory::record(
                    PropertyOwnership::class,
                    $currentOwnership->id,
                    'active',
                    'transferred',
                    auth()->id(),
                    $reason
                );
            }

            // Create new ownership
            $newOwnership = PropertyOwnership::create([
                'property_id' => $property->id,
                'person_id' => $newOwnerId,
                'ownership_type' => 'primary',
                'start_date' => now(),
                'status' => 'active',
                'registered_by' => auth()->id(),
            ]);

            Event::log('TRANSFERRED', PropertyOwnership::class, $newOwnership->id, auth()->id(), [
                'from_owner' => $currentOwnership?->person_id,
                'to_owner' => $newOwnerId,
            ]);

            return $newOwnership;
        });
    }

    public function getCurrentOwner(int $propertyId): ?PropertyOwnership
    {
        return PropertyOwnership::where('property_id', $propertyId)
            ->whereNull('end_date')
            ->first();
    }

    public function getOwnershipHistory(int $propertyId): Collection
    {
        return PropertyOwnership::where('property_id', $propertyId)
            ->orderBy('start_date', 'desc')
            ->get();
    }

    public function getPropertiesByOwner(int $personId): Collection
    {
        return PropertyOwnership::where('person_id', $personId)
            ->whereNull('end_date')
            ->with('property')
            ->get()
            ->pluck('property');
    }

    public function suspendProperty(Property $property, string $reason = null): Property
    {
        return $this->updateProperty($property, [
            'status' => 'suspended',
            'reason' => $reason,
        ]);
    }

    public function archiveProperty(Property $property, string $reason = null): Property
    {
        return $this->updateProperty($property, [
            'status' => 'archived',
            'reason' => $reason,
        ]);
    }
}
