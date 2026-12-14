<?php

namespace App\Http\Controllers\Admin\HouseRegistration;

use App\Http\Controllers\Controller;
use App\Models\JurisdictionType;
use App\Models\JurisdictionTypeRule;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class JurisdictionTypeController extends Controller
{
    use ApiResponse;

    /**
     * Display a listing of jurisdiction types and their hierarchy rules.
     */
    public function index(): JsonResponse
    {
        $types = JurisdictionType::with(['allowedParents', 'allowedChildren'])
            ->ordered()
            ->get();

        return $this->sendResponse($types, 'Jurisdiction types retrieved successfully');
    }

    /**
     * Store a newly created jurisdiction type.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code'           => 'required|string|max:50|unique:jurisdiction_types,code',
            'code_prefix'    => 'nullable|string|max:10',
            'code_padding'   => 'nullable|integer|min:1|max:6',
            'name'           => 'required|string|max:100',
            'name_om'        => 'nullable|string|max:100',
            'level'          => 'required|integer|min:1|max:20',
            'is_terminal'    => 'required|boolean',
            'icon'           => 'nullable|string|max:50',
            'color'          => 'nullable|string|max:30',
            'dot_color'      => 'nullable|string|max:30',
            'description'    => 'nullable|string',
            'is_active'      => 'nullable|boolean',
            'parent_type_ids'=> 'nullable|array',
            'parent_type_ids.*' => 'integer|exists:jurisdiction_types,id',
        ]);

        return DB::transaction(function () use ($validated) {
            $parentIds = $validated['parent_type_ids'] ?? [];
            unset($validated['parent_type_ids']);

            $type = JurisdictionType::create($validated);

            foreach ($parentIds as $parentId) {
                JurisdictionTypeRule::create([
                    'parent_type_id' => $parentId,
                    'child_type_id'  => $type->id,
                    'is_active'      => true,
                ]);
            }

            return $this->sendResponse(
                $type->load(['allowedParents', 'allowedChildren']),
                'Jurisdiction type created successfully',
                201
            );
        });
    }

    /**
     * Display the specified jurisdiction type.
     */
    public function show(JurisdictionType $jurisdictionType): JsonResponse
    {
        return $this->sendResponse(
            $jurisdictionType->load(['allowedParents', 'allowedChildren']),
            'Jurisdiction type retrieved successfully'
        );
    }

    /**
     * Update the specified jurisdiction type.
     */
    public function update(Request $request, JurisdictionType $jurisdictionType): JsonResponse
    {
        $validated = $request->validate([
            'code'           => 'sometimes|required|string|max:50|unique:jurisdiction_types,code,' . $jurisdictionType->id,
            'code_prefix'    => 'nullable|string|max:10',
            'code_padding'   => 'nullable|integer|min:1|max:6',
            'name'           => 'sometimes|required|string|max:100',
            'name_om'        => 'nullable|string|max:100',
            'level'          => 'sometimes|required|integer|min:1|max:20',
            'is_terminal'    => 'sometimes|required|boolean',
            'icon'           => 'nullable|string|max:50',
            'color'          => 'nullable|string|max:30',
            'dot_color'      => 'nullable|string|max:30',
            'description'    => 'nullable|string',
            'is_active'      => 'nullable|boolean',
            'parent_type_ids'=> 'nullable|array',
            'parent_type_ids.*' => 'integer|exists:jurisdiction_types,id',
        ]);

        return DB::transaction(function () use ($jurisdictionType, $validated) {
            $parentIds = $validated['parent_type_ids'] ?? null;
            unset($validated['parent_type_ids']);

            $jurisdictionType->update($validated);

            if ($parentIds !== null) {
                JurisdictionTypeRule::where('child_type_id', $jurisdictionType->id)->delete();
                foreach ($parentIds as $parentId) {
                    JurisdictionTypeRule::create([
                        'parent_type_id' => $parentId,
                        'child_type_id'  => $jurisdictionType->id,
                        'is_active'      => true,
                    ]);
                }
            }

            return $this->sendResponse(
                $jurisdictionType->load(['allowedParents', 'allowedChildren']),
                'Jurisdiction type updated successfully'
            );
        });
    }

    /**
     * Remove the specified jurisdiction type.
     */
    public function destroy(JurisdictionType $jurisdictionType): JsonResponse
    {
        $jurisdictionType->delete();
        return $this->sendResponse(null, 'Jurisdiction type deleted successfully');
    }

    /**
     * Bulk update parent-child hierarchy rules.
     */
    public function syncRules(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'rules'                 => 'required|array',
            'rules.*.parent_type_id'=> 'required|integer|exists:jurisdiction_types,id',
            'rules.*.child_type_id' => 'required|integer|exists:jurisdiction_types,id',
            'rules.*.is_active'     => 'required|boolean',
        ]);

        DB::transaction(function () use ($validated) {
            foreach ($validated['rules'] as $rule) {
                JurisdictionTypeRule::updateOrCreate(
                    [
                        'parent_type_id' => $rule['parent_type_id'],
                        'child_type_id'  => $rule['child_type_id'],
                    ],
                    [
                        'is_active' => $rule['is_active'],
                    ]
                );
            }
        });

        return $this->sendResponse(
            JurisdictionType::with(['allowedParents', 'allowedChildren'])->ordered()->get(),
            'Hierarchy rules synchronized successfully'
        );
    }
}
