<?php

namespace App\Actions\Residency;

use App\Exceptions\InvalidStatusTransitionException;
use App\Models\Event;
use App\Models\Property;
use App\Models\ResidencyRecord;
use App\Models\StatusHistory;
use App\Services\TransactionalService;
use Illuminate\Support\Facades\Auth;

class TransferResidencyAction extends TransactionalService
{
    public function execute(
        ResidencyRecord $residency,
        Property $newProperty,
        string $reason = null
    ): ResidencyRecord {
        return $this->executeTransaction(function () use ($residency, $newProperty, $reason) {
            // Lock both residency and person
            $residency = ResidencyRecord::lockForUpdate()->find($residency->id);
            $person = $residency->person()->lockForUpdate()->first();

            // Validate transfer is allowed
            if ($residency->status !== 'active') {
                throw new InvalidStatusTransitionException(
                    'Can only transfer active residency'
                );
            }

            if ($residency->property_id === $newProperty->id) {
                throw new InvalidStatusTransitionException(
                    'Target property same as current property'
                );
            }

            // End current residency
            $residency->update([
                'ended_at' => now(),
                'status' => 'transferred',
            ]);

            // Create new residency
            $newResidency = ResidencyRecord::create([
                'person_id' => $person->id,
                'property_id' => $newProperty->id,
                'residency_type' => $residency->residency_type,
                'started_at' => now(),
                'status' => 'active',
                'reason' => $reason,
            ]);

            // Update person's last address
            $person->update([
                'last_address' => $newProperty->formatted_address ?? null,
            ]);

            // Log status changes
            StatusHistory::record(
                ResidencyRecord::class,
                $residency->id,
                'active',
                'transferred',
                Auth::id(),
                $reason
            );

            StatusHistory::record(
                ResidencyRecord::class,
                $newResidency->id,
                null,
                'active',
                Auth::id(),
                'Transferred from ' . $residency->property->address
            );

            // Log event
            Event::log(
                'TRANSFERRED',
                ResidencyRecord::class,
                $newResidency->id,
                Auth::id()
            );

            return $newResidency;
        }, $attempts = 3);
    }
}
