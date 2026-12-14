<?php

namespace App\Services;

use App\Models\DigitalIdentity;
use App\Models\StatusHistory;
use App\Models\VerificationLog;
use App\Models\Event;
use Illuminate\Support\Str;
use Illuminate\Database\Eloquent\Collection;

class DigitalIdentityService extends TransactionalService
{
    /**
     * Issue a digital identity for a person.
     *
     * Generates:
     *  - resident_id_number  : ET-{CAT_CODE}-{YEAR}-{TYPE_CODE}-{SEQUENCE}
     *  - qr_token            : UUID
     *  - issued_at           : now()
     *  - expires_at          : now() + 5 years
     *  - issued_by           : auth()->id()
     *
     * Supported call signatures:
     *   issue($person, $residencyId, $digitalIdType)           — new membership path
     *   issue($person, $residencyId, $digitalIdType, $data)    — with extra fields
     *   issue($personId, $residencyId, $digitalIdType)         — legacy int ID
     *
     * @param  int|\App\Models\Person  $personIdOrModel
     * @param  int|null                $residencyId         residency_record_id (nullable)
     * @param  string|null             $digitalIdType       e.g. 'owner_residential', 'student_educational'
     * @param  array|null              $data                Additional fields (property_membership_id, etc.)
     * @return DigitalIdentity
     */
    public function issue($personIdOrModel, $residencyId = null, $digitalIdType = null, ?array $data = null): DigitalIdentity
    {
        return $this->executeTransaction(function () use ($personIdOrModel, $residencyId, $digitalIdType, $data) {
            $personId = $personIdOrModel instanceof \App\Models\Person
                ? $personIdOrModel->id
                : (int) $personIdOrModel;

            // ── Generate unique resident ID number ────────────────────────────
            $idNumber = $this->generateIdNumber($digitalIdType ?? 'unknown');

            // ── Generate QR token ─────────────────────────────────────────────
            $qrToken = (string) \Illuminate\Support\Str::uuid();

            // ── Build record ──────────────────────────────────────────────────
            $issuanceData = array_merge($data ?? [], [
                'person_id'            => $personId,
                'residency_record_id'  => $residencyId,
                'resident_id_number'   => $idNumber,
                'qr_token'             => $qrToken,
                'digital_id_type'      => $digitalIdType ?? 'unknown',
                'version'              => 1,
                'status'               => 'active',
                'issued_at'            => now(),
                'expires_at'           => now()->addYears(5),
                'issued_by'            => auth()->id(),
            ]);

            $digitalId = DigitalIdentity::create($issuanceData);

            StatusHistory::record(
                DigitalIdentity::class,
                $digitalId->id,
                null,
                'active',
                auth()->id(),
                'Digital ID issued'
            );

            Event::log('CREATED', DigitalIdentity::class, $digitalId->id, auth()->id());

            return $digitalId;
        });
    }

    /**
     * Generate a unique resident ID number.
     *
     * Format: ET-{CAT_CODE}-{YEAR}-{TYPE_CODE}-{SEQUENCE}
     *
     * Examples:
     *   ET-RS-2026-OW-000001   (residential owner)
     *   ET-ED-2026-ST-000042   (educational student)
     *   ET-CM-2026-EM-000007   (commercial employee)
     *   ET-GV-2026-OH-000003   (government office head)
     *
     * Category codes derived from digital_id_type string:
     *   *_residential   → RS
     *   *_educational   → ED
     *   *_commercial    → CM
     *   *_government    → GV
     *   *_healthcare    → HC
     *   *_religious     → RG
     *   *_industrial    → IN
     *   *_agricultural  → AG
     *   *_infrastructure→ IF
     *   unknown / other → XX
     *
     * Type codes (last segment before category, or extracted from type string):
     *   owner_residential    → OW
     *   student_educational  → ST
     *   teacher_educational  → TC
     *   employee_commercial  → EM
     *   principal_educational→ PR
     *   etc. — mapped below
     *
     * @param  string $digitalIdType  e.g. 'owner_residential'
     * @return string                 e.g. 'ET-RS-2026-OW-000001'
     */
    private function generateIdNumber(string $digitalIdType): string
    {
        $year = now()->format('Y');

        // ── Derive category short code ────────────────────────────────────────
        $categoryMap = [
            'residential'   => 'RS',
            'educational'   => 'ED',
            'commercial'    => 'CM',
            'government'    => 'GV',
            'healthcare'    => 'HC',
            'religious'     => 'RG',
            'industrial'    => 'IN',
            'agricultural'  => 'AG',
            'infrastructure'=> 'IF',
        ];

        $catCode = 'XX';
        foreach ($categoryMap as $keyword => $code) {
            if (str_contains($digitalIdType, $keyword)) {
                $catCode = $code;
                break;
            }
        }

        // ── Derive membership type short code ─────────────────────────────────
        $typeMap = [
            'owner_occupant'   => 'OW',
            'owner'            => 'OW',
            'tenant_primary'   => 'TP',
            'government_assigned' => 'GA',
            'spouse'           => 'SP',
            'child'            => 'CH',
            'relative'         => 'RL',
            'family_member'    => 'FM',
            'tenant'           => 'TN',
            'domestic_worker'  => 'DW',
            'caretaker'        => 'CT',
            'principal'        => 'PR',
            'director'         => 'DR',
            'administrator'    => 'AD',
            'student'          => 'ST',
            'teacher'          => 'TC',
            'staff'            => 'SF',
            'head_doctor'      => 'HD',
            'doctor'           => 'DC',
            'nurse'            => 'NR',
            'office_head'      => 'OH',
            'manager'          => 'MG',
            'operator'         => 'OP',
            'employee'         => 'EM',
            'worker'           => 'WK',
            'contractor'       => 'CO',
            'security'         => 'SC',
            'cleaner'          => 'CL',
            'member'           => 'MB',
            'technician'       => 'TK',
        ];

        // Extract the membership type portion (everything before the last underscore + category)
        // e.g. 'family_member_residential' → 'family_member'
        $typeCode = 'XX';
        // Try longest match first
        foreach ($typeMap as $keyword => $code) {
            if (str_starts_with($digitalIdType, $keyword)) {
                $typeCode = $code;
                break;
            }
        }
        // Fallback: check if any keyword appears anywhere in the string
        if ($typeCode === 'XX') {
            foreach ($typeMap as $keyword => $code) {
                if (str_contains($digitalIdType, $keyword)) {
                    $typeCode = $code;
                    break;
                }
            }
        }

        // ── Generate unique sequence number ───────────────────────────────────
        // Sequence is scoped to: same year + same catCode + same typeCode
        // This gives manageable sequence numbers per type per year.
        $prefix = "ET-{$catCode}-{$year}-{$typeCode}-";

        $lastRecord = DigitalIdentity::where('resident_id_number', 'like', $prefix . '%')
            ->orderByDesc('id')
            ->lockForUpdate()
            ->first();

        if ($lastRecord) {
            // Extract the numeric sequence from the last record
            $lastSeq = (int) substr($lastRecord->resident_id_number, strlen($prefix));
            $sequence = $lastSeq + 1;
        } else {
            $sequence = 1;
        }

        return $prefix . str_pad((string) $sequence, 6, '0', STR_PAD_LEFT);
    }

    /**
     * Legacy method name - calls issue() internally
     */
    public function issueDigitalIdentity(int $personId, array $data): DigitalIdentity
    {
        return $this->issue($personId, null, null, $data);
    }

    public function renewDigitalIdentity(DigitalIdentity $oldId, array $data): DigitalIdentity
    {
        return $this->executeTransaction(function () use ($oldId, $data) {
            $oldId = DigitalIdentity::lockForUpdate()->find($oldId->id);
            $newVersion = ($oldId->version ?? 1) + 1;

            $data['person_id'] = $oldId->person_id;
            $data['version'] = $newVersion;
            $data['status'] = 'active';
            $data['issued_at'] = now();
            $data['previous_digital_id_id'] = $oldId->id;

            $newId = DigitalIdentity::create($data);

            $oldId->update(['status' => 'expired']);

            StatusHistory::record(
                DigitalIdentity::class,
                $oldId->id,
                'active',
                'expired',
                auth()->id(),
                'Digital ID renewed'
            );

            StatusHistory::record(
                DigitalIdentity::class,
                $newId->id,
                null,
                'active',
                auth()->id(),
                'Renewed from version ' . $oldId->version
            );

            Event::log('RENEWED', DigitalIdentity::class, $newId->id, auth()->id(), [
                'previous_version' => $oldId->version,
                'new_version' => $newVersion,
            ]);

            return $newId;
        });
    }

    public function revokeDigitalIdentity(DigitalIdentity $digitalId, string $reason = null): DigitalIdentity
    {
        return $this->executeTransaction(function () use ($digitalId, $reason) {
            $digitalId = DigitalIdentity::lockForUpdate()->find($digitalId->id);
            $oldStatus = $digitalId->status;

            $digitalId->update([
                'status' => 'revoked',
                'revoked_at' => now(),
                'revoked_by' => auth()->id(),
                'revocation_reason' => $reason,
            ]);

            StatusHistory::record(
                DigitalIdentity::class,
                $digitalId->id,
                $oldStatus,
                'revoked',
                auth()->id(),
                $reason
            );

            Event::log('REVOKED', DigitalIdentity::class, $digitalId->id, auth()->id(), [
                'reason' => $reason,
            ]);

            return $digitalId;
        });
    }

    public function verifyDigitalIdentity(DigitalIdentity $digitalId, string $method, string $ipAddress = null, string $userAgent = null): bool
    {
        return $this->executeTransaction(function () use ($digitalId, $method, $ipAddress, $userAgent) {
            $digitalId = DigitalIdentity::lockForShare()->find($digitalId->id);

            if ($digitalId->status !== 'active') {
                VerificationLog::log($digitalId->id, $method, 'revoked_id_accessed', $ipAddress, $userAgent);
                return false;
            }

            if ($digitalId->expires_at && $digitalId->expires_at < now()) {
                VerificationLog::log($digitalId->id, $method, 'failed', $ipAddress, $userAgent);
                return false;
            }

            VerificationLog::log($digitalId->id, $method, 'success', $ipAddress, $userAgent);
            return true;
        });
    }

    public function getActiveDigitalIdentity(int $personId): ?DigitalIdentity
    {
        return DigitalIdentity::where('person_id', $personId)
            ->where('status', 'active')
            ->latest('version')
            ->first();
    }

    public function getDigitalIdentityHistory(int $personId): Collection
    {
        return DigitalIdentity::where('person_id', $personId)
            ->orderBy('version', 'desc')
            ->get();
    }

    public function getVerificationHistory(int $digitalIdentityId, int $limit = 50): Collection
    {
        return VerificationLog::where('digital_identity_id', $digitalIdentityId)
            ->orderBy('verified_at', 'desc')
            ->limit($limit)
            ->get();
    }
}
