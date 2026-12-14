<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\Document\StoreDocumentRequest;
use App\Http\Requests\Admin\Document\UpdateDocumentRequest;
use App\Http\Resources\DocumentResource;
use App\Models\Document;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class DocumentController extends Controller
{
    use ApiResponse;

    /**
     * List documents with search, filter, sort, and pagination.
     *
     * Query params:
     *   ?search=national          — filter by name or code (LIKE)
     *   ?status=active|inactive   — filter by is_active
     *   ?uploadable=true|false    — filter by is_uploadable
     *   ?sort=name|code|created_at
     *   ?direction=asc|desc
     *   ?page=1                   — page number (default: 1)
     *   ?per_page=15              — items per page (default: 15, max: 100)
     *
     * NOTE: When used by the step wizard search component, pass ?per_page=50
     * to get enough results for the dropdown without full pagination UI.
     */
    public function index(): JsonResponse
    {
        $query = Document::query();

        if ($search = request('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                  ->orWhere('code', 'like', '%' . $search . '%');
            });
        }

        if ($status = request('status')) {
            if ($status === 'active') {
                $query->where('is_active', true);
            } elseif ($status === 'inactive') {
                $query->where('is_active', false);
            }
        }

        if (request()->has('uploadable')) {
            $query->where('is_uploadable', filter_var(request('uploadable'), FILTER_VALIDATE_BOOLEAN));
        }

        $sortField     = in_array(request('sort'), ['name', 'code', 'created_at'])
            ? request('sort') : 'name';
        $sortDirection = request('direction') === 'desc' ? 'desc' : 'asc';

        $perPage   = min((int) request('per_page', 15), 100);
        $paginator = $query->orderBy($sortField, $sortDirection)->paginate($perPage);

        return $this->sendPaginated(
            $paginator,
            DocumentResource::collection($paginator->items()),
            'Documents retrieved successfully'
        );
    }

    /**
     * Create a new document.
     * Can be triggered from the standalone document library
     * OR from the "create new" flow inside the step wizard.
     */
    public function store(StoreDocumentRequest $request): JsonResponse
    {
        $document = Document::create($request->validated());

        return $this->sendResponse(
            new DocumentResource($document),
            'Document created successfully',
            201
        );
    }

    /**
     * Show a single document.
     */
    public function show(Document $document): JsonResponse
    {
        return $this->sendResponse(
            new DocumentResource($document),
            'Document retrieved successfully'
        );
    }

    /**
     * Update a document.
     */
    public function update(UpdateDocumentRequest $request, Document $document): JsonResponse
    {
        $document->update($request->validated());

        return $this->sendResponse(
            new DocumentResource($document),
            'Document updated successfully'
        );
    }

    /**
     * Delete a document.
     * Will fail with 422 if the document is currently attached to any step
     * (enforced by restrictOnDelete on the FK in step_documents).
     */
    public function destroy(Document $document): JsonResponse
    {
        // Check if document is in use before attempting delete
        if ($document->steps()->exists()) {
            return $this->sendError(
                'Cannot delete this document because it is attached to one or more service steps.',
                [],
                422
            );
        }

        $document->delete();

        return $this->sendResponse(
            null,
            'Document deleted successfully'
        );
    }
}
