<?php

namespace App\Traits;

use Illuminate\Http\JsonResponse;
use Illuminate\Pagination\LengthAwarePaginator;

trait ApiResponse
{
    /**
     * Standard success response wrapper.
     *
     * Includes both `success: true` (new standard) and `status: 'success'`
     * (backward-compatible) during the transition period.
     */
    protected function sendResponse($data, string $message = 'Success', int $code = 200): JsonResponse
    {
        return response()->json([
            'success' => true,
            'status'  => 'success', // backward-compat — remove after confirming all consumers use `success`
            'message' => $message,
            'data'    => $data,
        ], $code, [], JSON_INVALID_UTF8_SUBSTITUTE);
    }

    /**
     * Paginated success response wrapper.
     * Wraps a LengthAwarePaginator with consistent meta structure.
     */
    protected function sendPaginated(LengthAwarePaginator $paginator, $data, string $message = 'Success', array $extraMeta = []): JsonResponse
    {
        return response()->json([
            'success' => true,
            'status'  => 'success', // backward-compat
            'message' => $message,
            'data'    => $data,
            'meta'    => array_merge([
                'current_page' => $paginator->currentPage(),
                'per_page'     => $paginator->perPage(),
                'total'        => $paginator->total(),
                'last_page'    => $paginator->lastPage(),
                'from'         => $paginator->firstItem() ?? 0,
                'to'           => $paginator->lastItem() ?? 0,
            ], $extraMeta),
        ], 200, [], JSON_INVALID_UTF8_SUBSTITUTE);
    }

    /**
     * Standard error response wrapper.
     */
    protected function sendError(string $error, array $errorMessages = [], int $code = 404): JsonResponse
    {
        $response = [
            'success' => false,
            'status'  => 'error', // backward-compat
            'message' => $error,
        ];

        if (! empty($errorMessages)) {
            $response['errors'] = $errorMessages;
        }

        return response()->json($response, $code);
    }
}
