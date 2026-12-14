<?php

namespace App\Actions\Resident;

use App\Models\ResidentRequest;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class RejectResidentRequestAction
{
    /**
     * Execute rejection of a resident request.
     */
    public function execute(ResidentRequest $request, string $reviewNotes): void
    {
        DB::transaction(function () use ($request, $reviewNotes) {
            $request->update([
                'status' => 'rejected',
                'reviewed_by' => Auth::id(),
                'reviewed_at' => now(),
                'review_notes' => $reviewNotes,
            ]);
        });
    }
}
?>
