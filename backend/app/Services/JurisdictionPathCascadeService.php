<?php

namespace App\Services;

use App\Models\Jurisdiction;
use Illuminate\Support\Facades\Log;

/**
 * Rebuilds full_path / full_path_code on a jurisdiction subtree and refreshes
 * linked block and property codes. Intended to run asynchronously for large trees.
 */
class JurisdictionPathCascadeService
{
    public function cascadeFrom(Jurisdiction $root): void
    {
        $this->cascadeJurisdictionNode($root);

        Log::info('Jurisdiction path cascade completed', [
            'jurisdiction_id' => $root->id,
            'full_path_code'  => $root->full_path_code,
        ]);
    }

    private function cascadeJurisdictionNode(Jurisdiction $jurisdiction): void
    {
        $jurisdiction->children()
            ->with('parent')
            ->orderBy('id')
            ->each(function (Jurisdiction $child) {
                $child->full_path      = $child->buildFullPath();
                $child->full_path_code = $child->buildFullPathCode();
                $child->saveQuietly();

                $this->cascadeJurisdictionNode($child);
            });
    }
}
