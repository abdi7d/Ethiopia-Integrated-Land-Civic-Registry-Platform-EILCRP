<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Service;
use App\Models\ServiceIntakeField;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ServiceIntakeFieldController extends Controller
{
    use ApiResponse;

    /**
     * List all intake fields for a service, ordered by sort_order.
     */
    public function index(Service $service): JsonResponse
    {
        $fields = $service->intakeFields()->orderBy('sort_order')->get();

        return $this->sendResponse($fields, 'Intake fields retrieved successfully');
    }

    /**
     * Add a new intake field to a service.
     */
    public function store(Request $request, Service $service): JsonResponse
    {
        $validated = $request->validate([
            'field_key'          => [
                'required', 'string', 'max:100',
                'regex:/^[a-z][a-z0-9_]*$/',
                Rule::unique('service_intake_fields')->where('service_id', $service->id),
            ],
            'label'              => 'required|string|max:255',
            'field_type'         => 'required|in:text,textarea,number,date,select,checkbox,file,image,photo',
            'placeholder'        => 'nullable|string|max:255',
            'help_text'          => 'nullable|string',
            'is_required'        => 'boolean',
            'sort_order'         => 'nullable|integer|min:0',
            'options'            => 'nullable|array',
            'options.*'          => 'string|max:255',
            'validation_rules'   => 'nullable|array',
            'allowed_file_types' => 'nullable|array',
            'allowed_file_types.*' => 'string|max:20',
            'max_file_size_kb'   => 'nullable|integer|min:1',
        ]);

        // Auto-assign sort_order if not provided
        if (! isset($validated['sort_order'])) {
            $validated['sort_order'] = $service->intakeFields()->max('sort_order') + 1 ?? 0;
        }

        $field = $service->intakeFields()->create($validated);

        return $this->sendResponse($field, 'Intake field created successfully', 201);
    }

    /**
     * Update an intake field.
     */
    public function update(Request $request, Service $service, ServiceIntakeField $intakeField): JsonResponse
    {
        $this->authorizeField($service, $intakeField);

        $validated = $request->validate([
            'field_key'          => [
                'sometimes', 'string', 'max:100',
                'regex:/^[a-z][a-z0-9_]*$/',
                Rule::unique('service_intake_fields')
                    ->where('service_id', $service->id)
                    ->ignore($intakeField->id),
            ],
            'label'              => 'sometimes|string|max:255',
            'field_type'         => 'sometimes|in:text,textarea,number,date,select,checkbox,file,image,photo',
            'placeholder'        => 'nullable|string|max:255',
            'help_text'          => 'nullable|string',
            'is_required'        => 'boolean',
            'sort_order'         => 'nullable|integer|min:0',
            'options'            => 'nullable|array',
            'options.*'          => 'string|max:255',
            'validation_rules'   => 'nullable|array',
            'allowed_file_types' => 'nullable|array',
            'allowed_file_types.*' => 'string|max:20',
            'max_file_size_kb'   => 'nullable|integer|min:1',
        ]);

        $intakeField->update($validated);

        return $this->sendResponse($intakeField->fresh(), 'Intake field updated successfully');
    }

    /**
     * Delete an intake field.
     */
    public function destroy(Service $service, ServiceIntakeField $intakeField): JsonResponse
    {
        $this->authorizeField($service, $intakeField);
        $intakeField->delete();

        return $this->sendResponse(null, 'Intake field deleted successfully');
    }

    /**
     * Bulk reorder intake fields.
     * Accepts: [{ id: 1, sort_order: 0 }, { id: 2, sort_order: 1 }, ...]
     */
    public function reorder(Request $request, Service $service): JsonResponse
    {
        $validated = $request->validate([
            'fields'             => 'required|array',
            'fields.*.id'        => 'required|integer',
            'fields.*.sort_order' => 'required|integer|min:0',
        ]);

        DB::transaction(function () use ($validated, $service) {
            foreach ($validated['fields'] as $item) {
                ServiceIntakeField::where('id', $item['id'])
                    ->where('service_id', $service->id)
                    ->update(['sort_order' => $item['sort_order']]);
            }
        });

        $fields = $service->intakeFields()->orderBy('sort_order')->get();

        return $this->sendResponse($fields, 'Fields reordered successfully');
    }

    private function authorizeField(Service $service, ServiceIntakeField $field): void
    {
        if ($field->service_id !== $service->id) {
            abort(404, 'Field not found for this service.');
        }
    }
}
