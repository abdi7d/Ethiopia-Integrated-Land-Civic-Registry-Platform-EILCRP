<?php

namespace App\Http\Controllers\Api\V1;

use App\Exceptions\ChangeFeedCursorException;
use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\PublishedChangeFeedEventResource;
use App\Models\OutboxEvent;
use App\Services\Jurisdiction\ChangeFeedCursorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class JurisdictionChangeFeedController extends Controller
{
    public function __construct(
        protected ChangeFeedCursorService $cursorService
    ) {}

    /**
     * Retrieve deterministic, signed-cursor change feed for downstream consumers.
     *
     * GET /api/v1/changes?cursor={signedCursor}&limit=100
     */
    public function index(Request $request): JsonResponse
    {
        $limit = min(max((int) $request->query('limit', 50), 1), 100);
        $cursorString = $request->query('cursor');
        $fromSequence = 0;

        if (!empty($cursorString)) {
            try {
                $scope = $request->header('X-Consumer-Scope') ?? $request->query('scope');
                $decoded = $this->cursorService->decodeCursor($cursorString, $scope);
                $fromSequence = (int) $decoded['seq'];
            } catch (ChangeFeedCursorException $e) {
                return response()->json([
                    'error'   => $e->getErrorCode(),
                    'message' => $e->getMessage(),
                ], $e->getStatusCode());
            } catch (\Throwable $e) {
                return response()->json([
                    'error'   => 'InvalidCursor',
                    'message' => $e->getMessage(),
                ], 400);
            }
        }

        // Fetch events strictly greater than cursor sequence and legally available now
        $events = OutboxEvent::query()
            ->where('id', '>', $fromSequence)
            ->where('available_at', '<=', now())
            ->orderBy('id', 'asc')
            ->limit($limit + 1)
            ->get();

        $hasMore = $events->count() > $limit;
        $items = $hasMore ? $events->slice(0, $limit) : $events;

        $nextCursor = null;
        if ($items->isNotEmpty()) {
            $lastItem = $items->last();
            $nextCursor = $this->cursorService->encodeCursor($lastItem->id);
        } elseif ($fromSequence > 0) {
            // Re-encode current cursor if caught up
            $nextCursor = $this->cursorService->encodeCursor($fromSequence);
        }

        return response()->json([
            'data'       => PublishedChangeFeedEventResource::collection($items),
            'pagination' => [
                'has_more'    => $hasMore,
                'next_cursor' => $nextCursor,
                'count'       => $items->count(),
            ],
            'meta'       => [
                'server_time' => now()->toIso8601String(),
                'version'     => '1.0',
            ],
        ]);
    }
}
