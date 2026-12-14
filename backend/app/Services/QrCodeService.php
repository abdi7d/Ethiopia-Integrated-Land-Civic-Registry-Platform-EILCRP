<?php

namespace App\Services;

use App\Models\DigitalIdentity;
use App\Models\Property;
use SimpleSoftwareIO\QrCode\Facades\QrCode;
use Illuminate\Support\Facades\Storage;
use Exception;

class QrCodeService
{
    /**
     * Generate and store QR code for any model with a qr_token (Property or DigitalIdentity).
     */
    public function generate(object $model): string
    {
        $token = $model->qr_token ?? null;
        if (! $token) {
            throw new Exception('Model has no qr_token');
        }

        try {
            $qrCode = QrCode::format('svg')
                ->errorCorrection('H')
                ->size(300)
                ->generate($token);

            $prefix = $model instanceof Property ? 'properties' : 'digital-ids';
            $directory = "{$prefix}/qr-codes";

            if (! Storage::disk('public')->exists($directory)) {
                Storage::disk('public')->makeDirectory($directory, 0755, true);
            }

            $filename = sprintf('qr-%d-%s.svg', $model->id, now()->timestamp);
            $path = "{$directory}/{$filename}";
            Storage::disk('public')->put($path, $qrCode);

            return $path;
        } catch (Exception $e) {
            throw new Exception('Failed to generate QR code: ' . $e->getMessage());
        }
    }

    /**
     * Generate and store QR code for a digital identity.
     */
    public function generateQrCode(DigitalIdentity $identity): string
    {
        return $this->generate($identity);
    }

    /**
     * Regenerate QR code for an existing model.
     */
    public function regenerateQrCode(object $model): string
    {
        if (isset($model->qr_image_path) && $model->qr_image_path) {
            $this->deleteQrCode($model->qr_image_path);
        }

        return $this->generate($model);
    }

    /**
     * Delete a QR code image from storage.
     */
    public function deleteQrCode(?string $path): bool
    {
        if (! $path) return false;
        try {
            $cleanPath = str_replace('public/', '', $path);
            if (Storage::disk('public')->exists($cleanPath)) {
                Storage::disk('public')->delete($cleanPath);
                return true;
            }
            return false;
        } catch (Exception $e) {
            \Log::warning('Failed to delete QR code: ' . $e->getMessage());
            return false;
        }
    }

    /**
     * Get full public URL for a model's QR code. Generates on demand if needed.
     */
    public function imageUrl(object $model): ?string
    {
        // QR is strictly for active / verified properties or digital identities
        if ($model instanceof Property) {
            $statusVal = $model->status instanceof \BackedEnum ? $model->status->value : (string)$model->status;
            if ($statusVal !== 'active') {
                return null;
            }
        }

        if (! empty($model->qr_image_path)) {
            $cleanPath = str_replace('public/', '', $model->qr_image_path);
            if (Storage::disk('public')->exists($cleanPath)) {
                return asset('storage/' . $cleanPath);
            }
        }

        if (! empty($model->qr_token)) {
            try {
                $path = $this->generate($model);
                if ($model instanceof \Illuminate\Database\Eloquent\Model) {
                    $model->qr_image_path = $path;
                    $model->saveQuietly();
                }
                return asset('storage/' . $path);
            } catch (\Throwable $e) {
                \Log::error('Auto QR generation failed: ' . $e->getMessage());
            }
        }

        return null;
    }

    /**
     * Get the full URL to a QR code path.
     */
    public function getQrCodeUrl(string $path): string
    {
        $cleanPath = str_replace('public/', '', $path);
        return asset('storage/' . $cleanPath);
    }
}
