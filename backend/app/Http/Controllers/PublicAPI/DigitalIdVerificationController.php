<?php

namespace App\Http\Controllers\PublicAPI;

use App\Http\Controllers\Controller;
use App\Models\DigitalIdentity;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;

class DigitalIdVerificationController extends Controller
{
    /**
     * Verify a digital ID via QR token and return public resident details.
     */
    public function verify(string $token): JsonResponse
    {
        $identity = DigitalIdentity::where('qr_token', $token)
            ->with(['person', 'residencyRecord.property', 'residencyRecord.unit'])
            ->first();

        if (!$identity) {
            return response()->json([
                'message' => 'Invalid or expired Digital ID.'
            ], 404);
        }

        if ($identity->status !== 'active') {
             return response()->json([
                'message' => 'This Digital ID is currently ' . $identity->status . '.'
            ], 422);
        }

        $person = $identity->person;
        $residency = $identity->residencyRecord;

        return response()->json([
            'valid' => true,
            'resident' => [
                'full_name' => "{$person->first_name} {$person->middle_name} {$person->last_name}",
                'photo_url' => $person->photo_path ? Storage::url($person->photo_path) : null,
                'gender' => $person->gender,
                'nationality' => $person->nationality,
                'mother_name' => $person->mother_name,
                'birth_place' => $person->birth_place,
                'occupation' => $person->occupation,
                'marital_status' => $person->marital_status,
                'resident_id' => $identity->resident_id_number,
                'fayda_fin' => $person->fayda_fin,
            ],
            'residency' => [
                'type' => $residency->residency_type,
                'property_code' => $residency->property->full_code,
                'unit_number' => $residency->unit->unit_number ?? 'Main',
                'status' => $residency->status,
                'verified_at' => $identity->issued_at,
            ]
        ]);
    }
}
