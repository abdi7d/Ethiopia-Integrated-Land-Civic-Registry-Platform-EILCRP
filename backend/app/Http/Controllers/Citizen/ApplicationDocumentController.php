<?php

namespace App\Http\Controllers\Citizen;

use App\Http\Controllers\Controller;
use App\Http\Requests\Citizen\ReuploadDocumentRequest;
use App\Http\Resources\ApplicationDocumentResource;
use App\Models\Application;
use App\Models\ApplicationDocument;
use App\Models\ApplicationStep;
use App\Models\Document;
use App\Services\FileUploadService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ApplicationDocumentController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly FileUploadService $fileUploadService
    ) {}

    /**
     * Citizen uploads a document for a specific step.
     * Only allowed when the step status is awaiting_citizen.
     *
     * POST /citizen/applications/{application}/steps/{step}/documents
     */
    public function store(Request $request, Application $application, ApplicationStep $step): JsonResponse
    {
        $this->authorize('view', $application);

        if ($step->application_id !== $application->id) {
            return $this->sendError('Step not found for this application.', [], 404);
        }

        // Only allow uploads when step is awaiting_citizen
        // The officer must explicitly request action before the citizen can upload
        if ($step->status->value !== 'awaiting_citizen') {
            return $this->sendError(
                'Documents can only be uploaded when the officer has requested your action on this step.',
                [],
                422
            );
        }

        $validated = $request->validate([
            'document_id' => 'required|integer|exists:documents,id',
            'file'        => 'required|file|max:10240',
        ]);

        $document = Document::findOrFail($validated['document_id']);

        $step->load('serviceStep.documents');
        $stepDoc      = $step->serviceStep->documents->firstWhere('id', $document->id);
        $allowedTypes = $stepDoc?->pivot->allowed_file_types ?? $document->allowed_file_types ?? [];
        $allowedMimes = $this->extensionsToMimes($allowedTypes);

        $file = $request->file('file');
        $meta = $this->fileUploadService->storeDocumentFile($file, 'local', $allowedMimes);

        // Update existing record or create new one
        $existing = ApplicationDocument::where('application_id', $application->id)
            ->where('document_id', $document->id)
            ->where('application_step_id', $step->id)
            ->first();

        if ($existing) {
            $this->fileUploadService->delete($existing->storage_disk, $existing->file_path);
            $existing->update([
                'storage_disk'      => $meta['storage_disk'],
                'file_path'         => $meta['file_path'],
                'original_filename' => $meta['original_filename'],
                'mime_type'         => $meta['mime_type'],
                'file_size_bytes'   => $meta['file_size_bytes'],
                'review_status'     => \App\Enums\DocumentReviewStatus::Pending,
                'rejection_reason'  => null,
                'review_note'       => null,
                'reviewed_by'       => null,
                'reviewed_at'       => null,
            ]);
            $appDoc = $existing;
        } else {
            $appDoc = ApplicationDocument::create([
                'application_id'      => $application->id,
                'document_id'         => $document->id,
                'application_step_id' => $step->id,
                'storage_disk'        => $meta['storage_disk'],
                'file_path'           => $meta['file_path'],
                'original_filename'   => $meta['original_filename'],
                'mime_type'           => $meta['mime_type'],
                'file_size_bytes'     => $meta['file_size_bytes'],
                'review_status'       => \App\Enums\DocumentReviewStatus::Pending,
            ]);
        }

        $appDoc->load('document');

        return $this->sendResponse(
            new ApplicationDocumentResource($appDoc),
            'Document uploaded successfully.',
            201
        );
    }

    /**
     * Citizen re-uploads a document that was marked requires_reupload.
     *
     * PUT /citizen/application-documents/{document}/reupload
     */
    public function update(ReuploadDocumentRequest $request, ApplicationDocument $document): JsonResponse
    {
        $this->authorize('reuploadDocument', $document);

        $file = $request->file('file');

        $document->load(['document', 'applicationStep.serviceStep.documents']);
        $originalDoc = $document->document;
        $stepDoc     = null;

        if ($document->applicationStep && $document->applicationStep->serviceStep) {
            $stepDoc = $document->applicationStep->serviceStep->documents
                ->firstWhere('id', $document->document_id);
        }

        $allowedTypes = ($stepDoc?->pivot->allowed_file_types)
            ?? $originalDoc?->allowed_file_types
            ?? [];

        $allowedMimes = $this->extensionsToMimes($allowedTypes);
        $meta         = $this->fileUploadService->storeDocumentFile($file, 'local', $allowedMimes);

        $this->fileUploadService->delete($document->storage_disk, $document->file_path);

        $document->update([
            'storage_disk'      => $meta['storage_disk'],
            'file_path'         => $meta['file_path'],
            'original_filename' => $meta['original_filename'],
            'mime_type'         => $meta['mime_type'],
            'file_size_bytes'   => $meta['file_size_bytes'],
            'review_status'     => \App\Enums\DocumentReviewStatus::Pending,
            'rejection_reason'  => null,
            'review_note'       => null,
            'reviewed_by'       => null,
            'reviewed_at'       => null,
        ]);

        $document->load('document');

        return $this->sendResponse(
            new ApplicationDocumentResource($document),
            'Document re-uploaded successfully.'
        );
    }

    private function extensionsToMimes(array $extensions): array
    {
        $map = [
            'pdf'  => 'application/pdf',
            'jpg'  => 'image/jpeg',
            'jpeg' => 'image/jpeg',
            'png'  => 'image/png',
            'gif'  => 'image/gif',
            'webp' => 'image/webp',
            'doc'  => 'application/msword',
            'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'txt'  => 'text/plain',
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
