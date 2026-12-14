<?php

namespace App\Actions\Property;

use App\Exceptions\InvalidStatusTransitionException;
use App\Models\Event;
use App\Models\Person;
use App\Models\Property;
use App\Models\PropertyOwnership;
use App\Models\StatusHistory;
use App\Services\TransactionalService;
use Illuminate\Support\Facades\Auth;

class TransferOwnershipAction extends TransactionalService
{
    public function execute(
        Property $property,
        Person $newOwner,
        string $documentId = null,
        string $reason = null
    ): PropertyOwnership {
        return $this->executeTransaction(function () use ($property, $newOwner, $documentId, $reason) {
            // Lock both property and persons
            $property = Property::lockForUpdate()->find($property->id);
            $newOwner = Person::lockForUpdate()->find($newOwner->id);

            // Validate transfer is allowed
            if ($property->status !== 'active') {
                throw new InvalidStatusTransitionException(
                    'Can only transfer active property'
                );
            }

            // Get current owner
            $currentOwnership = PropertyOwnership::where('property_id', $property->id)
                ->whereNull('end_date')
                ->lockForUpdate()
                ->first();

            if (!$currentOwnership) {
                throw new InvalidStatusTransitionException(
                    'No active ownership found'
                );
            }

            $currentOwner = $currentOwnership->person;

            // End current ownership
            $currentOwnership->update([
                'end_date' => now(),
                'status' => 'transferred',
            ]);

            // Create new ownership
            $newOwnership = PropertyOwnership::create([
                'property_id' => $property->id,
                'person_id' => $newOwner->id,
                'ownership_type' => 'primary',
                'start_date' => now(),
                'status' => 'active',
                'ownership_document_id' => $documentId,
                'registered_by' => Auth::id(),
                'remarks' => $reason,
            ]);

            // Update property owner person_id if tracked
            if ($property->hasColumn('person_id')) {
                $property->update(['person_id' => $newOwner->id]);
            }

            // Log status changes
            StatusHistory::record(
                PropertyOwnership::class,
                $currentOwnership->id,
                'active',
                'transferred',
                Auth::id(),
                'Ownership transferred to ' . $newOwner->full_name
            );

            StatusHistory::record(
                PropertyOwnership::class,
                $newOwnership->id,
                null,
                'active',
                Auth::id(),
                'Transferred from ' . $currentOwner->full_name
            );

            // Log event
            Event::log(
                'TRANSFERRED',
                PropertyOwnership::class,
                $newOwnership->id,
                Auth::id()
            );

            return $newOwnership;
        }, $attempts = 3);
    }
}
