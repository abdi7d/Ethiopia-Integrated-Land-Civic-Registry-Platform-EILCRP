<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\Application\StoreApplicationNoteRequest;
use App\Http\Resources\ApplicationNoteResource;
use App\Models\Application;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class ApplicationNoteController extends Controller
{
    use ApiResponse;

    /**
     * Add an internal note to an application.
     * Returns the newly created note.
     */
    public function store(StoreApplicationNoteRequest $request, Application $application): JsonResponse
    {
        $this->authorize('addNote', $application);

        $note = $application->notes()->create([
            'created_by'            => $request->user()->id,
            'note'                  => $request->validated('note'),
            'is_visible_to_citizen' => $request->validated('is_visible_to_citizen', false),
        ]);

        $note->load('createdBy');

        return $this->sendResponse(
            new ApplicationNoteResource($note),
            'Note added successfully.',
            201
        );
    }
}
