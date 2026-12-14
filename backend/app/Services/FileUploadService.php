<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class FileUploadService
{
    /**
     * Store an intake field file upload.
     *
     * Path pattern: intake-uploads/{year}/{month}/{uuid}.{ext}
     *
     * SECURITY: Always uses server-side getMimeType() — never trusts the
     * client-supplied Content-Type. A user can rename a .php file to .jpg;
     * getMimeType() will detect the real type.
     *
     * @param  string[] $allowedMimes  Allowed MIME types, e.g. ['image/jpeg', 'application/pdf']
     * @return array{storage_disk: string, file_path: string, original_filename: string, mime_type: string, file_size_bytes: int}
     *
     * @throws \InvalidArgumentException if the detected MIME type is not in $allowedMimes
     */
    public function storeIntakeFile(
        UploadedFile $file,
        string $disk = 'local',
        array $allowedMimes = []
    ): array {
        $this->validateMime($file, $allowedMimes);

        $path = $this->buildPath('intake-uploads', $file);
        Storage::disk($disk)->putFileAs(dirname($path), $file, basename($path));

        return $this->buildMeta($disk, $path, $file);
    }

    /**
     * Store an application document file upload.
     *
     * Path pattern: application-docs/{year}/{month}/{uuid}.{ext}
     *
     * @param  string[] $allowedMimes  Allowed MIME types
     * @return array{storage_disk: string, file_path: string, original_filename: string, mime_type: string, file_size_bytes: int}
     *
     * @throws \InvalidArgumentException if the detected MIME type is not in $allowedMimes
     */
    public function storeDocumentFile(
        UploadedFile $file,
        string $disk = 'local',
        array $allowedMimes = []
    ): array {
        $this->validateMime($file, $allowedMimes);

        $path = $this->buildPath('application-docs', $file);
        Storage::disk($disk)->putFileAs(dirname($path), $file, basename($path));

        return $this->buildMeta($disk, $path, $file);
    }

    /**
     * Delete a file from storage. Safe to call with null (no-op).
     */
    public function delete(string $disk, string $filePath): void
    {
        if (Storage::disk($disk)->exists($filePath)) {
            Storage::disk($disk)->delete($filePath);
        }
    }

    // ─── Private helpers ─────────────────────────────────────────────────────

    /**
     * Validate the server-detected MIME type against the allowed list.
     * If $allowedMimes is empty, all types are accepted.
     *
     * @throws \InvalidArgumentException
     */
    private function validateMime(UploadedFile $file, array $allowedMimes): void
    {
        if (empty($allowedMimes)) {
            return;
        }

        // Server-side detection — cannot be spoofed by renaming the file
        $detectedMime = $file->getMimeType();

        if (! in_array($detectedMime, $allowedMimes, true)) {
            throw new \InvalidArgumentException(
                sprintf(
                    'File type "%s" is not allowed. Allowed types: %s.',
                    $detectedMime,
                    implode(', ', $allowedMimes)
                )
            );
        }
    }

    /**
     * Build a UUID-based storage path.
     * e.g. intake-uploads/2026/04/550e8400-e29b-41d4-a716-446655440000.pdf
     */
    private function buildPath(string $prefix, UploadedFile $file): string
    {
        $year  = now()->format('Y');
        $month = now()->format('m');
        $uuid  = Str::uuid()->toString();
        $ext   = $file->getClientOriginalExtension() ?: 'bin';

        return "{$prefix}/{$year}/{$month}/{$uuid}.{$ext}";
    }

    /**
     * Build the metadata array returned to callers.
     *
     * @return array{storage_disk: string, file_path: string, original_filename: string, mime_type: string, file_size_bytes: int}
     */
    private function buildMeta(string $disk, string $path, UploadedFile $file): array
    {
        return [
            'storage_disk'      => $disk,
            'file_path'         => $path,
            'original_filename' => $file->getClientOriginalName(),
            'mime_type'         => $file->getMimeType(),
            'file_size_bytes'   => $file->getSize(),
        ];
    }
}
