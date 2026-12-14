<?php
 
namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class DigitalIdResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                 => $this->id,
            'person_id'          => $this->person_id,
            'resident_id_number' => $this->resident_id_number,
            'qr_token'           => $this->qr_token,
            'qr_image_url'       => app(\App\Services\QrCodeService::class)->imageUrl($this->resource),
            'status'             => $this->status,
            'issued_at'          => $this->issued_at,
            'expires_at'         => $this->expires_at,
            'digital_id_type'    => $this->digital_id_type,
            'portal_username'    => $this->portal_username,
            'portal_password'    => $this->portal_password,
            'person'             => [
                'id'             => $this->person->id,
                'first_name'     => $this->person->first_name,
                'middle_name'    => $this->person->middle_name,
                'last_name'      => $this->person->last_name,
                'full_name'      => $this->person->full_name,
                'phone'          => $this->person->phone,
                'gender'         => $this->person->gender,
                'date_of_birth'  => $this->person->date_of_birth,
                'photo_url'      => $this->person->photo_path
                    ? Storage::disk('public')->url($this->person->photo_path)
                    : null,
                'nationality'    => $this->person->nationality,
                'mother_name'    => $this->person->mother_name,
                'occupation'     => $this->person->occupation,
                'birth_place'    => $this->person->birth_place,
                'marital_status' => $this->person->marital_status,
                'fayda_fin'      => $this->person->fayda_fin,
            ],
        ];
    }
}
