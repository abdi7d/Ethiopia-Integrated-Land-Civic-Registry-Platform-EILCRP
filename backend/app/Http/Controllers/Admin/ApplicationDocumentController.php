<?php

namespace App\Http\Controllers\Admin;

use App\Enums\DocumentReviewStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\Application\ReviewDocumentRequest;
use App\Http\Resources\AdminApplicationDocumentResource;
use App\Models\ApplicationDocument;
use App\Services\DocumentReviewService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class ApplicationDocumentController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly DocumentReviewService $reviewService
    ) {}

    /**
     * Record an officer's review decision on a document.
     * Returns the updated document so the frontend can update in place.
     */
    public function review(ReviewDocumentRequest $request, ApplicationDocument $document): JsonResponse
    {
        $this->authorize('reviewDocument', $document->application);

        $document = $this->reviewService->review(
            $document,
            DocumentReviewStatus::from($request->validated('review_status')),
            $request->user(),
            $request->validated('rejection_reason'),
            $request->validated('review_note')
        );

        return $this->sendResponse(
            new AdminApplicationDocumentResource($document),
            'Document review saved successfully.'
        );
    }
}
