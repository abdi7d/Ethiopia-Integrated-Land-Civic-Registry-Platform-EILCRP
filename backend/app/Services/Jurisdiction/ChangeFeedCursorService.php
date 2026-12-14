<?php

namespace App\Services\Jurisdiction;

use App\Exceptions\ChangeFeedCursorException;
use Illuminate\Support\Facades\Config;

class ChangeFeedCursorService
{
    protected const VERSION = 1;
    public const DEFAULT_EXPIRY_DAYS = 30;

    /**
     * Encode an internal sequence ID and optional client scope hash into a signed opaque cursor.
     */
    public function encodeCursor(int $sequenceId, ?string $scopeHash = null, ?int $ttlSeconds = null): string
    {
        $now = now()->timestamp;
        $ttl = $ttlSeconds ?? (self::DEFAULT_EXPIRY_DAYS * 86400);

        $payload = [
            'v'     => self::VERSION,
            'seq'   => $sequenceId,
            'scope' => $scopeHash ? substr(hash('sha256', $scopeHash), 0, 16) : null,
            'iat'   => $now,
            'exp'   => $now + $ttl,
        ];

        $json = json_encode($payload, JSON_UNESCAPED_SLASHES);
        $encoded = $this->base64UrlEncode($json);
        $signature = $this->sign($encoded);

        return $encoded . '.' . $signature;
    }

    /**
     * Decode and verify a signed opaque cursor, returning the payload array.
     *
     * @throws ChangeFeedCursorException if the cursor is missing, malformed, invalid signature, expired, or scope mismatch.
     */
    public function decodeCursor(string $cursor, ?string $expectedScope = null): array
    {
        $parts = explode('.', $cursor);
        if (count($parts) !== 2) {
            throw new ChangeFeedCursorException('Malformed change feed cursor format.', 'InvalidCursor', 400);
        }

        [$encoded, $signature] = $parts;

        // Verify cryptographic HMAC signature
        if (!hash_equals($this->sign($encoded), $signature)) {
            throw new ChangeFeedCursorException('Invalid or tampered change feed cursor signature.', 'InvalidCursor', 400);
        }

        $json = $this->base64UrlDecode($encoded);
        $payload = json_decode($json, true);

        if (!is_array($payload) || !isset($payload['v'], $payload['seq'])) {
            throw new ChangeFeedCursorException('Invalid change feed cursor payload structure.', 'InvalidCursor', 400);
        }

        if ($payload['v'] !== self::VERSION) {
            throw new ChangeFeedCursorException('Unsupported change feed cursor version.', 'InvalidCursor', 400);
        }

        // Validate expiration timestamp if present
        if (isset($payload['exp']) && $payload['exp'] < now()->timestamp) {
            throw new ChangeFeedCursorException('Change feed cursor has expired.', 'cursor_expired', 400);
        }

        // Validate client scope binding if required
        if ($expectedScope && isset($payload['scope'])) {
            $expectedScopeHash = substr(hash('sha256', $expectedScope), 0, 16);
            if (!hash_equals($expectedScopeHash, $payload['scope'])) {
                throw new ChangeFeedCursorException('Cursor client scope mismatch.', 'cursor_scope_mismatch', 403);
            }
        }

        return $payload;
    }

    protected function sign(string $data): string
    {
        $key = Config::get('app.key', 'secret-fallback-key-for-change-feed');
        return $this->base64UrlEncode(hash_hmac('sha256', $data, $key, true));
    }

    protected function base64UrlEncode(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    protected function base64UrlDecode(string $data): string
    {
        return base64_decode(strtr($data, '-_', '+/'));
    }
}

