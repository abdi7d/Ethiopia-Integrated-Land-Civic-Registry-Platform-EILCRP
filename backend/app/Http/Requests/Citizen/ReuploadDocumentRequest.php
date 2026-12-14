<?php

namespace App\Http\Requests\Citizen;

use App\Enums\DocumentReviewStatus;
use App\Models\ApplicationDocument;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Contracts\Validation\Validator;

class ReuploadDocumentRequest extends FormRequest
{
    /**
     * Authorize the request.
     *
     * Two conditions must both be true:
     *  1. The authenticated citizen owns the application this document belongs to.
     *  2. The document's review_status is `requires_reupload` — only documents
     *     explicitly flagged by an officer may be re-uploaded.
     */
    public function authorize(): bool
    {
        /** @var ApplicationDocument|null $document */
        $document = $this->route('document');

        if (! $document) {
            return false;
        }

        // Ensure the application relationship is loaded
        $document->loadMissing('application');

        if (! $document->application) {
            return false;
        }

        // Citizen must own the application
        if ((int) auth()->id() !== (int) $document->application->user_id) {
            return false;
        }

        // Document must be in requires_reupload status
        // Refresh to ensure the cast is applied correctly
        $reviewStatus = $document->fresh()?->review_status ?? $document->review_status;
        return $reviewStatus === DocumentReviewStatus::RequiresReupload;
    }

    /**
     * Build validation rules dynamically from the document's step-level
     * or document-level constraints.
     */
    public function rules(): array
    {
        /** @var ApplicationDocument $document */
        $document = $this->route('document');

        $rules = ['required', 'file'];

        if ($document) {
            // Load the original document definition with step pivot data
            $document->loadMissing(['document', 'applicationStep.serviceStep.documents']);

            $allowedTypes = $this->resolvedAllowedTypes($document);
            $maxKb        = $this->resolvedMaxKb($document);

            if (! empty($allowedTypes)) {
                $rules[] = 'mimes:' . implode(',', $allowedTypes);
            }

            if ($maxKb) {
                $rules[] = "max:{$maxKb}";
            }
        }

        return ['file' => $rules];
    }

    /**
     * After standard validation passes, perform server-side MIME type detection
     * using PHP's finfo (via UploadedFile::getMimeType()) which reads the actual
     * file bytes — not the extension. This prevents a PHP file renamed to .jpg
     * from bypassing the mimes: rule.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v) {
            $file = $this->file('file');

            // Only run MIME check if the file passed basic validation
            if (! $file || $v->errors()->has('file')) {
                return;
            }

            $resolvedMimes = $this->resolvedMimeTypes();

            // If no MIME restrictions are configured, skip the check
            if (empty($resolvedMimes)) {
                return;
            }

            $detected = $file->getMimeType();

            if (! in_array($detected, $resolvedMimes, true)) {
                $v->errors()->add(
                    'file',
                    "The file type is not allowed. Detected: {$detected}. " .
                    'Allowed types: ' . implode(', ', $resolvedMimes) . '.'
                );
            }
        });
    }

    public function messages(): array
    {
        return [
            'file.required' => 'Please select a file to upload.',
            'file.file'     => 'The uploaded item must be a valid file.',
            'file.mimes'    => 'The file type is not allowed for this document.',
            'file.max'      => 'The file exceeds the maximum allowed size.',
        ];
    }

    // ─── Private helpers ──────────────────────────────────────────────────────

    /**
     * Resolve the allowed file extensions from step pivot or document defaults.
     * Returns an array of lowercase extensions, e.g. ['pdf', 'jpg', 'png'].
     */
    private function resolvedAllowedTypes(ApplicationDocument $document): array
    {
        $originalDoc = $document->document;
        $stepDoc     = $this->findStepDocument($document);

        return ($stepDoc?->pivot->allowed_file_types)
            ?? $originalDoc?->allowed_file_types
            ?? [];
    }

    /**
     * Resolve the max file size in KB from step pivot or document defaults.
     */
    private function resolvedMaxKb(ApplicationDocument $document): ?int
    {
        $originalDoc = $document->document;
        $stepDoc     = $this->findStepDocument($document);

        return ($stepDoc?->pivot->max_file_size_kb)
            ?? $originalDoc?->max_file_size_kb
            ?? null;
    }

    /**
     * Convert allowed file extensions to their corresponding MIME types
     * for use with getMimeType() server-side detection.
     *
     * This map covers the most common document and image types used in
     * government service applications.
     */
    private function resolvedMimeTypes(): array
    {
        /** @var ApplicationDocument $document */
        $document = $this->route('document');

        if (! $document) {
            return [];
        }

        $allowedTypes = $this->resolvedAllowedTypes($document);

        if (empty($allowedTypes)) {
            return [];
        }

        $mimeMap = [
            'pdf'  => 'application/pdf',
            'jpg'  => 'image/jpeg',
            'jpeg' => 'image/jpeg',
            'png'  => 'image/png',
            'gif'  => 'image/gif',
            'webp' => 'image/webp',
            'bmp'  => 'image/bmp',
            'tiff' => 'image/tiff',
            'tif'  => 'image/tiff',
            'doc'  => 'application/msword',
            'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'xls'  => 'application/vnd.ms-excel',
            'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'txt'  => 'text/plain',
            'csv'  => 'text/csv',
            'zip'  => 'application/zip',
        ];

        return array_values(array_filter(
            array_map(
                fn (string $ext) => $mimeMap[strtolower($ext)] ?? null,
                $allowedTypes
            )
        ));
    }

    /**
     * Find the step_documents pivot record for this document on its step.
     * Returns null if the document is not linked to a step or the step has
     * no document definitions.
     */
    private function findStepDocument(ApplicationDocument $document): ?object
    {
        if (! $document->applicationStep?->serviceStep) {
            return null;
        }

        return $document->applicationStep->serviceStep->documents
            ->firstWhere('id', $document->document_id);
    }
}
