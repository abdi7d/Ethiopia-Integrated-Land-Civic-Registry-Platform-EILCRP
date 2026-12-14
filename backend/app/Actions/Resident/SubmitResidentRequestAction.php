<?php

namespace App\Actions\Resident;

use App\Models\Property;
use App\Models\ResidentRequest;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class SubmitResidentRequestAction
{
    /**
     * Process a single resident request payload.
     * 
     * Handles draft code linking: if draft_application_code is provided,
     * resolves it to the property and uses that property_id.
     */
    public function execute(array $validated): ResidentRequest
    {
        // Create the request record within a transaction.
        $validated['is_property_draft'] = false;

        return DB::transaction(function () use ($validated) {
            $propertyId = $validated['property_id'] ?? null;

            // If draft code is provided, resolve it to property.
            // Supports two formats:
            //   APP-000013 → extract numeric ID → Property::find(13)
            //   full_code  → Property::where('full_code', $code)->first()
            if (!empty($validated['draft_application_code'])) {
                $code = trim($validated['draft_application_code']);
                if (preg_match('/^APP-(\d+)$/i', $code, $m)) {
                    // APP-XXXXXX format — resolve by property ID
                    $property = Property::withoutGlobalScope('system_scope')->find((int) $m[1]);
                } else {
                    // Legacy / full_code format
                    $property = Property::withoutGlobalScope('system_scope')->where('full_code', $code)->first();
                }
                if ($property) {
                    $propertyId = $property->id;
                }
            }

            // Strip any UploadedFile objects that may have been passed — they are
            // not JSON-serializable and should have been converted to stored paths
            // (photo_path, id_card_path) by the caller before invoking this action.
            $requestData = array_filter($validated, fn($v) => !($v instanceof \Illuminate\Http\UploadedFile));

            $residentRequest = ResidentRequest::create([
                'request_type' => 'add_' . $validated['type'],
                'status' => 'submitted',
                'property_id' => $propertyId,
                'property_unit_id' => $validated['unit_id'] ?? null,
                // Only store a user_id if the authenticated actor is a real User,
                // not a Property (portal context passes a Property model as auth actor).
                'requested_by' => (Auth::check() && Auth::user() instanceof \App\Models\User)
                    ? Auth::id()
                    : null,
                'request_data' => $requestData,
            ]);
            return $residentRequest;
        });
    }
}
