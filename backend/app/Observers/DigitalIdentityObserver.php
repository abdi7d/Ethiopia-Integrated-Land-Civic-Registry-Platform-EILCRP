<?php

namespace App\Observers;

use App\Models\DigitalIdentity;
use App\Services\QrCodeService;

class DigitalIdentityObserver
{
    protected QrCodeService $qrCodeService;

    public function __construct(QrCodeService $qrCodeService)
    {
        $this->qrCodeService = $qrCodeService;
    }

    /**
     * Handle the DigitalIdentity "created" event.
     * Generate QR code when a new digital identity is created.
     */
    public function created(DigitalIdentity $identity): void
    {
        try {
            // Generate QR code from qr_token
            $qrImagePath = $this->qrCodeService->generateQrCode($identity);
            
            // Update the digital identity with the QR code path
            // Use updateQuietly to avoid triggering the observer again
            $identity->updateQuietly([
                'qr_image_path' => $qrImagePath,
            ]);
        } catch (\Exception $e) {
            // Log the error but don't fail the digital identity creation
            \Log::error('Failed to generate QR code for digital identity ' . $identity->id . ': ' . $e->getMessage());
        }
    }

    /**
     * Handle the DigitalIdentity "updated" event.
     * Regenerate QR code if qr_token changes.
     */
    public function updated(DigitalIdentity $identity): void
    {
        // If qr_token was changed, regenerate QR code
        if ($identity->isDirty('qr_token')) {
            try {
                $qrImagePath = $this->qrCodeService->regenerateQrCode($identity);
                $identity->updateQuietly([
                    'qr_image_path' => $qrImagePath,
                ]);
            } catch (\Exception $e) {
                \Log::error('Failed to regenerate QR code for digital identity ' . $identity->id . ': ' . $e->getMessage());
            }
        }
    }

    /**
     * Handle the DigitalIdentity "deleted" event.
     * Clean up QR code when digital identity is deleted.
     */
    public function deleted(DigitalIdentity $identity): void
    {
        if ($identity->qr_image_path) {
            $this->qrCodeService->deleteQrCode($identity->qr_image_path);
        }
    }
}
