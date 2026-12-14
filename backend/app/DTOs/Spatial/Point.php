<?php

namespace App\DTOs\Spatial;

class Point
{
    public function __construct(
        public readonly float $lng,
        public readonly float $lat
    ) {}

    public static function fromCoordinates(float $lng, float $lat): self
    {
        return new self($lng, $lat);
    }

    public static function fromLatLng(float $lat, float $lng): self
    {
        return new self($lng, $lat);
    }

    public function toArray(): array
    {
        return [
            'lng' => $this->lng,
            'lat' => $this->lat,
            'longitude' => $this->lng,
            'latitude'  => $this->lat,
        ];
    }

    public function __get(string $name)
    {
        return match ($name) {
            'longitude' => $this->lng,
            'latitude'  => $this->lat,
            default     => null,
        };
    }
}
