<?php

namespace App\Actions\DigitalIdentity;

use App\Exceptions\InvalidStatusTransitionException;
use App\Models\DigitalIdentity;
use App\Models\Event;
use App\Models\StatusHistory;
use App\Services\TransactionalService;
use Illuminate\Support\Facades\Auth;

class RenewDigitalIdAction extends TransactionalService
{
    public function execute(DigitalIdentity $previousId): DigitalIdentity
    {
        return $this->executeTransaction(function () use ($previousId) {
            // Lock previous ID
            $previousId = DigitalIdentity::lockForUpdate()->find($previousId->id);

            // Validate renewal is allowed
            if (!in_array($previousId->status, ['active', 'expired'])) {
                throw new InvalidStatusTransitionException(
                    'Can only renew active or expired digital IDs'
                );
            }

            $person = $previousId->person()->lockForUpdate()->first();

            // Revoke previous ID
            $previousId->update([
                'status' => 'expired',
                'revoked_at' => now(),
            ]);

            // Generate new QR code
            $qrCode = $this->generateQrCode($person);

            // Generate new verification token
            $verificationToken = $this->generateVerificationToken();

            // Create new digital identity
            $newId = DigitalIdentity::create([
                'person_id' => $person->id,
                'version' => $previousId->version + 1,
                'status' => 'active',
                'qr_code' => $qrCode,
                'verification_token' => $verificationToken,
                'issued_at' => now(),
                'expires_at' => now()->addYears(5),
                'previous_digital_id_id' => $previousId->id,
                'digital_id_type' => $previousId->digital_id_type,
                'residency_record_id' => $previousId->residency_record_id,
            ]);

            // Link versions
            $previousId->update(['next_digital_id_id' => $newId->id]);

            // Log status changes for previous ID
            StatusHistory::record(
                DigitalIdentity::class,
                $previousId->id,
                'active',
                'expired',
                Auth::id(),
                'Digital ID renewed'
            );

            // Log status changes for new ID
            StatusHistory::record(
                DigitalIdentity::class,
                $newId->id,
                null,
                'active',
                Auth::id(),
                'Renewed from version ' . $previousId->version
            );

            // Log event
            Event::log(
                'RENEWED',
                DigitalIdentity::class,
                $newId->id,
                Auth::id()
            );

            return $newId;
        }, $attempts = 3);
    }

    private function generateQrCode($person): string
    {
        return 'DID-' . $person->national_id . '-' . now()->timestamp . '-' . uniqid();
    }

    private function generateVerificationToken(): string
    {
        return bin2hex(random_bytes(16));
    }
}
