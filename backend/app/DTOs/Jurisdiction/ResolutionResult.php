<?php

namespace App\DTOs\Jurisdiction;

class ResolutionResult
{
    public function __construct(
        public readonly string $status, // active | resolved_by_geometry | requires_review | not_found
        public readonly ?JurisdictionDto $currentJurisdiction = null,
        public readonly ?string $reason = null,
        public readonly ?string $effectiveDate = null,
        public readonly array $lineage = []
    ) {}

    public static function active(JurisdictionDto $dto): self
    {
        return new self(
            status: 'active',
            currentJurisdiction: $dto
        );
    }

    public static function requiresReview(string $reason, ?JurisdictionDto $historicalDto = null): self
    {
        return new self(
            status: 'requires_review',
            currentJurisdiction: $historicalDto,
            reason: $reason
        );
    }

    public static function notFound(string $reason = 'Jurisdiction not found'): self
    {
        return new self(
            status: 'not_found',
            reason: $reason
        );
    }

    public function toArray(): array
    {
        return [
            'status'               => $this->status,
            'current_jurisdiction' => $this->currentJurisdiction?->toArray(),
            'reason'               => $this->reason,
            'effective_date'       => $this->effectiveDate,
            'lineage'              => $this->lineage,
        ];
    }
}
