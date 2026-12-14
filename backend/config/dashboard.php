<?php

return [
    // Default fallback route when a property type has no specific dashboard defined
    'default' => 'dashboard.default',

    // Mapping of property type codes to dashboard configuration
    'types' => [
        'residential' => [
            'route' => 'dashboard.residential',
            'view'  => 'dashboards.residential',
            'menu'  => ['tenants', 'units', 'settings'],
        ],
        'school_primary' => [
            'route' => 'dashboard.institutional.school',
            'view'  => 'dashboards.school',
            'menu'  => ['students', 'teachers', 'attendance'],
        ],
        // Add more types here as needed
    ],
];
