<?php

namespace Database\Seeders;

use App\Models\JurisdictionType;
use App\Models\JurisdictionTypeRule;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class JurisdictionTypeSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        DB::transaction(function () {
            $typesData = [
                [
                    'code'        => 'country',
                    'name'        => 'Country',
                    'name_om'     => 'Biyya',
                    'level'       => 1,
                    'code_prefix' => 'ETH',
                    'code_padding'=> 2,
                    'is_terminal' => false,
                    'icon'        => 'Globe',
                    'color'       => '#0c4a6e',
                    'dot_color'   => '#0284c7',
                    'description' => 'Top-level sovereign state. Root of the hierarchy.',
                ],
                [
                    'code'        => 'region',
                    'name'        => 'Region',
                    'name_om'     => 'Naannoo',
                    'level'       => 2,
                    'code_prefix' => 'RG',
                    'code_padding'=> 2,
                    'is_terminal' => false,
                    'icon'        => 'Map',
                    'color'       => '#14532d',
                    'dot_color'   => '#16a34a',
                    'description' => 'First-level administrative division / Naannoo (Oromia, Amhara, Sidama).',
                ],
                [
                    'code'        => 'chartered_city',
                    'name'        => 'Chartered City',
                    'name_om'     => 'Magaalaa Heera',
                    'level'       => 2,
                    'code_prefix' => 'CC',
                    'code_padding'=> 2,
                    'is_terminal' => false,
                    'icon'        => 'Building2',
                    'color'       => '#92400e',
                    'dot_color'   => '#d97706',
                    'description' => 'Federal-level city administration / Magaalaa Heera (Addis Ababa, Dire Dawa).',
                ],
                [
                    'code'        => 'zone',
                    'name'        => 'Zone',
                    'name_om'     => 'Zooni',
                    'level'       => 3,
                    'code_prefix' => 'ZN',
                    'code_padding'=> 2,
                    'is_terminal' => false,
                    'icon'        => 'Layers',
                    'color'       => '#334155',
                    'dot_color'   => '#64748b',
                    'description' => 'Intermediate rural division / Zooni within a region.',
                ],
                [
                    'code'        => 'city',
                    'name'        => 'City',
                    'name_om'     => 'Magaalaa',
                    'level'       => 3,
                    'code_prefix' => 'CT',
                    'code_padding'=> 2,
                    'is_terminal' => false,
                    'icon'        => 'Building',
                    'color'       => '#6b21a8',
                    'dot_color'   => '#9333ea',
                    'description' => 'Major urban center / Magaalaa, equivalent to a zone (Sheger, Adama, Hawassa).',
                ],
                [
                    'code'        => 'sub_city',
                    'name'        => 'Sub-city',
                    'name_om'     => 'Aanaa Magaalaa',
                    'level'       => 4,
                    'code_prefix' => 'SC',
                    'code_padding'=> 2,
                    'is_terminal' => false,
                    'icon'        => 'Grid',
                    'color'       => '#164e63',
                    'dot_color'   => '#0891b2',
                    'description' => 'Urban subdivision / Aanaa Magaalaa within a city or chartered city.',
                ],
                [
                    'code'        => 'woreda',
                    'name'        => 'Woreda',
                    'name_om'     => 'Aanaa',
                    'level'       => 5,
                    'code_prefix' => 'W',
                    'code_padding'=> 2,
                    'is_terminal' => false,
                    'icon'        => 'MapPin',
                    'color'       => '#1e40af',
                    'dot_color'   => '#2563eb',
                    'description' => 'Primary administrative district / Aanaa. Allows Kebele and Sector Zone.',
                ],
                [
                    'code'        => 'sector_zone',
                    'name'        => 'Sector Zone',
                    'name_om'     => 'Sectoral-Zonii',
                    'level'       => 6,
                    'code_prefix' => 'SZ',
                    'code_padding'=> 2,
                    'is_terminal' => false,
                    'icon'        => 'PieChart',
                    'color'       => '#047857',
                    'dot_color'   => '#10b981',
                    'description' => 'Sector Zone / Sectoral-Zonii — operational grouping under Woreda / Aanaa.',
                ],
                [
                    'code'        => 'kebele',
                    'name'        => 'Kebele',
                    'name_om'     => 'Ganda',
                    'level'       => 7,
                    'code_prefix' => 'K',
                    'code_padding'=> 2,
                    'is_terminal' => false,
                    'icon'        => 'Home',
                    'color'       => '#831843',
                    'dot_color'   => '#db2777',
                    'description' => 'Kebele / Ganda — primary sub-woreda neighborhood unit.',
                ],
                [
                    'code'        => 'got',
                    'name'        => 'Got',
                    'name_om'     => 'Armi-Gotii',
                    'level'       => 8,
                    'code_prefix' => 'G',
                    'code_padding'=> 2,
                    'is_terminal' => false,
                    'icon'        => 'Users',
                    'color'       => '#431407',
                    'dot_color'   => '#ea580c',
                    'description' => 'Got / Armi-Gotii — village grouping under Kebele / Ganda.',
                ],
                [
                    'code'        => 'garee',
                    'name'        => 'Garee',
                    'name_om'     => 'Garee Xiqqaa',
                    'level'       => 8,
                    'code_prefix' => 'GR',
                    'code_padding'=> 2,
                    'is_terminal' => false,
                    'icon'        => 'UserCheck',
                    'color'       => '#7c2d12',
                    'dot_color'   => '#f97316',
                    'description' => 'Garee / Garee Xiqqaa — sub-grouping under Kebele or Sector Zone.',
                ],
                [
                    'code'        => 'blokii',
                    'name'        => 'Block (Oromia)',
                    'name_om'     => 'Blokii',
                    'level'       => 9,
                    'code_prefix' => 'BLK',
                    'code_padding'=> 2,
                    'is_terminal' => true,
                    'icon'        => 'Square',
                    'color'       => '#4a044e',
                    'dot_color'   => '#a21caf',
                    'description' => 'Block / Blokii ⛔ TERMINAL — smallest geographic unit (Oromia context).',
                ],
                [
                    'code'        => 'block',
                    'name'        => 'Block (General)',
                    'name_om'     => 'Blokii',
                    'level'       => 9,
                    'code_prefix' => 'BLK',
                    'code_padding'=> 2,
                    'is_terminal' => true,
                    'icon'        => 'Square',
                    'color'       => '#4a044e',
                    'dot_color'   => '#a21caf',
                    'description' => 'Block / Blokii ⛔ TERMINAL — smallest geographic unit (General context).',
                ],
            ];

            $typeMap = [];
            foreach ($typesData as $tData) {
                $type = JurisdictionType::updateOrCreate(
                    ['code' => $tData['code']],
                    $tData
                );
                $typeMap[$tData['code']] = $type->id;
            }

            // Allowed parent mapping: child_code => [parent_codes]
            $rulesMap = [
                'region'         => ['country'],
                'chartered_city' => ['country'],
                'zone'           => ['region'],
                'city'           => ['region', 'chartered_city'],
                'sub_city'       => ['city', 'zone', 'chartered_city'],
                'woreda'         => ['sub_city', 'zone', 'city', 'chartered_city'],
                'sector_zone'    => ['woreda'],
                'kebele'         => ['sector_zone', 'woreda'],
                'got'            => ['kebele', 'garee'],
                'garee'          => ['kebele', 'sector_zone'],
                'blokii'         => ['got', 'garee', 'kebele', 'sector_zone'],
                'block'          => ['got', 'garee', 'kebele', 'sector_zone', 'woreda', 'sub_city'],
            ];

            foreach ($rulesMap as $childCode => $parentCodes) {
                if (! isset($typeMap[$childCode])) continue;
                $childId = $typeMap[$childCode];

                foreach ($parentCodes as $parentCode) {
                    if (! isset($typeMap[$parentCode])) continue;
                    $parentId = $typeMap[$parentCode];

                    JurisdictionTypeRule::updateOrCreate(
                        [
                            'parent_type_id' => $parentId,
                            'child_type_id'  => $childId,
                        ],
                        [
                            'is_active' => true,
                        ]
                    );
                }
            }
        });
    }
}
