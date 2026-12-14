<?php

namespace App\Services;

use App\Enums\ApplicationStatus;
use App\Events\ApplicationSubmitted;
use App\Models\Application;
use App\Models\ApplicationDocument;
use App\Models\ApplicationFieldValue;
use App\Models\ApplicationNotification;
use App\Models\ApplicationStatusLog;
use App\Models\ApplicationStep;
use App\Models\Service;
use App\Models\ServiceIntakeField;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ApplicationSubmissionService
{
    public function __construct(
        private readonly FileUploadService $fileUploadService
    ) {}

    /**
     * Atomically create an application and all related records.
     *
     * Everything — the application row, all field values, all steps, all
     * step-1 documents, the first status log, and the submission notification —
     * is created inside a single DB transaction. If anything fails, the
     * transaction rolls back and every file already written to disk is deleted.
     *
     * @throws \Throwable re-throws any exception after cleanup
     */
    public function submit(
        Service $service,
        User $user,
        array $validatedData,
        Request $request
    ): Application {
        // Track every file stored so we can clean up on failure
        $storedFiles = [];

        try {
            $application = DB::transaction(function () use (
                $service, $user, $validatedData, $request, &$storedFiles
            ) {
                // ── 1. Create the application row ─────────────────────────────
                $application = Application::create([
                    'service_id'                    => $service->id,
                    'user_id'                       => $user->id,
                    'service_version_at_submission' => $service->version,
                    'status'                        => ApplicationStatus::Submitted,
                    'submitted_at'                  => now(),
                    'due_at'                        => now()->addDays($service->days_max ?? 10),
                ]);

                // ── 2. Persist intake field values ────────────────────────────
                $intakeFieldData = $validatedData['intake_fields'] ?? [];

                $intakeFields = $service->intakeFields()->get()->keyBy('field_key');

                foreach ($intakeFields as $fieldKey => $field) {
                    $value = $intakeFieldData[$fieldKey] ?? null;

                    if ($field->isFileType() && $value !== null) {
                        // Server-side MIME validation + storage
                        $allowedMimes = $this->extensionsToMimes($field->allowed_file_types ?? []);
                        $meta         = $this->fileUploadService->storeIntakeFile($value, 'local', $allowedMimes);
                        $storedFiles[] = ['disk' => $meta['storage_disk'], 'path' => $meta['file_path']];

                        ApplicationFieldValue::create([
                            'application_id'    => $application->id,
                            'intake_field_id'   => $field->id,
                            'storage_disk'      => $meta['storage_disk'],
                            'file_path'         => $meta['file_path'],
                            'original_filename' => $meta['original_filename'],
                            'mime_type'         => $meta['mime_type'],
                            'file_size_bytes'   => $meta['file_size_bytes'],
                        ]);
                    } else {
                        ApplicationFieldValue::create([
                            'application_id'  => $application->id,
                            'intake_field_id' => $field->id,
                            'value_text'      => $value !== null ? (string) $value : null,
                        ]);
                    }
                }

                // ── 3. Create one ApplicationStep per ServiceStep ─────────────
                $serviceSteps = $service->steps()->orderBy('step_order')->get();
                $firstAppStep = null;

                foreach ($serviceSteps as $serviceStep) {
                    $appStep = ApplicationStep::create([
                        'application_id'  => $application->id,
                        'service_step_id' => $serviceStep->id,
                        'status'          => \App\Enums\ApplicationStepStatus::Pending,
                    ]);

                    if ($firstAppStep === null) {
                        $firstAppStep = $appStep;
                    }
                }

                // ── 4. Store step-1 documents ─────────────────────────────────
                if ($firstAppStep !== null) {
                    $stepDocumentData = $validatedData['step_documents'] ?? [];

                    // Load step-1 documents with pivot data
                    $step1ServiceStep = $serviceSteps->first();
                    if ($step1ServiceStep) {
                        $step1ServiceStep->load('documents');

                        foreach ($step1ServiceStep->documents as $document) {
                            $uploadedFile = $stepDocumentData[$document->id] ?? null;

                            if ($uploadedFile === null) {
                                continue; // Optional document not provided
                            }

                            $allowedMimes = $this->extensionsToMimes(
                                $document->pivot->allowed_file_types
                                ?? $document->allowed_file_types
                                ?? []
                            );

                            $meta = $this->fileUploadService->storeDocumentFile(
                                $uploadedFile,
                                'local',
                                $allowedMimes
                            );
                            $storedFiles[] = ['disk' => $meta['storage_disk'], 'path' => $meta['file_path']];

                            ApplicationDocument::create([
                                'application_id'      => $application->id,
                                'document_id'         => $document->id,
                                'application_step_id' => $firstAppStep->id,
                                'storage_disk'        => $meta['storage_disk'],
                                'file_path'           => $meta['file_path'],
                                'original_filename'   => $meta['original_filename'],
                                'mime_type'           => $meta['mime_type'],
                                'file_size_bytes'     => $meta['file_size_bytes'],
                                'review_status'       => \App\Enums\DocumentReviewStatus::Pending,
                            ]);
                        }
                    }

                    // ── 5. Set current_step_id to step-1 service step ────────────
                    $application->update(['current_step_id' => $firstAppStep->service_step_id]);
                }

                // ── 6. Write the first status log entry ───────────────────────
                ApplicationStatusLog::create([
                    'application_id' => $application->id,
                    'changed_by'     => $user->id,
                    'old_status'     => null,
                    'new_status'     => ApplicationStatus::Submitted->value,
                    'note'           => 'Application submitted by citizen.',
                    'ip_address'     => $request->ip(),
                    'user_agent'     => $request->userAgent(),
                    'created_at'     => now(),
                ]);

                // ── 7. Create submission notification ─────────────────────────
                ApplicationNotification::create([
                    'application_id' => $application->id,
                    'user_id'        => $user->id,
                    'channel'        => 'in_app',
                    'event_type'     => 'application_submitted',
                    'message'        => "Your application {$application->reference_no} has been submitted successfully.",
                    'is_sent'        => false,
                ]);

                return $application;
            });

            // ── 8. Fire event outside transaction (non-blocking) ──────────────
            event(new ApplicationSubmitted($application));

            return $application;

        } catch (\Throwable $e) {
            // Clean up any files stored before the failure
            foreach ($storedFiles as $file) {
                $this->fileUploadService->delete($file['disk'], $file['path']);
            }

            throw $e;
        }
    }

    /**
     * Convert file extension list to MIME types for server-side validation.
     * e.g. ['pdf', 'jpg'] → ['application/pdf', 'image/jpeg']
     *
     * @param  string[] $extensions
     * @return string[]
     */
    private function extensionsToMimes(array $extensions): array
    {
        if (empty($extensions)) {
            return [];
        }

        $map = [
            'pdf'  => 'application/pdf',
            'jpg'  => 'image/jpeg',
            'jpeg' => 'image/jpeg',
            'png'  => 'image/png',
            'gif'  => 'image/gif',
            'webp' => 'image/webp',
            'doc'  => 'application/msword',
            'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'xls'  => 'application/vnd.ms-excel',
            'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'txt'  => 'text/plain',
            'csv'  => 'text/csv',
            'zip'  => 'application/zip',
        ];

        $mimes = [];
        foreach ($extensions as $ext) {
            $ext = strtolower(trim($ext));
            if (isset($map[$ext])) {
                $mimes[] = $map[$ext];
            }
        }

        return array_unique($mimes);
    }
}
