<?php

namespace App\Services;

use App\DTOs\Jurisdiction\JurisdictionDto;

/**
 * Service for generating public-facing property address codes.
 *
 * Exclusively consumes JurisdictionDto or path-code strings and allocated sequence numbers.
 * Zero dependency on legacy Block models or direct database lookups.
 */
class PropertyCodeService
{
    /**
     * Generate the full public-facing address code for a property using its terminal jurisdiction.
     * Works with ANY dynamic terminal jurisdiction type (blokii, block, zone, got, etc.).
     *
     * Format: ET-OR-SH-GL-W01-KB02-000042
     *
     * @param JurisdictionDto|string $terminal Terminal jurisdiction DTO or full path code string
     * @param int $propertyNumber Sequential allocated number (>= 1)
     * @return string Formatted full code
     */
    public function generateTerminalCode(JurisdictionDto|string $terminal, int $propertyNumber): string
    {
        if ($terminal instanceof JurisdictionDto) {
            $basePath = str_replace(['/', ' '], ['-', ''], $terminal->fullPathCode ?? $terminal->code);
        } else {
            $basePath = str_replace(['/', ' '], ['-', ''], $terminal);
        }

        $segments = array_values(array_filter(explode('-', $basePath), fn($s) => $s !== ''));

        // De-duplicate consecutive identical segments
        $cleanSegments = [];
        foreach ($segments as $seg) {
            if (empty($cleanSegments) || strcasecmp(end($cleanSegments), $seg) !== 0) {
                $cleanSegments[] = $seg;
            }
        }

        $cleanSegments[] = str_pad((string) $propertyNumber, 6, '0', STR_PAD_LEFT);

        return implode('-', $cleanSegments);
    }
}
