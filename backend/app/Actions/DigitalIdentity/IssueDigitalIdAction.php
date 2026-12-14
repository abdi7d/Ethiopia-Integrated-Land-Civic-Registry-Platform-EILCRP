<?php

namespace App\Actions\DigitalIdentity;

use App\Models\DigitalIdentity;
use App\Models\Event;
use App\Models\Person;
use App\Models\StatusHistory;
use App\Services\TransactionalService;
use Illuminate\Support\Facades\Auth;

class IssueDigitalIdAction extends TransactionalService
{
    public function execute(Person $person, array $data = []): DigitalIdentity
    {
        return $this->executeTransaction(function () use ($person, $data) {
            // Lock person
            $person = Person::lockForUpdate()->find($person->id);

            // Generate QR code
            $qrCode = $this->generateQrCode($person);

            // Generate verification token
            $verificationToken = $this->generateVerificationToken();

            // Create digital identity
            $digitalId = DigitalIdentity::create([
                'person_id' => $person->id,
                'version' => $this->getNextVersion($person->id),
                'status' => 'active',
                'qr_code' => $qrCode,
                'verification_token' => $verificationToken,
                'issued_at' => now(),
                'expires_at' => now()->addYears(5),
                'digital_id_type' => $data['digital_id_type'] ?? 'residential',
                'residency_record_id' => $data['residency_record_id'] ?? null,
            ]);

            // Update person status
            if ($person->status === 'pending') {
                $person->update(['status' => 'active']);

                StatusHistory::record(
                    Person::class,
                    $person->id,
                    'pending',
                    'active',
                    Auth::id(),
                    'Digital ID issued'
                );
            }

            // Log event
            Event::log(
                'CREATED',
                DigitalIdentity::class,
                $digitalId->id,
                Auth::id()
            );

            // Create status history
            StatusHistory::record(
                DigitalIdentity::class,
                $digitalId->id,
                null,
                'active',
                Auth::id(),
                'Digital ID issued'
            );

            return $digitalId;
        }, $attempts = 3);
    }

    private function generateQrCode(Person $person): string
    {
        // Generate unique QR code data
        return 'DID-' . $person->national_id . '-' . now()->timestamp . '-' . uniqid();
    }

    private function generateVerificationToken(): string
    {
        return bin2hex(random_bytes(16));
    }

    private function getNextVersion(int $personId): int
    {
        return DigitalIdentity::where('person_id', $personId)
            ->max('version') + 1;
    }
}
