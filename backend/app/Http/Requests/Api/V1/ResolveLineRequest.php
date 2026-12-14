<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Http\Exceptions\HttpResponseException;
use App\Services\Jurisdiction\JurisdictionSpatialLineResolver;

class ResolveLineRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     * Authorization is handled by the 'registry.scope:jurisdictions:resolve,boundaries:read' middleware.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * NOTE: minimum_traversal_meters is intentionally NOT exposed as a consumer parameter.
     * The Registry owns the spatial classification policy. The threshold is set to
     * DEFAULT_MIN_TRAVERSAL_METERS (5.0 m) for all ordinary consumer calls.
     * Internal/admin overrides must be done by extending this request or via a
     * dedicated internal endpoint with restricted scope.
     */
    public function rules(): array
    {
        return [
            // Top-level GeoJSON geometry object
            'geometry'             => ['required', 'array'],
            'geometry.type'        => ['required', 'string', 'in:LineString'],
            'geometry.coordinates' => [
                'required',
                'array',
                'min:2',
                'max:' . JurisdictionSpatialLineResolver::MAX_VERTICES,
            ],

            // Each coordinate must be a 2-element [lng, lat] pair
            'geometry.coordinates.*'    => ['required', 'array', 'min:2', 'max:2'],
            'geometry.coordinates.*.0'  => ['required', 'numeric', 'between:-180,180'],   // longitude
            'geometry.coordinates.*.1'  => ['required', 'numeric', 'between:-90,90'],     // latitude

            // Optional: historical timestamp for temporal resolution
            'as_of' => ['nullable', 'string', 'date_format:Y-m-d\TH:i:s\Z,Y-m-d\TH:i:sP,Y-m-d H:i:s,Y-m-d'],
        ];
    }

    /**
     * Provide human-readable attribute names for validation error messages.
     */
    public function attributes(): array
    {
        return [
            'geometry'                  => 'geometry',
            'geometry.type'             => 'geometry.type',
            'geometry.coordinates'      => 'geometry.coordinates',
            'geometry.coordinates.*'    => 'coordinate entry',
            'geometry.coordinates.*.0'  => 'longitude',
            'geometry.coordinates.*.1'  => 'latitude',
            'as_of'                     => 'as_of timestamp',
        ];
    }

    /**
     * Return validation errors as a structured JSON response (422).
     */
    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(
            response()->json([
                'message' => 'The given data was invalid.',
                'errors'  => $validator->errors(),
            ], 422)
        );
    }

    // ── Typed accessors ──────────────────────────────────────────────────────

    public function geometry(): array
    {
        return $this->validated()['geometry'];
    }

    public function asOf(): ?string
    {
        return $this->validated()['as_of'] ?? null;
    }

    /**
     * The minimum traversal threshold is Registry-owned policy.
     * Ordinary consumers cannot override this value.
     */
    public function minimumTraversalMeters(): float
    {
        return JurisdictionSpatialLineResolver::DEFAULT_MIN_TRAVERSAL_METERS;
    }
}
