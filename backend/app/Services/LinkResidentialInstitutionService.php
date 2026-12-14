<?php

namespace App\Services;

use App\Models\ResidentRequest;
use App\Models\DigitalIdentity;

class LinkResidentialInstitutionService {
    /**
     * Find or create a link between an institutional request and a residential Digital ID.
     * Returns the linked DigitalIdentity model (or null if none found).
     */
    public function link(ResidentRequest $instRequest): ?DigitalIdentity {
        $data = $instRequest->request_data;
        $isLocalRaw = $data['is_local_resident'] ?? false;
        $isLocal = $isLocalRaw === 'yes' || $isLocalRaw === true || $isLocalRaw === 'true' || $isLocalRaw === 1;
        $attachedId = trim($data['attached_resident_id'] ?? '');

        if (!$isLocal || !$attachedId) {
            return null;
        }

        // Case-insensitive lookup to handle slight formatting differences
        $digital = DigitalIdentity::whereRaw('UPPER(resident_id_number) = UPPER(?)', [$attachedId])
            ->where('status', 'active')
            ->with(['person', 'residencyRecord.property', 'residencyRecord.unit'])
            ->first();

        // Fallback: try without status filter (in case it's not yet active)
        if (!$digital) {
            $digital = DigitalIdentity::whereRaw('UPPER(resident_id_number) = UPPER(?)', [$attachedId])
                ->with(['person', 'residencyRecord.property', 'residencyRecord.unit'])
                ->first();
        }

        if ($digital) {
            $instRequest->update([
                'linked_residential_id' => $digital->resident_id_number
            ]);
        }
        return $digital;
    }
}
