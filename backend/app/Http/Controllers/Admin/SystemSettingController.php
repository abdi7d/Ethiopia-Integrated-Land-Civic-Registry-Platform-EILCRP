<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use App\Models\Jurisdiction;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SystemSettingController extends Controller
{
    use ApiResponse;

    public function index(): JsonResponse
    {
        $settings = SystemSetting::all()->groupBy('group');
        return $this->sendResponse($settings, 'Settings retrieved successfully');
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'settings' => 'required|array',
            'settings.*.key' => 'required|string',
            'settings.*.value' => 'nullable',
            'settings.*.type' => 'required|string|in:string,integer,boolean,json',
            'settings.*.group' => 'required|string',
        ]);

        foreach ($validated['settings'] as $item) {
            SystemSetting::set($item['key'], $item['value'], $item['type'], $item['group']);
        }

        return $this->sendResponse(null, 'Settings updated successfully');
    }

    /**
     * Specifically update the system root jurisdiction.
     */
    public function setSystemRoot(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'jurisdiction_id' => 'nullable|exists:jurisdictions,id',
        ]);

        SystemSetting::set('system_root_jurisdiction_id', $validated['jurisdiction_id'], 'integer', 'hierarchy');

        return $this->sendResponse(null, 'System hierarchy root updated successfully');
    }

    /**
     * Get the current system root jurisdiction.
     */
    public function getSystemRoot(): JsonResponse
    {
        try {
            $id = SystemSetting::get('system_root_jurisdiction_id');
            $jurisdiction = $id ? Jurisdiction::withoutGlobalScopes()->find($id) : null;

            if (!$jurisdiction) {
                $jurisdiction = Jurisdiction::withoutGlobalScopes()->where('name', 'Ethiopia')->first();
            }

            if (!$jurisdiction) {
                $jurisdiction = Jurisdiction::withoutGlobalScopes()->whereNull('parent_id')->first();
            }

            return $this->sendResponse($jurisdiction, 'System root retrieved successfully');
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('SystemSettingController::getSystemRoot: ' . $e->getMessage());
            return $this->sendResponse(null, 'System root not configured');
        }
    }
}
